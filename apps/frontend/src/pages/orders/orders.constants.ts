import { OrderStatus } from '@orders/shared';

export const EXPIRY_TICK_MS = 15_000;
export const SKELETON_COUNT = 3;
export const STATUS_STATS_ORDER: readonly OrderStatus[] = [
  OrderStatus.New,
  OrderStatus.Paid,
  OrderStatus.Refunded,
  OrderStatus.Canceled,
  OrderStatus.Expired,
];
