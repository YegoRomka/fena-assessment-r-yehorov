import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class ProductPriceUnavailableError extends DomainError {
  constructor(productId: string) {
    super(ErrorCode.ProductPriceUnavailable, `Product ${productId} has no price in the order currency`, { productId });
  }
}

export class InsufficientStockError extends DomainError {
  constructor(productId: string) {
    super(ErrorCode.InsufficientStock, `Not enough stock for product ${productId}`, { productId });
  }
}
