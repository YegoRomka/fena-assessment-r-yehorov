import { ErrorCode } from '@orders/shared';

import { DomainError } from './domain-error.js';

export class ProductNotFoundError extends DomainError {
  constructor(productId: string) {
    super(ErrorCode.ProductNotFound, `Product ${productId} not found`, { productId });
  }
}
