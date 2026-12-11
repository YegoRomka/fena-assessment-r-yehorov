import { Injectable, Logger } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus } from '@orders/shared';
import { DataSource, IsNull } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { OrderPaymentsService } from '#modules/orders/order-payments.service.js';
import type { PaymentView } from '#modules/orders/orders.dto.js';

import { PaymentEventsService } from './events/payment-events.service.js';
import type { AppliedPayment } from './events/payment-events.types.js';
import { getPaymentNotCancelableError, getPaymentNotFoundError } from './helpers/payment-errors.js';
import {
  cancelPaymentAtProvider,
  getOrCreateProviderPaymentId,
  toCreatePaymentInput,
  translateProviderErrors,
} from './helpers/provider-calls.js';
import { PAYMENT_FIRST_CHECK_DELAY_SECONDS } from './payments.constants.js';
import type { CreateOrderPaymentBody, PaymentCheckout } from './payments.dto.js';
import type { InsertedPaymentRow } from './payments.types.js';
import { PaymentProviderHealth } from './providers/payment-provider-health.js';
import { PaymentProviderRegistry } from './providers/payment-provider-registry.js';
import { PaymentProviderUnavailableError } from './providers/payment-provider.errors.js';
import type { PaymentProvider, ProviderPayment } from './providers/payment-provider.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviders: PaymentProviderRegistry,
    private readonly paymentProviderHealth: PaymentProviderHealth,
    private readonly paymentEventsService: PaymentEventsService,
  ) {}

  async createOrderPayment(
    customer: Customer,
    orderId: string,
    body: CreateOrderPaymentBody,
  ): Promise<PaymentCheckout> {
    const requestedProvider = this.getRequestedPaymentProvider(body.provider);
    const isRequestedProviderAvailable = await this.paymentProviderHealth.isAvailable(requestedProvider);
    const payment = await this.dataSource.transaction(async (manager) => {
      const order = await OrderPaymentsService.lockOrderForPayment(manager, orderId, customer.id);

      if (order.status !== OrderStatus.New || !order.withinPaymentWindow) {
        throw new DomainError(ErrorCode.OrderNotPayable, `Order ${orderId} cannot be paid`, {
          status: order.status,
          reason: order.status === OrderStatus.New ? 'payment_window_closed' : 'invalid_status',
        });
      }

      if (order.totalMinor === 0) {
        await OrderPaymentsService.markOrderPaid(manager, orderId);

        return null;
      }

      if (order.pendingPayment) {
        if (body.provider !== undefined && order.pendingPayment.provider !== requestedProvider.name) {
          throw new DomainError(ErrorCode.OrderNotPayable, `Order ${orderId} has a payment in progress`, {
            reason: 'payment_in_progress',
            provider: order.pendingPayment.provider,
          });
        }

        return order.pendingPayment;
      }

      if (!isRequestedProviderAvailable) {
        throw new DomainError(
          ErrorCode.PaymentProviderUnavailable,
          `Payment provider ${requestedProvider.name} is unavailable; try again`,
          { provider: requestedProvider.name },
        );
      }

      const paymentValues = {
        orderId,
        provider: requestedProvider.name,
        providerPaymentId: null,
        status: PaymentStatus.Pending,
        amountMinor: order.totalMinor,
        currency: order.currency,
        failureReason: null,
      };
      const insertResult = await manager
        .createQueryBuilder()
        .insert()
        .into(Payment)
        .values({
          ...paymentValues,
          nextAttemptAt: () => 'now() + make_interval(secs => :firstCheckDelaySeconds)',
        })
        .setParameter('firstCheckDelaySeconds', PAYMENT_FIRST_CHECK_DELAY_SECONDS)
        .returning(['id'])
        .updateEntity(false)
        .execute();
      const [insertedPayment] = insertResult.raw as InsertedPaymentRow[];

      return manager.create(Payment, { ...paymentValues, id: insertedPayment.id });
    });

    if (payment === null) {
      return { payment: null, checkoutUrl: null };
    }

    const paymentProvider = this.paymentProviders.getProviderByName(payment.provider);
    const providerPayment = await translateProviderErrors(payment, () =>
      PaymentsService.fetchProviderPayment(paymentProvider, payment),
    );
    const appliedPayment = await this.applyProviderPayment(payment, providerPayment);

    return {
      payment: await this.getPaymentView(appliedPayment.id),
      checkoutUrl: appliedPayment.status === PaymentStatus.Pending ? providerPayment.checkoutUrl : null,
    };
  }

  async cancelOrderPayment(customer: Customer, orderId: string, paymentId: string): Promise<PaymentView> {
    const payment = await this.dataSource.transaction(async (manager) => {
      await OrderPaymentsService.lockOrder(manager, orderId, customer.id);

      const orderPayment = await manager.findOneBy(Payment, { id: paymentId, orderId });

      if (!orderPayment) {
        throw getPaymentNotFoundError(paymentId);
      }

      return orderPayment;
    });

    if (payment.status === PaymentStatus.Canceled) {
      return this.getPaymentView(payment.id);
    }

    if (payment.status !== PaymentStatus.Pending) {
      throw getPaymentNotCancelableError(payment);
    }

    const paymentProvider = this.paymentProviders.getProviderByName(payment.provider);
    const providerPayment = await translateProviderErrors(payment, async () => {
      try {
        return await cancelPaymentAtProvider(
          paymentProvider,
          await getOrCreateProviderPaymentId(paymentProvider, payment),
        );
      } catch (error) {
        if (error instanceof PaymentProviderUnavailableError && payment.providerPaymentId === null) {
          return null;
        }

        throw error;
      }
    });

    if (providerPayment === null) {
      return this.cancelUnsentPayment(payment);
    }

    const appliedPayment = await this.applyProviderPayment(payment, providerPayment);

    if (appliedPayment.status !== PaymentStatus.Canceled) {
      throw getPaymentNotCancelableError(appliedPayment);
    }

    return this.getPaymentView(appliedPayment.id);
  }

  async reconcilePayment(paymentId: string): Promise<void> {
    const manager = this.dataSource.manager;
    const payment = await manager.findOneByOrFail(Payment, { id: paymentId });

    if (payment.status !== PaymentStatus.Pending) {
      return;
    }

    const order = await manager.findOneOrFail(Order, {
      select: { id: true, status: true },
      where: { id: payment.orderId },
    });
    const paymentProvider = this.paymentProviders.getProviderByName(payment.provider);
    let providerPayment: ProviderPayment;

    try {
      providerPayment =
        order.status === OrderStatus.New
          ? await PaymentsService.fetchProviderPayment(paymentProvider, payment)
          : await cancelPaymentAtProvider(
              paymentProvider,
              await getOrCreateProviderPaymentId(paymentProvider, payment),
            );
    } catch (error) {
      if (!(error instanceof PaymentProviderUnavailableError)) {
        throw error;
      }

      if (payment.providerPaymentId !== null) {
        this.logger.warn(`Payment ${payment.id}: provider ${payment.provider} is unavailable; will retry`);

        return;
      }

      await this.markUnsentPaymentFailed(payment);

      return;
    }

    await this.applyProviderPayment(payment, providerPayment);
  }

  private async cancelUnsentPayment(payment: Payment): Promise<PaymentView> {
    const isCanceled = await this.dataSource.transaction(async (manager) => {
      await OrderPaymentsService.lockOrder(manager, payment.orderId);

      const updateResult = await manager.update(
        Payment,
        { id: payment.id, status: PaymentStatus.Pending, providerPaymentId: IsNull() },
        { status: PaymentStatus.Canceled, failureReason: 'provider_unavailable', updatedAt: getDatabaseNow },
      );

      return updateResult.affected === 1;
    });

    const paymentView = await this.getPaymentView(payment.id);

    if (!isCanceled && paymentView.status !== PaymentStatus.Canceled) {
      throw getPaymentNotCancelableError(paymentView);
    }

    return paymentView;
  }

  private async markUnsentPaymentFailed(payment: Payment): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await OrderPaymentsService.lockOrder(manager, payment.orderId);

      const updateResult = await manager.update(
        Payment,
        { id: payment.id, status: PaymentStatus.Pending, providerPaymentId: IsNull() },
        { status: PaymentStatus.Failed, failureReason: 'provider_unavailable', updatedAt: getDatabaseNow },
      );

      if (updateResult.affected === 1) {
        this.logger.warn(`Payment ${payment.id}: provider ${payment.provider} is unavailable; payment marked failed`);
      }
    });
  }

  private static fetchProviderPayment(paymentProvider: PaymentProvider, payment: Payment): Promise<ProviderPayment> {
    if (payment.providerPaymentId === null) {
      return paymentProvider.createPayment(toCreatePaymentInput(payment));
    }

    return paymentProvider.getPayment(payment.providerPaymentId);
  }

  private applyProviderPayment(payment: Payment, providerPayment: ProviderPayment): Promise<AppliedPayment> {
    return this.dataSource.transaction(async (manager) => {
      const lockedOrder = await OrderPaymentsService.lockOrder(manager, payment.orderId);

      return this.paymentEventsService.applyProviderPayment(manager, lockedOrder, payment, providerPayment);
    });
  }

  private getRequestedPaymentProvider(name: string | undefined): PaymentProvider {
    if (name === undefined) {
      return this.paymentProviders.getDefaultProvider();
    }

    const provider = this.paymentProviders.findProviderByName(name);

    if (!provider) {
      throw new DomainError(ErrorCode.ValidationFailed, `Unknown payment provider ${name}`, { provider: name });
    }

    return provider;
  }

  private async getPaymentView(paymentId: string): Promise<PaymentView> {
    const [paymentView] = await OrderPaymentsService.findPaymentViews(this.dataSource.manager, { paymentId });

    return paymentView;
  }
}
