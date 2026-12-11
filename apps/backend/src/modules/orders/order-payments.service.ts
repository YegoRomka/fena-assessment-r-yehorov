import { OrderStatus, PaymentStatus, transitionSources } from '@orders/shared';
import { In, type EntityManager } from 'typeorm';

import { Customer } from '#common/entities/customer.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';
import { MessagesService } from '#modules/messages/messages.service.js';

import { calculateOrderTotalMinor, toOrderDetails, toPaymentView } from './helpers/order-details.js';
import { getOrderNotFoundError } from './helpers/order-errors.js';
import {
  buildOrderPaidMessage,
  buildOrderRefundedMessage,
  buildPaymentRefundedMessage,
  type OrderReference,
} from './helpers/order-messages.js';
import { getOrderWithItemsQuery, selectWithinPaymentWindow, type PaymentWindowRow } from './helpers/order-queries.js';
import type { PaymentView } from './orders.dto.js';

export interface LockedOrder {
  id: string;
  status: OrderStatus;
}

export interface PayableOrder extends LockedOrder {
  currency: Order['currency'];
  totalMinor: number;
  withinPaymentWindow: boolean;
  pendingPayment: Payment | null;
}

export type RefundedAmount = Pick<Payment, 'amountMinor' | 'currency'>;

export type RefundedPayment = RefundedAmount & Pick<Payment, 'id'>;

type OrderWithPendingPayment = Order & { pendingPayment?: Payment };

export class OrderPaymentsService {
  static async lockOrder(manager: EntityManager, orderId: string, customerId?: string): Promise<LockedOrder> {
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
      throw getOrderNotFoundError(orderId);
    }

    return { id: order.id, status: order.status };
  }

  static async lockOrderForPayment(
    manager: EntityManager,
    orderId: string,
    customerId?: string,
  ): Promise<PayableOrder> {
    const lockedOrder = await OrderPaymentsService.lockOrder(manager, orderId, customerId);
    const { entities, raw } = await selectWithinPaymentWindow(
      getOrderWithItemsQuery(manager, orderId).leftJoinAndMapOne(
        'o.pendingPayment',
        Payment,
        'p',
        'p.orderId = o.id AND p.status = :pendingStatus',
        { pendingStatus: PaymentStatus.Pending },
      ),
    ).getRawAndEntities<PaymentWindowRow>();
    const order = entities[0] as OrderWithPendingPayment;

    return {
      ...lockedOrder,
      currency: order.currency,
      totalMinor: calculateOrderTotalMinor(order),
      withinPaymentWindow: raw[0].withinPaymentWindow,
      pendingPayment: order.pendingPayment ?? null,
    };
  }

  static async markOrderPaid(manager: EntityManager, orderId: string): Promise<boolean> {
    const updateResult = await manager.update(
      Order,
      { id: orderId, status: In(transitionSources(OrderStatus.Paid)) },
      { status: OrderStatus.Paid, updatedAt: getDatabaseNow },
    );

    if (updateResult.affected !== 1) {
      return false;
    }

    const { entities, raw } = await getOrderWithItemsQuery(manager, orderId)
      .innerJoin(Customer, 'c', 'c.id = o.customerId')
      .addSelect('c.email', 'customerEmail')
      .getRawAndEntities<{ customerEmail: string }>();

    await MessagesService.requestMessage(
      manager,
      buildOrderPaidMessage(raw[0].customerEmail, toOrderDetails(entities[0], [], [])),
    );

    return true;
  }

  static async schedulePendingPaymentCheck(manager: EntityManager, orderIds: string[]): Promise<void> {
    await manager.update(
      Payment,
      { orderId: In(orderIds), status: PaymentStatus.Pending },
      { nextAttemptAt: getDatabaseNow },
    );
  }

  static async markOrderRefunded(
    manager: EntityManager,
    orderId: string,
    refundedAmount: RefundedAmount,
  ): Promise<boolean> {
    const updateResult = await manager.update(
      Order,
      { id: orderId, status: In(transitionSources(OrderStatus.Refunded)) },
      { status: OrderStatus.Refunded, updatedAt: getDatabaseNow },
    );

    if (updateResult.affected !== 1) {
      return false;
    }

    const recipient = await OrderPaymentsService.getOrderRecipient(manager, orderId);

    await MessagesService.requestMessage(
      manager,
      buildOrderRefundedMessage(recipient.email, recipient.order, refundedAmount.amountMinor, refundedAmount.currency),
    );

    return true;
  }

  static async requestPaymentRefundedMessage(
    manager: EntityManager,
    orderId: string,
    refundedPayment: RefundedPayment,
  ): Promise<void> {
    const recipient = await OrderPaymentsService.getOrderRecipient(manager, orderId);

    await MessagesService.requestMessage(
      manager,
      buildPaymentRefundedMessage(
        recipient.email,
        recipient.order,
        refundedPayment.id,
        refundedPayment.amountMinor,
        refundedPayment.currency,
      ),
    );
  }

  static async findPaymentViews(
    manager: EntityManager,
    paymentFilter: { orderId: string } | { paymentId: string },
  ): Promise<PaymentView[]> {
    const query = manager
      .createQueryBuilder(Payment, 'p')
      .leftJoinAndSelect('p.refunds', 'r')
      .orderBy('p.createdAt', 'ASC')
      .addOrderBy('r.createdAt', 'ASC');

    if ('orderId' in paymentFilter) {
      query.where('p.orderId = :orderId', { orderId: paymentFilter.orderId });
    } else {
      query.where('p.id = :paymentId', { paymentId: paymentFilter.paymentId });
    }

    const payments = await query.getMany();

    return payments.map((payment) => toPaymentView(payment, payment.refunds));
  }

  private static async getOrderRecipient(
    manager: EntityManager,
    orderId: string,
  ): Promise<{ email: string; order: OrderReference }> {
    const row = await manager
      .createQueryBuilder(Order, 'o')
      .select('o.number', 'number')
      .addSelect('c.email', 'email')
      .innerJoin(Customer, 'c', 'c.id = o.customerId')
      .where('o.id = :orderId', { orderId })
      .getRawOne<{ number: string; email: string }>();

    if (!row) {
      throw new Error(`Order ${orderId} not found`);
    }

    return { email: row.email, order: { id: orderId, number: parseBigint(row.number) } };
  }
}
