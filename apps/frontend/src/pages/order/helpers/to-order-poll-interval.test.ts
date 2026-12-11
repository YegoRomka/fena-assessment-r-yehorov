import { OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';
import { describe, expect, it } from 'vitest';

import { NEW_ORDER_POLL_MS, PENDING_POLL_MS } from '../order.constants.ts';
import { BASE_ORDER, BASE_PAYMENT, BASE_REFUND, NOT_NEW_STATUSES, NOW } from '../order.test.constants.ts';
import {
  FAR_EXPIRES_AT,
  NEAR_EXPIRES_AT,
  NEAR_EXPIRY_MS,
  PAST_EXPIRES_AT,
  VERY_NEAR_EXPIRES_AT,
} from './to-order-poll-interval.test.constants.ts';
import { toOrderPollInterval } from './to-order-poll-interval.ts';

describe('toOrderPollInterval', () => {
  it('does not poll without an order', () => {
    expect(toOrderPollInterval(undefined, NOW)).toBe(false);
  });

  it('polls fast while a payment is in progress', () => {
    const order = { ...BASE_ORDER, expiresAt: FAR_EXPIRES_AT, payments: [BASE_PAYMENT] };

    expect(toOrderPollInterval(order, NOW)).toBe(PENDING_POLL_MS);
  });

  it('polls fast while a refund is in progress', () => {
    const payment = { ...BASE_PAYMENT, status: PaymentStatus.Succeeded, refunds: [BASE_REFUND] };
    const order = { ...BASE_ORDER, status: OrderStatus.Paid, payments: [payment] };

    expect(toOrderPollInterval(order, NOW)).toBe(PENDING_POLL_MS);
  });

  it('polls a New order at the usual interval when it expires later', () => {
    expect(toOrderPollInterval({ ...BASE_ORDER, expiresAt: FAR_EXPIRES_AT }, NOW)).toBe(NEW_ORDER_POLL_MS);
  });

  it('polls a New order no later than it expires', () => {
    expect(toOrderPollInterval({ ...BASE_ORDER, expiresAt: NEAR_EXPIRES_AT }, NOW)).toBe(NEAR_EXPIRY_MS);
  });

  it('never polls a New order faster than a payment in progress', () => {
    expect(toOrderPollInterval({ ...BASE_ORDER, expiresAt: VERY_NEAR_EXPIRES_AT }, NOW)).toBe(PENDING_POLL_MS);
    expect(toOrderPollInterval({ ...BASE_ORDER, expiresAt: PAST_EXPIRES_AT }, NOW)).toBe(PENDING_POLL_MS);
  });

  it('polls a New order without expiresAt at the usual interval', () => {
    expect(toOrderPollInterval(BASE_ORDER, NOW)).toBe(NEW_ORDER_POLL_MS);
  });

  for (const status of NOT_NEW_STATUSES) {
    it(`does not poll a ${OrderStatus[status]} order without a payment or refund in progress`, () => {
      const refund = { ...BASE_REFUND, status: RefundStatus.Succeeded };
      const payment = { ...BASE_PAYMENT, status: PaymentStatus.Succeeded, refunds: [refund] };

      expect(toOrderPollInterval({ ...BASE_ORDER, status, payments: [payment] }, NOW)).toBe(false);
    });
  }
});
