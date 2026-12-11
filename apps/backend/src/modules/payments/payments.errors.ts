import { ErrorCode, OrderStatus } from '@orders/shared';

import { ERROR_DETAIL_REASON } from '#common/constants/error-detail-reasons.js';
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
      reason: ERROR_DETAIL_REASON.InvalidStatus,
    });
  }
}

export class OrderPaymentInProgressError extends DomainError {
  constructor(orderId: string, provider: string) {
    super(ErrorCode.OrderNotPayable, `Order ${orderId} has a payment in progress`, {
      reason: ERROR_DETAIL_REASON.PaymentInProgress,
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
