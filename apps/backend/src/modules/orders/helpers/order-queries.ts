import { OrderStatus, transitionSources } from '@orders/shared';
import type { EntityManager, SelectQueryBuilder } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Order } from '#common/entities/order.entity.js';
import { PAYMENT_WINDOW_START_SQL } from '#modules/orders/orders.constants.js';

export function getOrderWithItemsQuery(manager: EntityManager, orderId: string): SelectQueryBuilder<Order> {
  return manager
    .createQueryBuilder(Order, 'o')
    .leftJoinAndSelect('o.items', 'i')
    .where('o.id = :orderId', { orderId })
    .orderBy('i.productId', 'ASC');
}

export function selectWithinPaymentWindow(query: SelectQueryBuilder<Order>): SelectQueryBuilder<Order> {
  return query
    .addSelect(`o.created_at > ${PAYMENT_WINDOW_START_SQL}`, 'withinPaymentWindow')
    .setParameter('paymentWindow', ORDER_PAYMENT_WINDOW_MINUTES);
}

export function whereDueForExpiry(query: SelectQueryBuilder<Order>): SelectQueryBuilder<Order> {
  return query
    .andWhere('o.status IN (:...expirableStatuses)', { expirableStatuses: transitionSources(OrderStatus.Expired) })
    .andWhere(`o.created_at <= ${PAYMENT_WINDOW_START_SQL}`, { paymentWindow: ORDER_PAYMENT_WINDOW_MINUTES });
}
