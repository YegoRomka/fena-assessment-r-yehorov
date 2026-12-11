import { ErrorCode, type OrderStatus } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class OrderNotRefundableError extends DomainError {
  constructor(orderId: string, status: OrderStatus) {
    super(ErrorCode.OrderNotRefundable, `Order ${orderId} cannot be refunded`, { status });
  }
}

export class RefundInProgressError extends DomainError {
  constructor(orderId: string) {
    super(ErrorCode.RefundInProgress, `Order ${orderId} has a refund in progress`);
  }
}
