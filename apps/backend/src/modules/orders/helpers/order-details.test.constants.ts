import { OrderStatus } from '@orders/shared';

export const MILLISECONDS_PER_MINUTE = 60_000;

export const ORDER_CREATED_AT = new Date('2026-12-11T10:00:00.000Z');

export const FINAL_AND_PAID_STATUSES = [
  OrderStatus.Paid,
  OrderStatus.Canceled,
  OrderStatus.Expired,
  OrderStatus.Refunded,
] as const;
