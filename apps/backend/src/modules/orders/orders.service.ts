import { Injectable } from '@nestjs/common';
import { OrderStatus, PaymentStatus, transitionSources } from '@orders/shared';
import { DataSource, In, type EntityManager } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { OrderItem } from '#common/entities/order-item.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { sortByProductId } from '#common/helpers/sort-by-product-id.js';
import { getCurrentVatRate } from '#common/helpers/vat-rate.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';
import { trimEnd } from '#db/transformers/trim-end.transformer.js';
import { CouponsService } from '#modules/coupons/coupons.service.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { PaymentProviderRegistry } from '#modules/payments/providers/payment-provider-registry.js';
import { StockService } from '#modules/stock/stock.service.js';

import {
  calculateOrderExpiresAt,
  calculateOrderTotalMinor,
  toOrderDetails,
  toOrderPricingView,
} from './helpers/order-details.js';
import { toOrderItems } from './helpers/order-items.js';
import {
  buildOrderCanceledMessage,
  buildOrderCreatedMessage,
  buildOrderStatementMessage,
  getOrderMessageKeys,
} from './helpers/order-messages.js';
import { toAvailablePaymentProviders } from './helpers/order-payment-providers.js';
import { getOrderWithItemsQuery, selectWithinPaymentWindow } from './helpers/order-queries.js';
import { OrderPaymentsService } from './order-payments.service.js';
import { ORDER_STATUSES } from './orders.constants.js';
import type {
  ChangeOrderCouponBody,
  CreateOrderBody,
  FailedOrderMessage,
  OrderDetails,
  OrderPreview,
  OrderStatusCount,
  OrderSummary,
  PreviewOrderBody,
  UnpaidOrderCount,
} from './orders.dto.js';
import {
  OrderCancelWindowClosedError,
  OrderEditBlockedByPaymentError,
  OrderEditWindowClosedError,
  OrderNotCancelableError,
  OrderNotEditableError,
  OrderNotFoundError,
} from './orders.errors.js';
import type { CanceledOrderRow, OrderPaymentIdRow, OrderStatusCountRow, PaymentWindowRow } from './orders.types.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviders: PaymentProviderRegistry,
  ) {}

  async createOrder(customer: Customer, body: CreateOrderBody): Promise<OrderDetails> {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const vatRatePercentage = await getCurrentVatRate(manager, customer.deliveryCountry);
      const productSnapshots = await StockService.reserveStock(manager, customer.orderCurrency, body.items);
      const coupon = body.couponCode ? await CouponsService.redeemCoupon(manager, customer.id, body.couponCode) : null;
      const order = await manager.save(
        manager.create(Order, {
          customerId: customer.id,
          status: OrderStatus.New,
          deliveryCountry: customer.deliveryCountry,
          currency: customer.orderCurrency,
          couponCode: coupon?.code ?? null,
          couponCategory: coupon?.category ?? null,
          couponDiscountPercentage: coupon?.discountPercentage ?? null,
          vatRatePercentage,
        }),
      );
      const orderItems = toOrderItems(order.id, body.items, productSnapshots);

      await manager.insert(OrderItem, orderItems);

      const createdOrder = await getOrderWithItemsQuery(manager, order.id).getOneOrFail();

      await MessagesService.requestMessage(
        manager,
        buildOrderCreatedMessage(customer.email, toOrderDetails(createdOrder, [], [])),
      );

      return order.id;
    });

    return this.getOrderDetails(customer, orderId);
  }

  async changeOrderCoupon(customer: Customer, orderId: string, body: ChangeOrderCouponBody): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await OrdersService.lockOrderForEdit(manager, customer.id, orderId);

      if (order.couponCode === body.couponCode) {
        return;
      }

      const coupon = body.couponCode ? await CouponsService.redeemCoupon(manager, customer.id, body.couponCode) : null;

      if (order.couponCode !== null) {
        await CouponsService.releaseCoupon(manager, customer.id, order.couponCode);
      }

      await manager.update(
        Order,
        { id: orderId },
        {
          couponCode: coupon?.code ?? null,
          couponCategory: coupon?.category ?? null,
          couponDiscountPercentage: coupon?.discountPercentage ?? null,
          updatedAt: getDatabaseNow,
        },
      );
    });

    return this.getOrderDetails(customer, orderId);
  }

  async cancelOrder(customer: Customer, orderId: string): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const updateResult = await manager
        .createQueryBuilder()
        .update(Order)
        .set({ status: OrderStatus.Canceled, updatedAt: getDatabaseNow })
        .where({ id: orderId, customerId: customer.id, status: In(transitionSources(OrderStatus.Canceled)) })
        .andWhere('created_at > now() - make_interval(mins => :paymentWindow)', {
          paymentWindow: ORDER_PAYMENT_WINDOW_MINUTES,
        })
        .returning(['couponCode', 'number'])
        .updateEntity(false)
        .execute();
      const [canceledOrder] = updateResult.raw as CanceledOrderRow[];

      if (!canceledOrder) {
        const order = await manager.findOneBy(Order, { id: orderId, customerId: customer.id });

        if (!order) {
          throw new OrderNotFoundError(orderId);
        }

        throw order.status === OrderStatus.New
          ? new OrderCancelWindowClosedError(orderId)
          : new OrderNotCancelableError(orderId, order.status);
      }

      await StockService.releaseReservedStock(manager, await manager.findBy(OrderItem, { orderId }));

      if (canceledOrder.coupon_code !== null) {
        await CouponsService.releaseCoupon(manager, customer.id, trimEnd(canceledOrder.coupon_code));
      }

      await OrderPaymentsService.schedulePendingPaymentCheck(manager, [orderId]);
      await MessagesService.requestMessage(
        manager,
        buildOrderCanceledMessage(customer.email, { id: orderId, number: parseBigint(canceledOrder.number) }),
      );
    });

    return this.getOrderDetails(customer, orderId);
  }

  async previewOrder(customer: Customer, body: PreviewOrderBody): Promise<OrderPreview> {
    const manager = this.dataSource.manager;
    const vatRatePercentage = await getCurrentVatRate(manager, customer.deliveryCountry);
    const coupon = body.couponCode ? await CouponsService.getUnusedCoupon(manager, customer.id, body.couponCode) : null;
    const lines = sortByProductId(body.items);
    const { productSnapshots, availableQuantities, unavailableLines } = await StockService.checkStockReservation(
      manager,
      customer.orderCurrency,
      lines,
    );
    const items = lines.flatMap((line) => {
      const productSnapshot = productSnapshots.get(line.productId);

      return productSnapshot ? [{ ...productSnapshot, quantity: line.quantity }] : [];
    });
    const pricing = toOrderPricingView(items, coupon, vatRatePercentage);

    return {
      currency: customer.orderCurrency,
      deliveryCountry: customer.deliveryCountry,
      vatRatePercentage,
      coupon,
      items: pricing.items.map((item) => ({
        ...item,
        availableQuantity: availableQuantities.get(item.productId) ?? null,
      })),
      totals: pricing.totals,
      unavailableItems: unavailableLines,
    };
  }

  async getUnpaidOrderCount(customer: Customer): Promise<UnpaidOrderCount> {
    const count = await this.dataSource
      .getRepository(Order)
      .countBy({ customerId: customer.id, status: OrderStatus.New });

    return { count };
  }

  async getOrderStatusCounts(customer: Customer): Promise<OrderStatusCount[]> {
    const rows = await this.dataSource
      .getRepository(Order)
      .createQueryBuilder('o')
      .select('o.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .where('o.customerId = :customerId', { customerId: customer.id })
      .groupBy('o.status')
      .getRawMany<OrderStatusCountRow>();
    const countByStatus = new Map(rows.map((row) => [row.status, row.count]));

    return ORDER_STATUSES.map((status) => ({ status, count: countByStatus.get(status) ?? 0 }));
  }

  async getCustomerOrderList(customer: Customer): Promise<OrderSummary[]> {
    const orders = await this.dataSource
      .getRepository(Order)
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.items', 'i')
      .where('o.customerId = :customerId', { customerId: customer.id })
      .orderBy(`CASE WHEN o.status = ${OrderStatus.New} THEN 0 ELSE 1 END`, 'ASC')
      .addOrderBy('o.createdAt', 'DESC')
      .getMany();

    return orders.map((order) => ({
      id: order.id,
      number: order.number,
      status: order.status,
      currency: order.currency,
      totalMinor: calculateOrderTotalMinor(order),
      expiresAt: calculateOrderExpiresAt(order),
      createdAt: order.createdAt,
    }));
  }

  async getOrderDetails(customer: Customer, orderId: string): Promise<OrderDetails> {
    const manager = this.dataSource.manager;
    const { entities, raw } = await selectWithinPaymentWindow(
      getOrderWithItemsQuery(manager, orderId).andWhere('o.customerId = :customerId', { customerId: customer.id }),
    ).getRawAndEntities<PaymentWindowRow>();
    const [order] = entities;

    if (!order) {
      throw new OrderNotFoundError(orderId);
    }

    const payments = await OrderPaymentsService.findPaymentViews(manager, { orderId });
    const providerNames = order.status === OrderStatus.New ? this.paymentProviders.getProviderNames() : [];
    const paymentProviders = toAvailablePaymentProviders(
      {
        status: order.status,
        withinPaymentWindow: raw[0].withinPaymentWindow,
        totalMinor: calculateOrderTotalMinor(order),
        payments,
      },
      providerNames,
    );

    return toOrderDetails(order, payments, paymentProviders);
  }

  async requestOrderStatement(customer: Customer, orderId: string): Promise<void> {
    const order = await this.getOrderDetails(customer, orderId);

    await MessagesService.requestMessage(this.dataSource.manager, buildOrderStatementMessage(customer.email, order));
  }

  async getFailedOrderMessages(customer: Customer, orderId: string): Promise<FailedOrderMessage[]> {
    const manager = this.dataSource.manager;
    const messageKeys = await OrdersService.findOrderMessageKeys(manager, customer.id, orderId);

    return MessagesService.findFailedMessages(manager, messageKeys);
  }

  async resendFailedOrderMessages(customer: Customer, orderId: string): Promise<void> {
    const manager = this.dataSource.manager;
    const messageKeys = await OrdersService.findOrderMessageKeys(manager, customer.id, orderId);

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

  private static async lockOrderForEdit(manager: EntityManager, customerId: string, orderId: string): Promise<Order> {
    const { entities, raw } = await selectWithinPaymentWindow(
      manager
        .createQueryBuilder(Order, 'o')
        .where('o.id = :orderId AND o.customerId = :customerId', { orderId, customerId })
        .setLock('pessimistic_write'),
    ).getRawAndEntities<PaymentWindowRow>();
    const [order] = entities;

    if (!order) {
      throw new OrderNotFoundError(orderId);
    }

    if (order.status !== OrderStatus.New) {
      throw new OrderNotEditableError(orderId, order.status);
    }

    if (!raw[0].withinPaymentWindow) {
      throw new OrderEditWindowClosedError(orderId);
    }

    if (await manager.existsBy(Payment, { orderId, status: PaymentStatus.Pending })) {
      throw new OrderEditBlockedByPaymentError(orderId);
    }

    return order;
  }
}
