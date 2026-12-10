import { Param, ParseUUIDPipe } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export function UuidParam(name: string, code: ErrorCode, message: string): ParameterDecorator {
  return Param(name, new ParseUUIDPipe({ exceptionFactory: () => new DomainError(code, message) }));
}

export function OrderIdParam(): ParameterDecorator {
  return UuidParam('orderId', ErrorCode.OrderNotFound, 'Order not found');
}

export function PaymentIdParam(): ParameterDecorator {
  return UuidParam('paymentId', ErrorCode.PaymentNotFound, 'Payment not found');
}
