import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculatePercentageHalfUp, calculatePriceWithVatMinor, calculateVatMinor } from './money.js';
import { PERCENTAGE_CASES, VAT_CASES } from './money.test.constants.js';

describe('calculatePercentageHalfUp', () => {
  for (const { name, amountMinor, percentage, expectedMinor } of PERCENTAGE_CASES) {
    it(name, () => {
      assert.equal(calculatePercentageHalfUp(amountMinor, percentage), expectedMinor);
    });
  }
});

describe('calculateVatMinor and calculatePriceWithVatMinor', () => {
  for (const { name, netMinor, vatRatePercentage, vatMinor, priceWithVatMinor } of VAT_CASES) {
    it(name, () => {
      assert.equal(calculateVatMinor(netMinor, vatRatePercentage), vatMinor);
      assert.equal(calculatePriceWithVatMinor(netMinor, vatRatePercentage), priceWithVatMinor);
    });
  }
});
