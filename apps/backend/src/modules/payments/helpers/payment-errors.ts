import { ErrorCode } from '@orders/shared';

import type { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

export function getPaymentNotFoundError(paymentId: string): DomainError {
  return new DomainError(ErrorCode.PaymentNotFound, `Payment ${paymentId} not found`);
}

export function getPaymentNotCancelableError(payment: Pick<Payment, 'id' | 'status'>): DomainError {
  return new DomainError(ErrorCode.PaymentNotCancelable, `Payment ${payment.id} cannot be canceled`, {
    status: payment.status,
  });
}
