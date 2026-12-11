import { OrderStatus } from '@orders/shared';

import type { OrderSummary } from '#common/api/api-types.ts';

export function toOrderGroups(orders: OrderSummary[]) {
  return {
    newOrders: orders.filter((order) => order.status === OrderStatus.New),
    pastOrders: orders.filter((order) => order.status !== OrderStatus.New),
  };
}
