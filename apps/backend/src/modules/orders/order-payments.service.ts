import { OrderStatus, PaymentStatus, transitionSources } from '@orders/shared';
import { In, type EntityManager } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Customer } from '#common/entities/customer.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { MessagesService } from '#modules/messages/messages.service.js';

import { calculateOrderTotalMinor, toOrderDetails, toPaymentView } from './helpers/order-details.js';
import { getOrderNotFoundError } from './helpers/order-errors.js';
import {
  buildOrderPaidMessage,
  buildOrderRefundedMessage,
  buildPaymentRefundedMessage,
} from './helpers/order-messages.js';
import { getOrderWithItemsQuery } from './helpers/order-queries.js';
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

export type RefundedPayment = Pick<Payment, 'id' | 'amountMinor' | 'currency'>;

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
    const { entities, raw } = await getOrderWithItemsQuery(manager, orderId)
      .leftJoinAndMapOne('o.pendingPayment', Payment, 'p', 'p.orderId = o.id AND p.status = :pendingStatus', {
        pendingStatus: PaymentStatus.Pending,
      })
      .addSelect('o.created_at > now() - make_interval(mins => :paymentWindow)', 'withinPaymentWindow')
      .setParameter('paymentWindow', ORDER_PAYMENT_WINDOW_MINUTES)
      .getRawAndEntities<{ withinPaymentWindow: boolean }>();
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
      buildOrderPaidMessage(raw[0].customerEmail, toOrderDetails(entities[0], [])),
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
    refundedPayment: RefundedPayment,
  ): Promise<boolean> {
    const updateResult = await manager.update(
      Order,
      { id: orderId, status: In(transitionSources(OrderStatus.Refunded)) },
      { status: OrderStatus.Refunded, updatedAt: getDatabaseNow },
    );

    if (updateResult.affected !== 1) {
      return false;
    }

    await MessagesService.requestMessage(
      manager,
      buildOrderRefundedMessage(
        await OrderPaymentsService.getOrderCustomerEmail(manager, orderId),
        orderId,
        refundedPayment.amountMinor,
        refundedPayment.currency,
      ),
    );

    return true;
  }

  static async requestPaymentRefundedMessage(
    manager: EntityManager,
    orderId: string,
    refundedPayment: RefundedPayment,
  ): Promise<void> {
    await MessagesService.requestMessage(
      manager,
      buildPaymentRefundedMessage(
        await OrderPaymentsService.getOrderCustomerEmail(manager, orderId),
        orderId,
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

  private static async getOrderCustomerEmail(manager: EntityManager, orderId: string): Promise<string> {
    const customer = await manager
      .createQueryBuilder(Customer, 'c')
      .select('c.email')
      .innerJoin(Order, 'o', 'o.customerId = c.id')
      .where('o.id = :orderId', { orderId })
      .getOneOrFail();

    return customer.email;
  }
}
