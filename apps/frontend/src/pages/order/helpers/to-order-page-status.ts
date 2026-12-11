import { ErrorCode } from '@orders/shared';

import type { OrderPageStatus } from '../order.types.ts';

export function toOrderPageStatus(isPending: boolean, errorCode: ErrorCode | null): OrderPageStatus {
  if (isPending) {
    return 'loading';
  }

  if (errorCode === ErrorCode.OrderNotFound) {
    return 'not-found';
  }

  return errorCode ? 'error' : 'ready';
}
