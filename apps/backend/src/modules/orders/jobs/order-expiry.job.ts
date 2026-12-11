import { Injectable, Logger } from '@nestjs/common';
import { OrderStatus, transitionSources } from '@orders/shared';
import { DataSource, In, type EntityManager } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Customer } from '#common/entities/customer.entity.js';
import { OrderItem } from '#common/entities/order-item.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { buildOrderExpiredMessage } from '#modules/orders/helpers/order-messages.js';
import { OrderPaymentsService } from '#modules/orders/order-payments.service.js';
import { StockService } from '#modules/stock/stock.service.js';
import type { StockReservationLine } from '#modules/stock/stock.types.js';

import { ORDER_EXPIRY_BATCH_SIZE, ORDER_EXPIRY_POLL_INTERVAL_MS } from './order-expiry.constants.js';
import type { ExpiredOrderRow } from './order-expiry.types.js';

@Injectable()
export class OrderExpiryJob extends PollingJob {
  protected readonly logger = new Logger(OrderExpiryJob.name);
  protected readonly pollIntervalMs = ORDER_EXPIRY_POLL_INTERVAL_MS;

  constructor(private readonly dataSource: DataSource) {
    super();
  }

  protected async runBatch(): Promise<void> {
    const expiredOrderCount = await this.expireDueOrders();

    if (expiredOrderCount > 0) {
      this.logger.log(`Expired ${expiredOrderCount} orders`);
    }
  }

  async expireDueOrders(): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const expiredOrders = await OrderExpiryJob.markDueOrdersExpired(manager);

      if (expiredOrders.length === 0) {
        return 0;
      }

      const expiredOrderIds = expiredOrders.map((order) => order.id);
      const expiredOrderItems = await manager.find(OrderItem, {
        select: { productId: true, quantity: true },
        where: { orderId: In(expiredOrderIds) },
      });

      await StockService.releaseReservedStock(manager, OrderExpiryJob.sumQuantitiesByProduct(expiredOrderItems));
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
    });
  }

  private static async markDueOrdersExpired(manager: EntityManager): Promise<ExpiredOrderRow[]> {
    const dueOrdersQuery = manager
      .createQueryBuilder(Order, 'o')
      .select('o.id')
      .where('o.status IN (:...expirableStatuses)')
      .andWhere('o.created_at <= now() - make_interval(mins => :paymentWindow)')
      .orderBy('o.created_at', 'ASC')
      .limit(ORDER_EXPIRY_BATCH_SIZE)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked');
    const updateResult = await manager
      .createQueryBuilder()
      .update(Order)
      .set({ status: OrderStatus.Expired, updatedAt: getDatabaseNow })
      .where(`id IN (${dueOrdersQuery.getQuery()})`)
      .setParameters({
        expirableStatuses: transitionSources(OrderStatus.Expired),
        paymentWindow: ORDER_PAYMENT_WINDOW_MINUTES,
      })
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
