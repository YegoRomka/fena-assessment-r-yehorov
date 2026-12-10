import type { EntityManager, SelectQueryBuilder } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Order } from '#common/entities/order.entity.js';

export interface PaymentWindowRow {
  withinPaymentWindow: boolean;
}

export function getOrderWithItemsQuery(manager: EntityManager, orderId: string): SelectQueryBuilder<Order> {
  return manager
    .createQueryBuilder(Order, 'o')
    .leftJoinAndSelect('o.items', 'i')
    .where('o.id = :orderId', { orderId })
    .orderBy('i.productId', 'ASC');
}

export function selectWithinPaymentWindow(query: SelectQueryBuilder<Order>): SelectQueryBuilder<Order> {
  return query
    .addSelect('o.created_at > now() - make_interval(mins => :paymentWindow)', 'withinPaymentWindow')
    .setParameter('paymentWindow', ORDER_PAYMENT_WINDOW_MINUTES);
}
