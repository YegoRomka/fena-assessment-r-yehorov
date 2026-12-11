import type { OrdersPageStatus } from '../orders.types.ts';

export function toOrdersPageStatus(isPending: boolean, isError: boolean, orderCount: number): OrdersPageStatus {
  if (isPending) {
    return 'loading';
  }

  if (isError) {
    return 'error';
  }

  return orderCount === 0 ? 'empty' : 'ready';
}
