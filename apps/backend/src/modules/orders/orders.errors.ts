import { ErrorCode, type OrderStatus } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class OrderNotFoundError extends DomainError {
  constructor(orderId: string) {
    super(ErrorCode.OrderNotFound, `Order ${orderId} not found`);
  }
}

export class OrderNotEditableError extends DomainError {
  constructor(orderId: string, status: OrderStatus) {
    super(ErrorCode.OrderNotEditable, `Order ${orderId} can no longer be changed`, { status });
  }
}

export class OrderEditBlockedByPaymentError extends DomainError {
  constructor(orderId: string) {
    super(ErrorCode.OrderNotEditable, `Order ${orderId} has a payment in progress`, {
      reason: 'payment_in_progress',
    });
  }
}

export class OrderNotCancelableError extends DomainError {
  constructor(orderId: string, status: OrderStatus) {
    super(ErrorCode.InvalidStatusTransition, `Order ${orderId} cannot be canceled`, { status });
  }
}
