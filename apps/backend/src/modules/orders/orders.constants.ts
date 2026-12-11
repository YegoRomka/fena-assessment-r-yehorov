import { OrderStatus } from '@orders/shared';

export const ORDER_STATUSES = Object.values(OrderStatus).filter((value) => typeof value === 'number');

export const PAYMENT_WINDOW_START_SQL = 'now() - make_interval(mins => :paymentWindow)';
