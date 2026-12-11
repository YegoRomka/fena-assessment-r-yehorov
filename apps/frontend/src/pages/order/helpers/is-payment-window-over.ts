import { OrderStatus } from '@orders/shared';

import type { OrderDetails } from '#common/api/api-types.ts';

export function isPaymentWindowOver(order: OrderDetails, now: number): boolean {
  return order.status === OrderStatus.New && order.expiresAt !== null && new Date(order.expiresAt).getTime() <= now;
}
