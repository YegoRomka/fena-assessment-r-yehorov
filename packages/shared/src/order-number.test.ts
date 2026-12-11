import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatOrderNumber } from './order-number.js';
import { FORMAT_ORDER_NUMBER_CASES } from './order-number.test.constants.js';

describe('formatOrderNumber', () => {
  for (const { name, orderNumber, expected } of FORMAT_ORDER_NUMBER_CASES) {
    it(name, () => {
      assert.equal(formatOrderNumber(orderNumber), expected);
    });
  }
});
