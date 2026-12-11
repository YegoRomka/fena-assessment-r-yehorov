import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { OrderNotFoundError } from '#modules/orders/orders.errors.js';
import { OrdersService } from '#modules/orders/orders.service.js';

import { buildOrderStatementMessage } from './helpers/order-message-builders.js';
import { getOrderMessageKeys } from './helpers/order-message-keys.js';
import type { FailedOrderMessage } from './order-messages.dto.js';
import type { OrderPaymentIdRow } from './order-messages.types.js';

@Injectable()
export class OrderMessagesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly ordersService: OrdersService,
  ) {}

  async requestOrderStatement(customer: Customer, orderId: string): Promise<void> {
    const order = await this.ordersService.getOrderDetails(customer, orderId);

    await MessagesService.requestMessage(this.dataSource.manager, buildOrderStatementMessage(customer.email, order));
  }

  async getFailedOrderMessages(customer: Customer, orderId: string): Promise<FailedOrderMessage[]> {
    const manager = this.dataSource.manager;
    const messageKeys = await OrderMessagesService.findOrderMessageKeys(manager, customer.id, orderId);

    return MessagesService.findFailedMessages(manager, messageKeys);
  }

  async resendFailedOrderMessages(customer: Customer, orderId: string): Promise<void> {
    const manager = this.dataSource.manager;
    const messageKeys = await OrderMessagesService.findOrderMessageKeys(manager, customer.id, orderId);

    await MessagesService.resendFailedMessages(manager, messageKeys);
  }

  private static async findOrderMessageKeys(
    manager: EntityManager,
    customerId: string,
    orderId: string,
  ): Promise<string[]> {
    const rows = await manager
      .createQueryBuilder(Order, 'o')
      .leftJoin(Payment, 'p', 'p.orderId = o.id')
      .select('p.id', 'paymentId')
      .where('o.id = :orderId AND o.customerId = :customerId', { orderId, customerId })
      .getRawMany<OrderPaymentIdRow>();

    if (rows.length === 0) {
      throw new OrderNotFoundError(orderId);
    }

    const paymentIds = rows.flatMap((row) => (row.paymentId === null ? [] : [row.paymentId]));

    return getOrderMessageKeys(orderId, paymentIds);
  }
}
