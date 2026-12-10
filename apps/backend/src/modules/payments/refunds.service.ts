import { Injectable, Logger } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';
import { DataSource, IsNull, type EntityManager } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { toRefundView } from '#modules/orders/helpers/order-details.js';
import { OrderPaymentsService, type LockedOrder } from '#modules/orders/order-payments.service.js';

import { insertPendingRefund } from './helpers/refund-requests.js';
import type { OrderRefund } from './payments.dto.js';
import { PaymentProviderRegistry } from './providers/payment-provider-registry.js';
import { PaymentProviderRejectedError, PaymentProviderUnavailableError } from './providers/payment-provider.errors.js';
import type { ProviderRefund } from './providers/payment-provider.js';
import {
  AUTOMATIC_REFUND_MAX_ATTEMPTS,
  AUTOMATIC_REFUND_RETRY_DELAY_SECONDS,
  REFUND_PROVIDER_CALL_GRACE_SECONDS,
} from './refunds.constants.js';

export type ProviderRefundResult = Pick<ProviderRefund, 'status' | 'failureReason'> & { id: string | null };

@Injectable()
export class RefundsService {
  private readonly logger = new Logger(RefundsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviders: PaymentProviderRegistry,
  ) {}

  async createOrderRefund(customer: Customer, orderId: string): Promise<OrderRefund> {
    const refundId = await this.dataSource.transaction(async (manager) => {
      const lockedOrder = await OrderPaymentsService.lockOrder(manager, orderId, customer.id);

      if (lockedOrder.status !== OrderStatus.Paid) {
        throw new DomainError(ErrorCode.OrderNotRefundable, `Order ${orderId} cannot be refunded`, {
          status: lockedOrder.status,
        });
      }

      const orderPayment = await RefundsService.findOrderPayment(manager, orderId);

      if (!orderPayment) {
        await RefundsService.refundUnpaidOrder(manager, orderId);

        return null;
      }

      if (await manager.existsBy(Refund, { paymentId: orderPayment.id, status: RefundStatus.Pending })) {
        throw new DomainError(ErrorCode.RefundInProgress, `Order ${orderId} has a refund in progress`);
      }

      return insertPendingRefund(manager, orderPayment.id, 'customer_request', REFUND_PROVIDER_CALL_GRACE_SECONDS);
    });

    if (refundId === null) {
      return { refund: null };
    }

    await this.reconcileRefund(refundId);

    return { refund: toRefundView(await this.dataSource.manager.findOneByOrFail(Refund, { id: refundId })) };
  }

  async reconcileRefund(refundId: string): Promise<void> {
    const refund = await this.dataSource.manager.findOneOrFail(Refund, {
      where: { id: refundId },
      relations: { payment: true },
    });

    if (refund.status !== RefundStatus.Pending) {
      return;
    }

    const providerRefund = await this.fetchProviderRefund(refund);

    if (providerRefund === null) {
      return;
    }

    await this.dataSource.transaction(async (manager) => {
      const lockedOrder = await OrderPaymentsService.lockOrder(manager, refund.payment.orderId);

      await this.applyProviderRefund(manager, lockedOrder, refund, providerRefund);
    });
  }

  async applyProviderRefund(
    manager: EntityManager,
    lockedOrder: LockedOrder,
    refund: Refund,
    providerRefund: ProviderRefundResult,
  ): Promise<void> {
    const currentRefund = await manager.findOneByOrFail(Refund, { id: refund.id });

    if (providerRefund.id !== null) {
      if (currentRefund.providerRefundId !== null && currentRefund.providerRefundId !== providerRefund.id) {
        this.logger.error(
          `Refund ${currentRefund.id}: provider reports ${providerRefund.id}, but ${currentRefund.providerRefundId} is recorded; ignored`,
        );

        return;
      }

      if (currentRefund.providerRefundId === null) {
        await manager.update(
          Refund,
          { id: currentRefund.id, providerRefundId: IsNull() },
          { providerRefundId: providerRefund.id, updatedAt: getDatabaseNow },
        );
      }
    }

    if (providerRefund.status === RefundStatus.Pending || providerRefund.status === currentRefund.status) {
      return;
    }

    const updateResult = await manager.update(
      Refund,
      { id: currentRefund.id, status: RefundStatus.Pending },
      { status: providerRefund.status, failureReason: providerRefund.failureReason, updatedAt: getDatabaseNow },
    );

    if (updateResult.affected !== 1) {
      this.logger.warn(
        `Refund ${currentRefund.id} is already ${RefundStatus[currentRefund.status]}; provider status ${RefundStatus[providerRefund.status]} ignored`,
      );

      return;
    }

    if (providerRefund.status === RefundStatus.Succeeded) {
      await this.applySucceededRefund(manager, lockedOrder, currentRefund, refund.payment);

      return;
    }

    await this.applyFailedRefund(manager, lockedOrder, currentRefund, providerRefund.failureReason);
  }

