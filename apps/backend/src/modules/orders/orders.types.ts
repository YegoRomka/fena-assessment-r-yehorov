import type { OrderStatus } from '@orders/shared';

import type { OrderItem } from '#common/entities/order-item.entity.js';

import type { OrderItemView, OrderTotals, PaymentView } from './orders.dto.js';

export interface CanceledOrderRow {
  coupon_code: string | null;
  number: string;
}

export type OrderPricingItem = Pick<OrderItem, 'productId' | 'name' | 'category' | 'quantity' | 'priceMinor'>;

export interface OrderPricingView {
  items: OrderItemView[];
  totals: OrderTotals;
}

export interface OrderReference {
  id: string;
  number: number;
}

export interface MailColumn {
  label: string;
  numeric?: boolean;
}

export interface PaymentProviderChoice {
  status: OrderStatus;
  withinPaymentWindow: boolean;
  totalMinor: number;
  payments: PaymentView[];
}

export interface PricingLine {
  category: string;
  quantity: number;
  priceMinor: number;
}

export interface PricingCoupon {
  category: string | null;
  discountPercentage: number;
}

export interface OrderLineAmounts {
  unitPriceWithVatMinor: number;
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

export interface OrderAmounts {
  lines: OrderLineAmounts[];
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

export interface PaymentWindowRow {
  withinPaymentWindow: boolean;
}

export interface OrderStatusCountRow {
  status: OrderStatus;
  count: number;
}

export interface OrderPaymentIdRow {
  paymentId: string | null;
}
