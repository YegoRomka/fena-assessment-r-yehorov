import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export function getOrderNotFoundError(orderId: string): DomainError {
  return new DomainError(ErrorCode.OrderNotFound, `Order ${orderId} not found`);
}
