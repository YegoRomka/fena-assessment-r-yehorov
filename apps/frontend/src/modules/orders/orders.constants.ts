import { OrderStatus } from '@orders/shared';

import type { OrderStatusKey } from './orders.types.ts';

export const ORDER_STATUS_KEYS: Record<OrderStatus, OrderStatusKey> = {
  [OrderStatus.New]: 'new',
  [OrderStatus.Paid]: 'paid',
  [OrderStatus.Canceled]: 'canceled',
  [OrderStatus.Expired]: 'expired',
  [OrderStatus.Refunded]: 'refunded',
};
