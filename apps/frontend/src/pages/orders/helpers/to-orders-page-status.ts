import type { OrdersPageStatus } from '../orders.types.ts';

export function toOrdersPageStatus(isPending: boolean, isError: boolean): OrdersPageStatus {
  if (isPending) {
    return 'loading';
  }

  return isError ? 'error' : 'ready';
}
