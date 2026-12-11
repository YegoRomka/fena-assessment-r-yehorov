import type { EntityManager } from 'typeorm';

import { Order } from '#common/entities/order.entity.js';
import { OrderNotFoundError } from '#modules/orders/orders.errors.js';
import type { LockedOrder } from '#modules/orders/orders.types.js';

export async function lockOrder(manager: EntityManager, orderId: string, customerId?: string): Promise<LockedOrder> {
  const query = manager
    .createQueryBuilder(Order, 'o')
    .select(['o.id', 'o.status'])
    .where('o.id = :orderId', { orderId })
    .setLock('pessimistic_write');

  if (customerId !== undefined) {
    query.andWhere('o.customerId = :customerId', { customerId });
  }

  const order = await query.getOne();

  if (!order) {
    throw new OrderNotFoundError(orderId);
  }

  return { id: order.id, status: order.status };
}
