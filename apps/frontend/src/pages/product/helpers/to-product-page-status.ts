import { ErrorCode } from '@orders/shared';

import type { ProductPageStatus } from '../product.types.ts';

export function toProductPageStatus(isPending: boolean, errorCode: ErrorCode | null): ProductPageStatus {
  if (isPending) {
    return 'loading';
  }

  if (errorCode === ErrorCode.ProductNotFound) {
    return 'not-found';
  }

  return errorCode ? 'error' : 'ready';
}
