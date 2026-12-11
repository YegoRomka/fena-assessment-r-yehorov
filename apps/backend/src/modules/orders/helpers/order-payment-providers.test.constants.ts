import { COUNTRY_CURRENCY, OrderStatus, PaymentStatus } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';
import type { PaymentView } from '#modules/orders/orders.dto.js';

export const ORDER_TOTAL_MINOR = 2_400;

export const NOT_NEW_STATUSES = [
  OrderStatus.Paid,
  OrderStatus.Canceled,
  OrderStatus.Expired,
  OrderStatus.Refunded,
] as const;

export const CLOSED_PAYMENT_STATUSES = [PaymentStatus.Failed, PaymentStatus.Canceled] as const;

export const PAYMENT_CREATED_AT = new Date('2026-12-11T10:00:00.000Z');

export const BASE_PAYMENT_VIEW: Omit<PaymentView, 'provider' | 'status'> = {
  id: '019b0000-0000-7000-8000-000000000001',
  amountMinor: ORDER_TOTAL_MINOR,
  currency: COUNTRY_CURRENCY.GB,
  failureReason: null,
  refunds: [],
  createdAt: PAYMENT_CREATED_AT,
  updatedAt: PAYMENT_CREATED_AT,
};

export const [PAYMENT_PROVIDER] = MOCK_PAYMENT_PROVIDERS.slice(-1);

export const PROVIDER_NAMES = [...MOCK_PAYMENT_PROVIDERS];
