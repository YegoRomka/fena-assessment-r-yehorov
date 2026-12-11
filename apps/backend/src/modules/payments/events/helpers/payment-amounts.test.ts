import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COUNTRY_CURRENCY } from '@orders/shared';

import { isPaymentAmountMatching } from './payment-amounts.js';
import { DIFFERENT_AMOUNT_MINOR, PAYMENT_AMOUNT, UNKNOWN_CURRENCY } from './payment-amounts.test.constants.js';

describe('isPaymentAmountMatching', () => {
  it('matches the same amount and currency', () => {
    assert.equal(isPaymentAmountMatching(PAYMENT_AMOUNT, { ...PAYMENT_AMOUNT }), true);
  });

  it('does not match a different amount', () => {
    assert.equal(
      isPaymentAmountMatching(PAYMENT_AMOUNT, { ...PAYMENT_AMOUNT, amountMinor: DIFFERENT_AMOUNT_MINOR }),
      false,
    );
  });

  it('does not match a different currency', () => {
    assert.equal(isPaymentAmountMatching(PAYMENT_AMOUNT, { ...PAYMENT_AMOUNT, currency: COUNTRY_CURRENCY.IE }), false);
  });

  it('does not match an unknown currency', () => {
    assert.equal(isPaymentAmountMatching(PAYMENT_AMOUNT, { ...PAYMENT_AMOUNT, currency: UNKNOWN_CURRENCY }), false);
  });
});
