import { Injectable } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus, transitionSources } from '@orders/shared';
import { DataSource, In, type EntityManager } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { OrderItem } from '#common/entities/order-item.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { getDatabaseNow } from '#common/helpers/database-now.js';
import { getCurrentVatRate } from '#common/helpers/vat-rate.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';
import { trimEnd } from '#db/transformers/trim-end.transformer.js';
import { CouponsService } from '#modules/coupons/coupons.service.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { PaymentProviderHealth } from '#modules/payments/providers/payment-provider-health.js';
import { StockService } from '#modules/stock/stock.service.js';

import {
  calculateOrderExpiresAt,
  calculateOrderTotalMinor,
  toOrderDetails,
  toOrderPricingView,
} from './helpers/order-details.js';
import { getOrderNotFoundError } from './helpers/order-errors.js';
import { toOrderItems } from './helpers/order-items.js';
import {
  buildOrderCanceledMessage,
  buildOrderCreatedMessage,
  buildOrderStatementMessage,
} from './helpers/order-messages.js';
import { toAvailablePaymentProviders } from './helpers/order-payment-providers.js';
import { getOrderWithItemsQuery, selectWithinPaymentWindow, type PaymentWindowRow } from './helpers/order-queries.js';
import { OrderPaymentsService } from './order-payments.service.js';
import type {
  ApplyOrderCouponBody,
  CreateOrderBody,
  OrderDetails,
  OrderPreview,
  OrderSummary,
  PreviewOrderBody,
  ReplaceOrderItemsBody,
  UnpaidOrderCount,
} from './orders.dto.js';

interface CanceledOrderRow {
  coupon_code: string | null;
  number: string;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentProviderHealth: PaymentProviderHealth,
  ) {}

  async createOrder(customer: Customer, body: CreateOrderBody): Promise<OrderDetails> {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const vatRatePercentage = await getCurrentVatRate(manager, customer.deliveryCountry);
      const productSnapshots = await StockService.replaceStockReservation(
        manager,
        customer.orderCurrency,
        [],
        body.items,
      );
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

  async replaceOrderItems(customer: Customer, orderId: string, body: ReplaceOrderItemsBody): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await OrdersService.lockOrderForEdit(manager, customer.id, orderId);
      const currentItems = await manager.findBy(OrderItem, { orderId });
      const productSnapshots = await StockService.replaceStockReservation(
        manager,
        order.currency,
        currentItems,
        body.items,
      );

      await manager.delete(OrderItem, { orderId });
      await manager.insert(OrderItem, toOrderItems(orderId, body.items, productSnapshots));
      await manager.update(Order, { id: orderId }, { updatedAt: getDatabaseNow });
    });

    return this.getOrderDetails(customer, orderId);
  }

  async applyOrderCoupon(customer: Customer, orderId: string, body: ApplyOrderCouponBody): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await OrdersService.lockOrderForEdit(manager, customer.id, orderId);

      if (order.couponCode === body.couponCode) {
        return;
      }

      const coupon = await CouponsService.redeemCoupon(manager, customer.id, body.couponCode);

      if (order.couponCode !== null) {
        await CouponsService.releaseCoupon(manager, customer.id, order.couponCode);
      }

      await manager.update(
        Order,
        { id: orderId },
        {
          couponCode: coupon.code,
          couponCategory: coupon.category,
          couponDiscountPercentage: coupon.discountPercentage,
          updatedAt: getDatabaseNow,
        },
      );
    });

    return this.getOrderDetails(customer, orderId);
  }

  async removeOrderCoupon(customer: Customer, orderId: string): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await OrdersService.lockOrderForEdit(manager, customer.id, orderId);

      if (order.couponCode === null) {
        return;
      }

      await CouponsService.releaseCoupon(manager, customer.id, order.couponCode);
      await manager.update(
        Order,
        { id: orderId },
        { couponCode: null, couponCategory: null, couponDiscountPercentage: null, updatedAt: getDatabaseNow },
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
        .returning(['couponCode', 'number'])
        .updateEntity(false)
        .execute();
      const [canceledOrder] = updateResult.raw as CanceledOrderRow[];

      if (!canceledOrder) {
        throw await OrdersService.getOrderNotCancelableError(manager, customer.id, orderId);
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
    const lines = [...body.items].sort((a, b) => (a.productId < b.productId ? -1 : 1));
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
      throw getOrderNotFoundError(orderId);
    }

    const payments = await OrderPaymentsService.findPaymentViews(manager, { orderId });
    const providerNames =
      order.status === OrderStatus.New ? await this.paymentProviderHealth.getAvailableProviderNames() : [];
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

  private static async lockCustomerOrder(manager: EntityManager, customerId: string, orderId: string): Promise<Order> {
    const order = await manager.findOne(Order, {
      where: { id: orderId, customerId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!order) {
      throw getOrderNotFoundError(orderId);
    }

    return order;
  }

  private static async lockOrderForEdit(manager: EntityManager, customerId: string, orderId: string): Promise<Order> {
    const order = await OrdersService.lockCustomerOrder(manager, customerId, orderId);

    if (order.status !== OrderStatus.New) {
      throw new DomainError(ErrorCode.OrderNotEditable, `Order ${orderId} can no longer be changed`, {
        status: order.status,
      });
    }

    if (await manager.existsBy(Payment, { orderId, status: PaymentStatus.Pending })) {
      throw new DomainError(ErrorCode.OrderNotEditable, `Order ${orderId} has a payment in progress`, {
        reason: 'payment_in_progress',
      });
    }

    return order;
  }

  private static async getOrderNotCancelableError(
    manager: EntityManager,
    customerId: string,
    orderId: string,
  ): Promise<DomainError> {
    const order = await manager.findOneBy(Order, { id: orderId, customerId });

    if (!order) {
      return getOrderNotFoundError(orderId);
    }

    return new DomainError(ErrorCode.InvalidStatusTransition, `Order ${orderId} cannot be canceled`, {
      status: order.status,
    });
  }
}
