import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculateAvailableQuantity } from './available-quantity.js';
import { NEGATIVE_STOCK_QUANTITY, OUT_OF_STOCK_QUANTITY, STOCK_QUANTITY } from './available-quantity.test.constants.js';

describe('calculateAvailableQuantity', () => {
  it('gives no limit when selling out of stock is allowed', () => {
    assert.equal(calculateAvailableQuantity({ inStock: STOCK_QUANTITY, allowSellingWhenOutOfStock: true }), null);
    assert.equal(
      calculateAvailableQuantity({ inStock: NEGATIVE_STOCK_QUANTITY, allowSellingWhenOutOfStock: true }),
      null,
    );
  });

  it('gives the stock when selling out of stock is not allowed', () => {
    assert.equal(
      calculateAvailableQuantity({ inStock: STOCK_QUANTITY, allowSellingWhenOutOfStock: false }),
      STOCK_QUANTITY,
    );
  });

  it('gives 0 for an empty stock', () => {
    assert.equal(
      calculateAvailableQuantity({ inStock: OUT_OF_STOCK_QUANTITY, allowSellingWhenOutOfStock: false }),
      OUT_OF_STOCK_QUANTITY,
    );
  });

  it('gives 0 for a negative stock', () => {
    assert.equal(
      calculateAvailableQuantity({ inStock: NEGATIVE_STOCK_QUANTITY, allowSellingWhenOutOfStock: false }),
      OUT_OF_STOCK_QUANTITY,
    );
  });
});
