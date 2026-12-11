import { OrderStatus } from '@orders/shared';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import type { OrderItem } from '#common/entities/order-item.entity.js';
import type { Order } from '#common/entities/order.entity.js';
import type { Payment } from '#common/entities/payment.entity.js';
import type { Refund } from '#common/entities/refund.entity.js';

import type {
  OrderCouponView,
  OrderDetails,
  OrderItemView,
  OrderTotals,
  PaymentView,
  RefundView,
} from '../orders.dto.js';
import { calculateOrderAmounts } from './order-pricing.js';

export type OrderPricingItem = Pick<OrderItem, 'productId' | 'name' | 'category' | 'quantity' | 'priceMinor'>;

export interface OrderPricingView {
  items: OrderItemView[];
  totals: OrderTotals;
}

export function toRefundView(refund: Refund): RefundView {
  return {
    id: refund.id,
    status: refund.status,
    reason: refund.reason,
    failureReason: refund.failureReason,
    createdAt: refund.createdAt,
    updatedAt: refund.updatedAt,
  };
}

export function toPaymentView(payment: Payment, refunds: Refund[]): PaymentView {
  return {
    id: payment.id,
    provider: payment.provider,
    status: payment.status,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    failureReason: payment.failureReason,
    refunds: refunds.filter((refund) => refund.paymentId === payment.id).map(toRefundView),
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

export function toOrderCoupon(order: Order): OrderCouponView | null {
  if (order.couponCode === null || order.couponDiscountPercentage === null) {
    return null;
  }

  return {
    code: order.couponCode,
    discountPercentage: order.couponDiscountPercentage,
    category: order.couponCategory,
  };
}

export function calculateOrderExpiresAt(order: Pick<Order, 'status' | 'createdAt'>): Date | null {
  if (order.status !== OrderStatus.New) {
    return null;
  }

  return new Date(order.createdAt.getTime() + ORDER_PAYMENT_WINDOW_MINUTES * 60_000);
}

export function toOrderPricingView(
  items: OrderPricingItem[],
  coupon: OrderCouponView | null,
  vatRatePercentage: number,
): OrderPricingView {
  const orderAmounts = calculateOrderAmounts(items, coupon, vatRatePercentage);

  return {
    items: items.map((item, index) => ({
      productId: item.productId,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      unitPriceMinor: item.priceMinor,
      ...orderAmounts.lines[index],
    })),
    totals: {
      subtotalMinor: orderAmounts.subtotalMinor,
      discountMinor: orderAmounts.discountMinor,
      afterDiscountMinor: orderAmounts.afterDiscountMinor,
      vatMinor: orderAmounts.vatMinor,
      totalMinor: orderAmounts.totalMinor,
    },
  };
}

export function toOrderDetails(order: Order, payments: PaymentView[], paymentProviders: string[]): OrderDetails {
  const coupon = toOrderCoupon(order);

  return {
    id: order.id,
    number: order.number,
    status: order.status,
    currency: order.currency,
    deliveryCountry: order.deliveryCountry,
    vatRatePercentage: order.vatRatePercentage,
    coupon,
    ...toOrderPricingView(order.items, coupon, order.vatRatePercentage),
    payments,
    paymentProviders,
    expiresAt: calculateOrderExpiresAt(order),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export function calculateOrderTotalMinor(order: Order): number {
  return calculateOrderAmounts(order.items, toOrderCoupon(order), order.vatRatePercentage).totalMinor;
}
