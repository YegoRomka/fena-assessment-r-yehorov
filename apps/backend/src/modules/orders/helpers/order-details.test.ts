import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OrderStatus } from '@orders/shared';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';

import { calculateOrderExpiresAt } from './order-details.js';
import { FINAL_AND_PAID_STATUSES, MILLISECONDS_PER_MINUTE, ORDER_CREATED_AT } from './order-details.test.constants.js';

describe('calculateOrderExpiresAt', () => {
  it('gives the creation time plus the payment window for a New order', () => {
    const expiresAt = calculateOrderExpiresAt({ status: OrderStatus.New, createdAt: ORDER_CREATED_AT });

    assert.deepEqual(
      expiresAt,
      new Date(ORDER_CREATED_AT.getTime() + ORDER_PAYMENT_WINDOW_MINUTES * MILLISECONDS_PER_MINUTE),
    );
  });

  for (const status of FINAL_AND_PAID_STATUSES) {
    it(`gives none for a ${OrderStatus[status]} order`, () => {
      assert.equal(calculateOrderExpiresAt({ status, createdAt: ORDER_CREATED_AT }), null);
    });
  }
});
