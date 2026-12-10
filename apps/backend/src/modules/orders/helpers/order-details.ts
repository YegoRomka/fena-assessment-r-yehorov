import type { Order } from '#common/entities/order.entity.js';

import type { OrderCouponView, OrderDetails } from '../orders.dto.js';
import { calculateOrderAmounts } from './order-pricing.js';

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

export function toOrderDetails(order: Order): OrderDetails {
  const coupon = toOrderCoupon(order);
  const orderAmounts = calculateOrderAmounts(order.items, coupon, order.vatRatePercentage);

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
      subtotalMinor: orderAmounts.lines[index].subtotalMinor,
      discountMinor: orderAmounts.lines[index].discountMinor,
    })),
    totals: {
      subtotalMinor: orderAmounts.subtotalMinor,
      discountMinor: orderAmounts.discountMinor,
      afterDiscountMinor: orderAmounts.afterDiscountMinor,
      vatMinor: orderAmounts.vatMinor,
      totalMinor: orderAmounts.totalMinor,
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export function calculateOrderTotalMinor(order: Order): number {
  return calculateOrderAmounts(order.items, toOrderCoupon(order), order.vatRatePercentage).totalMinor;
}
