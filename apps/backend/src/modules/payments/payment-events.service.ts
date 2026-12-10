import { Injectable, Logger } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus } from '@orders/shared';
import { DataSource, IsNull, type EntityManager, type QueryDeepPartialEntity } from 'typeorm';

import { PaymentProviderEvent } from '#common/entities/payment-provider-event.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import type { RefundReason } from '#common/types/refund-reason.js';
import { OrderPaymentsService, type LockedOrder } from '#modules/orders/order-payments.service.js';

import { findPaymentByMerchantReference, findRefundByMerchantReference } from './helpers/payment-queries.js';
import { insertPendingRefund } from './helpers/refund-requests.js';
import { PaymentProviderRegistry } from './providers/payment-provider-registry.js';
import type { ProviderEvent, ProviderPayment, WebhookRequest } from './providers/payment-provider.js';
import { RefundsService } from './refunds.service.js';

export interface ReceivedWebhook {
  rawBody: Buffer | undefined;
  headers: WebhookRequest['headers'];
}

export type AppliedPayment = Pick<Payment, 'id' | 'status'>;

const REFUND_REASON_BY_ORDER_STATUS: Partial<Record<OrderStatus, RefundReason>> = {
  [OrderStatus.Expired]: 'order_expired',
  [OrderStatus.Canceled]: 'order_canceled',
};

@Injectable()
export class PaymentEventsService {
  private readonly logger = new Logger(PaymentEventsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviders: PaymentProviderRegistry,
    private readonly refundsService: RefundsService,
  ) {}

  async processPaymentProviderWebhook(providerName: string, webhook: ReceivedWebhook): Promise<void> {
    const provider = this.paymentProviders.findProviderByName(providerName);

    if (!provider) {
      throw new DomainError(ErrorCode.NotFound, `Unknown payment provider ${providerName}`);
    }

    if (webhook.rawBody === undefined) {
      throw new DomainError(ErrorCode.ValidationFailed, 'Webhook body must be JSON');
    }

    const event = provider.parseWebhookEvent({ rawBody: webhook.rawBody, headers: webhook.headers });

    if (event === null) {
      this.logger.log(`Ignored an event of an unsupported type from ${providerName}`);

      return;
    }

    if (event.object === 'refund') {
      await this.recordAndApplyRefundEvent(providerName, event);

      return;
    }

    await this.recordAndApplyPaymentEvent(providerName, event);
  }

  async applyProviderPayment(
    manager: EntityManager,
    lockedOrder: LockedOrder,
    payment: Payment,
    providerPayment: ProviderPayment,
  ): Promise<AppliedPayment> {
    const currentPayment = await manager.findOneByOrFail(Payment, { id: payment.id });

    if (currentPayment.providerPaymentId !== null && currentPayment.providerPaymentId !== providerPayment.id) {
      this.logger.error(
        `Payment ${currentPayment.id}: provider reports ${providerPayment.id}, but ${currentPayment.providerPaymentId} is recorded; ignored`,
      );

      return currentPayment;
    }

    if (currentPayment.providerPaymentId === null) {
      await manager.update(
        Payment,
        { id: currentPayment.id, providerPaymentId: IsNull() },
        { providerPaymentId: providerPayment.id, updatedAt: getDatabaseNow },
      );
    }

    if (providerPayment.status === PaymentStatus.Pending || providerPayment.status === currentPayment.status) {
      return currentPayment;
    }

    const updateResult = await manager.update(
      Payment,
      { id: currentPayment.id, status: PaymentStatus.Pending },
      { status: providerPayment.status, failureReason: providerPayment.failureReason, updatedAt: getDatabaseNow },
    );

    if (updateResult.affected !== 1) {
      this.logger.warn(
        `Payment ${currentPayment.id} is already ${PaymentStatus[currentPayment.status]}; provider status ${PaymentStatus[providerPayment.status]} ignored`,
      );

      return currentPayment;
    }

    if (providerPayment.status === PaymentStatus.Succeeded) {
      await this.markOrderPaidOrRequestRefund(manager, lockedOrder, currentPayment);
    }

    return { id: currentPayment.id, status: providerPayment.status };
  }

  private async recordAndApplyPaymentEvent(
    providerName: string,
    event: Extract<ProviderEvent, { object: 'payment' }>,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const payment = await findPaymentByMerchantReference(manager, providerName, event.payment.merchantReference);

      if (!payment) {
        this.logger.warn(
          `Event ${event.eventId} from ${providerName}: unknown merchant reference ${event.payment.merchantReference}`,
        );

        return;
      }

      const lockedOrder = await OrderPaymentsService.lockOrder(manager, payment.orderId);
      if (!(await PaymentEventsService.recordProviderEvent(manager, providerName, event, payment.id, null))) {
        this.logger.log(`Event ${event.eventId} from ${providerName} already processed`);

        return;
      }

      await this.applyProviderPayment(manager, lockedOrder, payment, event.payment);
    });
  }

  private async recordAndApplyRefundEvent(
    providerName: string,
    event: Extract<ProviderEvent, { object: 'refund' }>,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const refund = await findRefundByMerchantReference(manager, providerName, event.refund.merchantReference);

      if (!refund) {
        this.logger.warn(
          `Event ${event.eventId} from ${providerName}: unknown refund merchant reference ${event.refund.merchantReference}`,
        );

        return;
      }

      const lockedOrder = await OrderPaymentsService.lockOrder(manager, refund.payment.orderId);

      if (
        !(await PaymentEventsService.recordProviderEvent(manager, providerName, event, refund.paymentId, refund.id))
      ) {
        this.logger.log(`Event ${event.eventId} from ${providerName} already processed`);

        return;
      }

      await this.refundsService.applyProviderRefund(manager, lockedOrder, refund, event.refund);
    });
  }

  private static async recordProviderEvent(
    manager: EntityManager,
    providerName: string,
    event: ProviderEvent,
    paymentId: string,
    refundId: string | null,
  ): Promise<boolean> {
    const insertResult = await manager
      .createQueryBuilder()
      .insert()
      .into(PaymentProviderEvent)
      .values({
        provider: providerName,
        providerEventId: event.eventId,
        paymentId,
        refundId,
        type: event.type,
        payload: event.payload as QueryDeepPartialEntity<PaymentProviderEvent['payload']>,
      })
      .orIgnore()
      .returning('id')
      .updateEntity(false)
      .execute();

    return (insertResult.raw as unknown[]).length > 0;
  }

  private async markOrderPaidOrRequestRefund(
    manager: EntityManager,
    lockedOrder: LockedOrder,
    payment: Payment,
  ): Promise<void> {
    if (await OrderPaymentsService.markOrderPaid(manager, lockedOrder.id)) {
      return;
    }

    const refundReason = REFUND_REASON_BY_ORDER_STATUS[lockedOrder.status] ?? 'duplicate_payment';

    await insertPendingRefund(manager, payment.id, refundReason);

    this.logger.warn(
      `Payment ${payment.id} succeeded for order ${lockedOrder.id} in status ${OrderStatus[lockedOrder.status]}; refund (${refundReason}) requested`,
    );
  }
}
