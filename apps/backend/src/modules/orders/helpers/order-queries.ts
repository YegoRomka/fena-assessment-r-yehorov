import type { EntityManager, SelectQueryBuilder } from 'typeorm';

import { Order } from '#common/entities/order.entity.js';

export function getOrderWithItemsQuery(manager: EntityManager, orderId: string): SelectQueryBuilder<Order> {
  return manager
    .createQueryBuilder(Order, 'o')
    .leftJoinAndSelect('o.items', 'i')
    .where('o.id = :orderId', { orderId })
    .orderBy('i.productId', 'ASC');
}
