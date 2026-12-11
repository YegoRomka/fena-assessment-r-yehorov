import { ErrorCode, OrderStatus } from '@orders/shared';

import type { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

export class PaymentNotFoundError extends DomainError {
  constructor(paymentId: string) {
    super(ErrorCode.PaymentNotFound, `Payment ${paymentId} not found`);
  }
}

export class PaymentNotCancelableError extends DomainError {
  constructor(payment: Pick<Payment, 'id' | 'status'>) {
    super(ErrorCode.PaymentNotCancelable, `Payment ${payment.id} cannot be canceled`, { status: payment.status });
  }
}

export class OrderNotPayableError extends DomainError {
  constructor(orderId: string, status: OrderStatus) {
    super(ErrorCode.OrderNotPayable, `Order ${orderId} cannot be paid`, {
      status,
      reason: status === OrderStatus.New ? 'payment_window_closed' : 'invalid_status',
    });
  }
}

export class OrderPaymentInProgressError extends DomainError {
  constructor(orderId: string, provider: string) {
    super(ErrorCode.OrderNotPayable, `Order ${orderId} has a payment in progress`, {
      reason: 'payment_in_progress',
      provider,
    });
  }
}

export class PaymentProviderUnreachableError extends DomainError {
  constructor(provider: string, details: Record<string, string>) {
    super(ErrorCode.PaymentProviderUnavailable, `Payment provider ${provider} is unavailable; try again`, details);
  }
}

export class UnknownPaymentProviderError extends DomainError {
  constructor(provider: string) {
    super(ErrorCode.ValidationFailed, `Unknown payment provider ${provider}`, { provider });
  }
}
