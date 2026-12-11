import { OrderStatus } from '@orders/shared';
import { describe, expect, it } from 'vitest';

import { BASE_ORDER, NOT_NEW_STATUSES, NOW } from '../order.test.constants.ts';
import { EXPIRES_AT_EARLIER, EXPIRES_AT_LATER, EXPIRES_AT_NOW } from './is-payment-window-over.test.constants.ts';
import { isPaymentWindowOver } from './is-payment-window-over.ts';

describe('isPaymentWindowOver', () => {
  it('is not over before expiresAt', () => {
    expect(isPaymentWindowOver({ ...BASE_ORDER, expiresAt: EXPIRES_AT_LATER }, NOW)).toBe(false);
  });

  it('is over at expiresAt', () => {
    expect(isPaymentWindowOver({ ...BASE_ORDER, expiresAt: EXPIRES_AT_NOW }, NOW)).toBe(true);
  });

  it('is over after expiresAt', () => {
    expect(isPaymentWindowOver({ ...BASE_ORDER, expiresAt: EXPIRES_AT_EARLIER }, NOW)).toBe(true);
  });

  it('is not over without expiresAt', () => {
    expect(isPaymentWindowOver(BASE_ORDER, NOW)).toBe(false);
  });

  for (const status of NOT_NEW_STATUSES) {
    it(`is not over for a ${OrderStatus[status]} order`, () => {
      expect(isPaymentWindowOver({ ...BASE_ORDER, status, expiresAt: EXPIRES_AT_EARLIER }, NOW)).toBe(false);
    });
  }
});
