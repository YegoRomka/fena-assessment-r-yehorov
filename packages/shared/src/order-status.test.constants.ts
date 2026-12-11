import { OrderStatus } from './order-status.js';

export const ORDER_STATUSES = [
  OrderStatus.New,
  OrderStatus.Paid,
  OrderStatus.Canceled,
  OrderStatus.Expired,
  OrderStatus.Refunded,
] as const;

export const ORDER_FLOW_TRANSITIONS: readonly (readonly [OrderStatus, OrderStatus])[] = [
  [OrderStatus.New, OrderStatus.Paid],
  [OrderStatus.New, OrderStatus.Canceled],
  [OrderStatus.New, OrderStatus.Expired],
  [OrderStatus.Paid, OrderStatus.Refunded],
];