  private async applySucceededRefund(
    manager: EntityManager,
    lockedOrder: LockedOrder,
    refund: Refund,
    payment: Payment,
  ): Promise<void> {
    if (refund.reason !== 'customer_request') {
      await OrderPaymentsService.requestPaymentRefundedMessage(manager, lockedOrder.id, payment);

      return;
    }

    if (!(await OrderPaymentsService.markOrderRefunded(manager, lockedOrder.id, payment))) {
      this.logger.warn(
        `Refund ${refund.id} succeeded for order ${lockedOrder.id} in status ${OrderStatus[lockedOrder.status]}; order not changed`,
      );
    }
  }

  private async applyFailedRefund(
    manager: EntityManager,
    lockedOrder: LockedOrder,
    refund: Refund,
    failureReason: string | null,
  ): Promise<void> {
    if (refund.reason === 'customer_request') {
      this.logger.warn(
        `Refund ${refund.id} of order ${lockedOrder.id} failed (${failureReason}); the customer can request a new one`,
      );

      return;
    }

    const attemptCount = await manager.countBy(Refund, { paymentId: refund.paymentId, reason: refund.reason });

    if (attemptCount >= AUTOMATIC_REFUND_MAX_ATTEMPTS) {
      this.logger.error(
        `Automatic refund of payment ${refund.paymentId} (${refund.reason}) failed ${attemptCount} times; needs manual handling`,
      );

      return;
    }

    const retryRefundId = await insertPendingRefund(
      manager,
      refund.paymentId,
      refund.reason,
      AUTOMATIC_REFUND_RETRY_DELAY_SECONDS,
    );

    this.logger.warn(
      `Automatic refund ${refund.id} of payment ${refund.paymentId} failed (${failureReason}); retry ${retryRefundId} requested`,
    );
  }

  private static async refundUnpaidOrder(manager: EntityManager, orderId: string): Promise<void> {
    const { currency, totalMinor } = await OrderPaymentsService.lockOrderForPayment(manager, orderId);

    if (totalMinor !== 0) {
      throw new Error(`Paid order ${orderId} with total ${totalMinor} has no succeeded payment`);
    }

    await OrderPaymentsService.markOrderRefunded(manager, orderId, { amountMinor: 0, currency });
  }

  private static findOrderPayment(manager: EntityManager, orderId: string): Promise<Payment | null> {
    return manager
      .createQueryBuilder(Payment, 'p')
      .where('p.orderId = :orderId', { orderId })
      .andWhere('p.status = :succeededStatus', { succeededStatus: PaymentStatus.Succeeded })
      .andWhere('NOT EXISTS (SELECT 1 FROM refunds r WHERE r.payment_id = p.id AND r.reason <> :customerReason)', {
        customerReason: 'customer_request',
      })
      .getOne();
  }

  private async fetchProviderRefund(refund: Refund): Promise<ProviderRefundResult | null> {
    const { payment } = refund;
    const provider = this.paymentProviders.getProviderByName(payment.provider);

    try {
      if (refund.providerRefundId !== null) {
        return await provider.getRefund(refund.providerRefundId);
      }

      if (payment.providerPaymentId === null) {
        this.logger.error(`Refund ${refund.id}: payment ${payment.id} has no provider payment id`);

        return null;
      }

      return await provider.createRefund({ refundId: refund.id, providerPaymentId: payment.providerPaymentId });
    } catch (error) {
      if (error instanceof PaymentProviderUnavailableError) {
        this.logger.warn(`Refund ${refund.id}: provider ${payment.provider} is unavailable; will retry`);

        return null;
      }

      if (error instanceof PaymentProviderRejectedError && refund.providerRefundId === null) {
        return { id: null, status: RefundStatus.Failed, failureReason: error.code };
      }

      throw error;
    }
  }
}
