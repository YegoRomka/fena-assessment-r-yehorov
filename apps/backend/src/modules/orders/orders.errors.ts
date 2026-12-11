import { ErrorCode, OrderStatus } from '@orders/shared';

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

export class OrderEditWindowClosedError extends DomainError {
  constructor(orderId: string) {
    super(ErrorCode.OrderNotEditable, `The payment window of order ${orderId} is over`, {
      reason: 'payment_window_closed',
    });
  }
}

export class OrderNotCancelableError extends DomainError {
  constructor(orderId: string, status: OrderStatus) {
    super(ErrorCode.InvalidStatusTransition, `Order ${orderId} cannot be canceled`, { status });
  }
}

export class OrderCancelWindowClosedError extends DomainError {
  constructor(orderId: string) {
    super(ErrorCode.InvalidStatusTransition, `The payment window of order ${orderId} is over`, {
      status: OrderStatus.New,
      reason: 'payment_window_closed',
    });
  }
}
