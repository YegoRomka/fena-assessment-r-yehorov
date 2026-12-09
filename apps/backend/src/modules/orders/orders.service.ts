import { Injectable } from '@nestjs/common';
import { canTransition, ErrorCode, OrderStatus } from '@orders/shared';
import { DataSource, type EntityManager } from 'typeorm';

import type { Customer } from '#common/entities/customer.entity.js';
import { OrderItem } from '#common/entities/order-item.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { VatRate } from '#common/entities/vat-rate.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import { CouponsService } from '#modules/coupons/coupons.service.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { StockService, type ProductSnapshot, type StockLine } from '#modules/stock/stock.service.js';

import { orderCanceledMessage, orderCreatedMessage } from './order-messages.js';
import { priceOrder } from './order-pricing.js';
import type { CreateOrderBody, OrderDetails, OrderItemsBody, OrderSummary, SetCouponBody } from './orders.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly stock: StockService,
    private readonly coupons: CouponsService,
    private readonly messages: MessagesService,
  ) {}

  async create(customer: Customer, body: CreateOrderBody): Promise<OrderDetails> {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const vatRatePercentage = await this.currentVatRate(manager, customer.deliveryCountry);
      const snapshots = await this.stock.replaceReservation(manager, customer.orderCurrency, [], body.items);
      const coupon = body.couponCode ? await this.coupons.redeem(manager, customer.id, body.couponCode) : null;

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
      const lines = this.toItems(order.id, body.items, snapshots);

      await manager.insert(OrderItem, lines);

      const { totalMinor } = priceOrder(lines, coupon, vatRatePercentage);

      await this.messages.request(
        manager,
        orderCreatedMessage(customer.email, order.id, totalMinor, customer.orderCurrency),
      );

      return order.id;
    });

    return this.get(customer, orderId);
  }

  async replaceItems(customer: Customer, orderId: string, body: OrderItemsBody): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockEditable(manager, customer.id, orderId);
      const current = await manager.findBy(OrderItem, { orderId });
      const snapshots = await this.stock.replaceReservation(manager, order.currency, current, body.items);

      await manager.delete(OrderItem, { orderId });
      await manager.insert(OrderItem, this.toItems(orderId, body.items, snapshots));
      await manager.update(Order, { id: orderId }, { updatedAt: () => 'now()' });
    });

    return this.get(customer, orderId);
  }

  async setCoupon(customer: Customer, orderId: string, body: SetCouponBody): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockEditable(manager, customer.id, orderId);

      if (order.couponCode?.trimEnd() === body.code) {
        return;
      }

      const coupon = await this.coupons.redeem(manager, customer.id, body.code);

      if (order.couponCode !== null) {
        await this.coupons.release(manager, customer.id, order.couponCode);
      }

      await manager.update(
        Order,
        { id: orderId },
        {
          couponCode: coupon.code,
          couponCategory: coupon.category,
          couponDiscountPercentage: coupon.discountPercentage,
          updatedAt: () => 'now()',
        },
      );
    });

    return this.get(customer, orderId);
  }

  async removeCoupon(customer: Customer, orderId: string): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockEditable(manager, customer.id, orderId);

      if (order.couponCode === null) {
        return;
      }

      await this.coupons.release(manager, customer.id, order.couponCode);
      await manager.update(
        Order,
        { id: orderId },
        { couponCode: null, couponCategory: null, couponDiscountPercentage: null, updatedAt: () => 'now()' },
      );
    });

    return this.get(customer, orderId);
  }

  async cancel(customer: Customer, orderId: string): Promise<OrderDetails> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOwned(manager, customer.id, orderId);

      if (!canTransition(order.status, OrderStatus.Canceled)) {
        throw new DomainError(ErrorCode.InvalidStatusTransition, `Order ${orderId} cannot be canceled`, {
          status: order.status,
        });
      }

      const result = await manager.update(
        Order,
        { id: orderId, status: order.status },
        { status: OrderStatus.Canceled, updatedAt: () => 'now()' },
      );

      if (result.affected !== 1) {
        throw new DomainError(ErrorCode.InvalidStatusTransition, `Order ${orderId} cannot be canceled`);
      }

      await this.stock.release(manager, await manager.findBy(OrderItem, { orderId }));

      if (order.couponCode !== null) {
        await this.coupons.release(manager, customer.id, order.couponCode);
      }

      await this.messages.request(manager, orderCanceledMessage(customer.email, orderId));
    });

    return this.get(customer, orderId);
  }

  async list(customer: Customer): Promise<OrderSummary[]> {
    const orders = await this.dataSource
      .getRepository(Order)
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.items', 'i')
      .where('o.customerId = :customerId', { customerId: customer.id })
      .orderBy(`CASE WHEN o.status = ${OrderStatus.New} THEN 0 ELSE 1 END`, 'ASC')
      .addOrderBy('o.createdAt', 'DESC')
      .getMany();

    return orders.map((order) => {
      const { totals } = this.toDetails(order);

      return {
        id: order.id,
        status: order.status,
        currency: order.currency,
        totalMinor: totals.totalMinor,
        createdAt: order.createdAt,
      };
    });
  }

  async get(customer: Customer, orderId: string): Promise<OrderDetails> {
    const order = await this.dataSource.getRepository(Order).findOne({
      where: { id: orderId, customerId: customer.id },
      relations: { items: true },
      order: { items: { productId: 'ASC' } },
    });

    if (!order) {
      throw this.notFound(orderId);
    }

    return this.toDetails(order);
  }

  private async lockOwned(manager: EntityManager, customerId: string, orderId: string): Promise<Order> {
    const order = await manager.findOne(Order, {
      where: { id: orderId, customerId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!order) {
      throw this.notFound(orderId);
    }

    return order;
  }

  private async lockEditable(manager: EntityManager, customerId: string, orderId: string): Promise<Order> {
    const order = await this.lockOwned(manager, customerId, orderId);

    if (order.status !== OrderStatus.New) {
      throw new DomainError(ErrorCode.OrderNotEditable, `Order ${orderId} can no longer be changed`, {
        status: order.status,
      });
    }

    return order;
  }

  private async currentVatRate(manager: EntityManager, country: DeliveryCountry): Promise<number> {
    const rate = await manager
      .getRepository(VatRate)
      .createQueryBuilder('v')
      .where('v.country = :country', { country })
      .andWhere('v.validFrom <= now()')
      .orderBy('v.validFrom', 'DESC')
      .getOne();

    if (!rate) {
      throw new Error(`No VAT rate in effect for ${country}`);
    }

    return rate.ratePercentage;
  }

  private toItems(orderId: string, lines: StockLine[], snapshots: ProductSnapshot[]): OrderItem[] {
    return lines.map((line, index) => {
      const snapshot = snapshots[index];

      return Object.assign(new OrderItem(), {
        orderId,
        productId: line.productId,
        name: snapshot.name,
        category: snapshot.category,
        quantity: line.quantity,
        priceMinor: snapshot.priceMinor,
      });
    });
  }

  private toDetails(order: Order): OrderDetails {
    const coupon =
      order.couponCode !== null && order.couponDiscountPercentage !== null
        ? {
            code: order.couponCode.trimEnd(),
            discountPercentage: order.couponDiscountPercentage,
            category: order.couponCategory,
          }
        : null;
    const amounts = priceOrder(order.items, coupon, order.vatRatePercentage);

    return {
      id: order.id,
      status: order.status,
      currency: order.currency,
      deliveryCountry: order.deliveryCountry,
      vatRatePercentage: order.vatRatePercentage,
      coupon,
      items: order.items.map((item, index) => ({
        productId: item.productId,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unitPriceMinor: item.priceMinor,
        subtotalMinor: amounts.lines[index].subtotalMinor,
        discountMinor: amounts.lines[index].discountMinor,
      })),
      totals: {
        subtotalMinor: amounts.subtotalMinor,
        discountMinor: amounts.discountMinor,
        afterDiscountMinor: amounts.afterDiscountMinor,
        vatMinor: amounts.vatMinor,
        totalMinor: amounts.totalMinor,
      },
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  private notFound(orderId: string): DomainError {
    return new DomainError(ErrorCode.OrderNotFound, `Order ${orderId} not found`);
  }
}
