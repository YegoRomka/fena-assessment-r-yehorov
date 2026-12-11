import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { OrderAmounts, OrderLineAmounts } from '#modules/orders/orders.types.js';

import { calculateOrderAmounts } from './order-pricing.js';
import {
  ALL_ITEMS_COUPON,
  BOOKS_LINE,
  BOOKS_LINE_WITH_COUPON,
  BOOKS_LINE_WITHOUT_COUPON,
  DISCOUNT_ROUNDING_COUPON,
  DISCOUNT_ROUNDING_LINE,
  DISCOUNT_ROUNDING_LINE_AMOUNTS,
  FULL_DISCOUNT_COUPON,
  ROUNDING_LINE,
  ROUNDING_LINE_COUNT,
  ROUNDING_LINE_VAT_MINOR,
  ROUNDING_VAT_RATE_PERCENTAGE,
  STATIONERY_COUPON,
  STATIONERY_LINE,
  STATIONERY_LINE_WITH_COUPON,
  STATIONERY_LINE_WITHOUT_COUPON,
  VAT_RATE_PERCENTAGE,
} from './order-pricing.test.constants.js';

function sumLines(lines: OrderLineAmounts[], key: keyof OrderLineAmounts): number {
  return lines.reduce((sum, line) => sum + line[key], 0);
}

function assertTotalsAreLineSums(amounts: OrderAmounts): void {
  assert.equal(amounts.subtotalMinor, sumLines(amounts.lines, 'subtotalMinor'));
  assert.equal(amounts.discountMinor, sumLines(amounts.lines, 'discountMinor'));
  assert.equal(amounts.afterDiscountMinor, sumLines(amounts.lines, 'afterDiscountMinor'));
  assert.equal(amounts.vatMinor, sumLines(amounts.lines, 'vatMinor'));
  assert.equal(amounts.totalMinor, sumLines(amounts.lines, 'totalMinor'));
}

describe('calculateOrderAmounts', () => {
  it('prices several lines without a coupon', () => {
    const amounts = calculateOrderAmounts([STATIONERY_LINE, BOOKS_LINE], null, VAT_RATE_PERCENTAGE);

    assert.deepEqual(amounts.lines, [STATIONERY_LINE_WITHOUT_COUPON, BOOKS_LINE_WITHOUT_COUPON]);
    assertTotalsAreLineSums(amounts);
  });

  it('applies a coupon without a category to every line', () => {
    const amounts = calculateOrderAmounts([STATIONERY_LINE, BOOKS_LINE], ALL_ITEMS_COUPON, VAT_RATE_PERCENTAGE);

    assert.deepEqual(amounts.lines, [STATIONERY_LINE_WITH_COUPON, BOOKS_LINE_WITH_COUPON]);
    assertTotalsAreLineSums(amounts);
  });

  it('applies a category coupon only to the lines of its category', () => {
    const amounts = calculateOrderAmounts([STATIONERY_LINE, BOOKS_LINE], STATIONERY_COUPON, VAT_RATE_PERCENTAGE);

    assert.deepEqual(amounts.lines, [STATIONERY_LINE_WITH_COUPON, BOOKS_LINE_WITHOUT_COUPON]);
    assertTotalsAreLineSums(amounts);
  });

  it('gives a zero total for a 100% coupon', () => {
    const amounts = calculateOrderAmounts([STATIONERY_LINE, BOOKS_LINE], FULL_DISCOUNT_COUPON, VAT_RATE_PERCENTAGE);

    assert.equal(amounts.afterDiscountMinor, 0);
    assert.equal(amounts.vatMinor, 0);
    assert.equal(amounts.totalMinor, 0);
    assertTotalsAreLineSums(amounts);
  });

  it('rounds the discount first and calculates VAT on the discounted amount', () => {
    const amounts = calculateOrderAmounts([DISCOUNT_ROUNDING_LINE], DISCOUNT_ROUNDING_COUPON, VAT_RATE_PERCENTAGE);

    assert.deepEqual(amounts.lines, [DISCOUNT_ROUNDING_LINE_AMOUNTS]);
  });

  it('rounds VAT per line, not on the order total', () => {
    const lines = Array.from({ length: ROUNDING_LINE_COUNT }, () => ROUNDING_LINE);
    const amounts = calculateOrderAmounts(lines, null, ROUNDING_VAT_RATE_PERCENTAGE);

    assert.equal(amounts.vatMinor, ROUNDING_LINE_VAT_MINOR * ROUNDING_LINE_COUNT);
    assertTotalsAreLineSums(amounts);
  });
});
