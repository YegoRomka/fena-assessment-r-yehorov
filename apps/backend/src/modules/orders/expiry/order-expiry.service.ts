import { OrderStatus } from '@orders/shared';
import { In, type EntityManager } from 'typeorm';

import { Customer } from '#common/entities/customer.entity.js';
import { OrderItem } from '#common/entities/order-item.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { whereDueForExpiry } from '#modules/orders/helpers/order-queries.js';
import { buildOrderExpiredMessage } from '#modules/orders/messages/helpers/order-message-builders.js';
import { OrderPaymentsService } from '#modules/orders/order-payments.service.js';
import { StockService } from '#modules/stock/stock.service.js';
import type { StockReservationLine } from '#modules/stock/stock.types.js';

import { ORDER_EXPIRY_BATCH_SIZE } from './order-expiry.constants.js';
import type { ExpiredOrderRow, OrderExpiryScope } from './order-expiry.types.js';

export class OrderExpiryService {
  static async expireDueOrders(manager: EntityManager, scope: OrderExpiryScope = {}): Promise<number> {
    const expiredOrders = await OrderExpiryService.markDueOrdersExpired(manager, scope);

    if (expiredOrders.length === 0) {
      return 0;
    }

    const expiredOrderIds = expiredOrders.map((order) => order.id);
    const expiredOrderItems = await manager.find(OrderItem, {
      select: { productId: true, quantity: true },
      where: { orderId: In(expiredOrderIds) },
    });

    await StockService.releaseReservedStock(manager, OrderExpiryService.sumQuantitiesByProduct(expiredOrderItems));
    await OrderPaymentsService.schedulePendingPaymentCheck(manager, expiredOrderIds);

    const customers = await manager.find(Customer, {
      select: { id: true, email: true },
      where: { id: In([...new Set(expiredOrders.map((order) => order.customer_id))]) },
    });
    const emailByCustomerId = new Map(customers.map((customer) => [customer.id, customer.email]));

    for (const expiredOrder of expiredOrders) {
      const recipient = emailByCustomerId.get(expiredOrder.customer_id);

      if (recipient) {
        await MessagesService.requestMessage(
          manager,
          buildOrderExpiredMessage(recipient, { id: expiredOrder.id, number: parseBigint(expiredOrder.number) }),
        );
      }
    }

    return expiredOrders.length;
  }

  static async expireOrderIfDue(manager: EntityManager, orderId: string): Promise<boolean> {
    return (await OrderExpiryService.expireDueOrders(manager, { orderId })) > 0;
  }

  private static async markDueOrdersExpired(
    manager: EntityManager,
    scope: OrderExpiryScope,
  ): Promise<ExpiredOrderRow[]> {
    const dueOrdersQuery = whereDueForExpiry(manager.createQueryBuilder(Order, 'o').select('o.id'))
      .orderBy('o.created_at', 'ASC')
      .limit(ORDER_EXPIRY_BATCH_SIZE)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked');

    if (scope.orderId !== undefined) {
      dueOrdersQuery.andWhere('o.id = :orderId', { orderId: scope.orderId });
    }

    if (scope.customerId !== undefined) {
      dueOrdersQuery.andWhere('o.customer_id = :customerId', { customerId: scope.customerId });
    }

    const updateResult = await manager
      .createQueryBuilder()
      .update(Order)
      .set({ status: OrderStatus.Expired, updatedAt: getDatabaseNow })
      .where(`id IN (${dueOrdersQuery.getQuery()})`)
      .setParameters(dueOrdersQuery.getParameters())
      .returning(['id', 'customerId', 'number'])
      .updateEntity(false)
      .execute();

    return updateResult.raw as ExpiredOrderRow[];
  }

  private static sumQuantitiesByProduct(lines: StockReservationLine[]): StockReservationLine[] {
    const quantityByProduct = new Map<string, number>();

    for (const line of lines) {
      quantityByProduct.set(line.productId, (quantityByProduct.get(line.productId) ?? 0) + line.quantity);
    }

    return [...quantityByProduct].map(([productId, quantity]) => ({ productId, quantity }));
  }
}
