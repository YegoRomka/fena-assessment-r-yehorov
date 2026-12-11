import { COUNTRY_CURRENCY, OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';

import type { OrderDetails, PaymentView, RefundView } from '#common/api/api-types.ts';

export const NOW = Date.parse('2026-12-11T10:00:00.000Z');

export const CREATED_AT = '2026-12-11T09:55:00.000Z';

export const ORDER_TOTAL_MINOR = 2_400;

export const BASE_REFUND: RefundView = {
  id: '019b0000-0000-7000-8000-000000000003',
  status: RefundStatus.Pending,
  reason: 'customer_request',
  failureReason: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

export const BASE_PAYMENT: PaymentView = {
  id: '019b0000-0000-7000-8000-000000000002',
  provider: 'mock_a',
  status: PaymentStatus.Pending,
  amountMinor: ORDER_TOTAL_MINOR,
  currency: COUNTRY_CURRENCY.GB,
  failureReason: null,
  refunds: [],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

export const BASE_ORDER: OrderDetails = {
  id: '019b0000-0000-7000-8000-000000000001',
  number: 100_000_245,
  status: OrderStatus.New,
  currency: COUNTRY_CURRENCY.GB,
  deliveryCountry: 'GB',
  vatRatePercentage: 20,
  coupon: null,
  items: [],
  totals: {
    subtotalMinor: 2_000,
    discountMinor: 0,
    afterDiscountMinor: 2_000,
    vatMinor: 400,
    totalMinor: ORDER_TOTAL_MINOR,
  },
  payments: [],
  paymentProviders: [],
  expiresAt: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

export const NOT_NEW_STATUSES = [
  OrderStatus.Paid,
  OrderStatus.Canceled,
  OrderStatus.Expired,
  OrderStatus.Refunded,
] as const;
