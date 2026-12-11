import { Injectable, Logger } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '@orders/shared';
import { DataSource, IsNull } from 'typeorm';

import { PAYMENT_FAILURE_REASON } from '#common/constants/payment-failure-reasons.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { failAfterCommit, runTransaction } from '#common/helpers/run-transaction.js';
import { OrderExpiryService } from '#modules/orders/expiry/order-expiry.service.js';
import { lockOrder } from '#modules/orders/helpers/order-locks.js';
import { OrderPaymentsService } from '#modules/orders/order-payments.service.js';
import type { PaymentView } from '#modules/orders/orders.dto.js';

import { PaymentEventsService } from './events/payment-events.service.js';
import type { AppliedPayment } from './events/payment-events.types.js';
import {
  cancelPaymentAtProvider,
  getOrCreateProviderPaymentId,
  toCreatePaymentInput,
  translateProviderErrors,
} from './helpers/provider-calls.js';
import { PAYMENT_FIRST_CHECK_DELAY_SECONDS } from './payments.constants.js';
import type { CreateOrderPaymentBody, PaymentCheckout } from './payments.dto.js';
import {
  OrderNotPayableError,
  OrderPaymentInProgressError,
  PaymentNotCancelableError,
  PaymentNotFoundError,
  UnknownPaymentProviderError,
} from './payments.errors.js';
import type { InsertedPaymentRow } from './payments.types.js';
import { PaymentProviderRegistry } from './providers/payment-provider-registry.js';
import { PaymentProviderUnavailableError } from './providers/payment-provider.errors.js';
import type { PaymentProvider, ProviderPayment } from './providers/payment-provider.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviders: PaymentProviderRegistry,
    private readonly paymentEventsService: PaymentEventsService,
  ) {}

  async createOrderPayment(
    customer: Customer,
    orderId: string,
    body: CreateOrderPaymentBody,
  ): Promise<PaymentCheckout> {
    const payment = await runTransaction(this.dataSource, async (manager) => {
      const order = await OrderPaymentsService.lockOrderForPayment(manager, orderId, customer.id);

      if (order.status !== OrderStatus.New) {
        throw new OrderNotPayableError(orderId, order.status);
      }

      if (await OrderExpiryService.expireOrderIfDue(manager, orderId)) {
        return failAfterCommit(new OrderNotPayableError(orderId, OrderStatus.Expired));
      }

      if (order.totalMinor === 0) {
        await OrderPaymentsService.markOrderPaid(manager, orderId);

        return null;
      }

      const requestedProvider = this.getRequestedPaymentProvider(body.provider);

      if (order.pendingPayment) {
        if (body.provider !== undefined && order.pendingPayment.provider !== requestedProvider.name) {
          throw new OrderPaymentInProgressError(orderId, order.pendingPayment.provider);
        }

        return order.pendingPayment;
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
      this.fetchProviderPaymentOrFailUnsent(paymentProvider, payment),
    );
    const appliedPayment = await this.applyProviderPayment(payment, providerPayment);

    return {
      payment: await this.getPaymentView(appliedPayment.id),
      checkoutUrl: appliedPayment.status === PaymentStatus.Pending ? providerPayment.checkoutUrl : null,
    };
  }

  async cancelOrderPayment(customer: Customer, orderId: string, paymentId: string): Promise<PaymentView> {
    const payment = await this.dataSource.transaction(async (manager) => {
      await lockOrder(manager, orderId, customer.id);

      const orderPayment = await manager.findOneBy(Payment, { id: paymentId, orderId });

      if (!orderPayment) {
        throw new PaymentNotFoundError(paymentId);
      }

      return orderPayment;
    });

    if (payment.status === PaymentStatus.Canceled) {
      return this.getPaymentView(payment.id);
    }

    if (payment.status !== PaymentStatus.Pending) {
      throw new PaymentNotCancelableError(payment);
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
      throw new PaymentNotCancelableError(appliedPayment);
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
      await lockOrder(manager, payment.orderId);

      const updateResult = await manager.update(
        Payment,
        { id: payment.id, status: PaymentStatus.Pending, providerPaymentId: IsNull() },
        {
          status: PaymentStatus.Canceled,
          failureReason: PAYMENT_FAILURE_REASON.ProviderUnavailable,
          updatedAt: getDatabaseNow,
        },
      );

      return updateResult.affected === 1;
    });

    const paymentView = await this.getPaymentView(payment.id);

    if (!isCanceled && paymentView.status !== PaymentStatus.Canceled) {
      throw new PaymentNotCancelableError(paymentView);
    }

    return paymentView;
  }

  private async markUnsentPaymentFailed(payment: Payment): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await lockOrder(manager, payment.orderId);

      const updateResult = await manager.update(
        Payment,
        { id: payment.id, status: PaymentStatus.Pending, providerPaymentId: IsNull() },
        {
          status: PaymentStatus.Failed,
          failureReason: PAYMENT_FAILURE_REASON.ProviderUnavailable,
          updatedAt: getDatabaseNow,
        },
      );

      if (updateResult.affected === 1) {
        this.logger.warn(`Payment ${payment.id}: provider ${payment.provider} is unavailable; payment marked failed`);
      }
    });
  }

  private async fetchProviderPaymentOrFailUnsent(
    paymentProvider: PaymentProvider,
    payment: Payment,
  ): Promise<ProviderPayment> {
    try {
      return await PaymentsService.fetchProviderPayment(paymentProvider, payment);
    } catch (error) {
      if (error instanceof PaymentProviderUnavailableError && payment.providerPaymentId === null) {
        await this.markUnsentPaymentFailed(payment);
      }

      throw error;
    }
  }

  private static fetchProviderPayment(paymentProvider: PaymentProvider, payment: Payment): Promise<ProviderPayment> {
    if (payment.providerPaymentId === null) {
      return paymentProvider.createPayment(toCreatePaymentInput(payment));
    }

    return paymentProvider.getPayment(payment.providerPaymentId);
  }

  private applyProviderPayment(payment: Payment, providerPayment: ProviderPayment): Promise<AppliedPayment> {
    return this.dataSource.transaction(async (manager) => {
      const lockedOrder = await lockOrder(manager, payment.orderId);

      return this.paymentEventsService.applyProviderPayment(manager, lockedOrder, payment, providerPayment);
    });
  }

  private getRequestedPaymentProvider(name: string | undefined): PaymentProvider {
    if (name === undefined) {
      return this.paymentProviders.getDefaultProvider();
    }

    const provider = this.paymentProviders.findProviderByName(name);

    if (!provider) {
      throw new UnknownPaymentProviderError(name);
    }

    return provider;
  }

  private async getPaymentView(paymentId: string): Promise<PaymentView> {
    const [paymentView] = await OrderPaymentsService.findPaymentViews(this.dataSource.manager, { paymentId });

    return paymentView;
  }
}
