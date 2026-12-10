import { Injectable } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus } from '@orders/shared';
import { DataSource } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { OrderPaymentsService } from '#modules/orders/order-payments.service.js';
import type { PaymentView } from '#modules/orders/orders.dto.js';

import { getPaymentNotCancelableError, getPaymentNotFoundError } from './helpers/payment-errors.js';
import {
  cancelPaymentAtProvider,
  getOrCreateProviderPaymentId,
  toCreatePaymentInput,
  translateProviderErrors,
} from './helpers/provider-calls.js';
import { PaymentEventsService, type AppliedPayment } from './payment-events.service.js';
import type { CreateOrderPaymentBody, PaymentCheckout } from './payments.dto.js';
import { PaymentProviderRegistry } from './providers/payment-provider-registry.js';
import type { PaymentProvider, ProviderPayment } from './providers/payment-provider.js';

@Injectable()
export class PaymentsService {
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
    const requestedProvider = this.getRequestedPaymentProvider(body.provider);

    const payment = await this.dataSource.transaction(async (manager) => {
      const order = await OrderPaymentsService.lockOrderForPayment(manager, orderId, customer.id);

      if (order.status !== OrderStatus.New || !order.withinPaymentWindow) {
        throw new DomainError(ErrorCode.OrderNotPayable, `Order ${orderId} cannot be paid`, {
          status: order.status,
          reason: order.status === OrderStatus.New ? 'payment_window_closed' : 'invalid_status',
        });
      }

      if (order.totalMinor === 0) {
        throw new DomainError(ErrorCode.OrderNotPayable, `Order ${orderId} has nothing to pay`, {
          reason: 'zero_total',
        });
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

      const newPayment = manager.create(Payment, {
        orderId,
        provider: requestedProvider.name,
        providerPaymentId: null,
        status: PaymentStatus.Pending,
        amountMinor: order.totalMinor,
        currency: order.currency,
        failureReason: null,
      });

      await manager.insert(Payment, newPayment);

      return newPayment;
    });

    const paymentProvider = this.paymentProviders.getProviderByName(payment.provider);
    const providerPayment = await translateProviderErrors(payment, () => {
      if (payment.providerPaymentId === null) {
        return paymentProvider.createPayment(toCreatePaymentInput(payment));
      }

      return paymentProvider.getPayment(payment.providerPaymentId);
    });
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
    const providerPayment = await translateProviderErrors(payment, async () =>
      cancelPaymentAtProvider(paymentProvider, await getOrCreateProviderPaymentId(paymentProvider, payment)),
    );
    const appliedPayment = await this.applyProviderPayment(payment, providerPayment);

    if (appliedPayment.status !== PaymentStatus.Canceled) {
      throw getPaymentNotCancelableError(appliedPayment);
    }

    return this.getPaymentView(appliedPayment.id);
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
