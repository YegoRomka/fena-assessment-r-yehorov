import { describe, expect, it } from 'vitest';

import { MAX_ITEM_QUANTITY } from '../basket.constants.ts';
import {
  HIGH_AVAILABLE_QUANTITY,
  LOW_AVAILABLE_QUANTITY,
  RESERVED_QUANTITY,
} from './to-max-item-quantity.test.constants.ts';
import { toMaxItemQuantity } from './to-max-item-quantity.ts';

describe('toMaxItemQuantity', () => {
  it('gives the API limit without a stock limit', () => {
    expect(toMaxItemQuantity(null)).toBe(MAX_ITEM_QUANTITY);
  });

  it('gives the available quantity below the API limit', () => {
    expect(toMaxItemQuantity(LOW_AVAILABLE_QUANTITY)).toBe(LOW_AVAILABLE_QUANTITY);
  });

  it('gives the API limit above it', () => {
    expect(toMaxItemQuantity(HIGH_AVAILABLE_QUANTITY)).toBe(MAX_ITEM_QUANTITY);
  });

  it('subtracts the quantity already in the basket', () => {
    expect(toMaxItemQuantity(LOW_AVAILABLE_QUANTITY, RESERVED_QUANTITY)).toBe(
      LOW_AVAILABLE_QUANTITY - RESERVED_QUANTITY,
    );
    expect(toMaxItemQuantity(null, RESERVED_QUANTITY)).toBe(MAX_ITEM_QUANTITY - RESERVED_QUANTITY);
  });

  it('never gives a negative quantity', () => {
    expect(toMaxItemQuantity(RESERVED_QUANTITY, LOW_AVAILABLE_QUANTITY)).toBe(0);
    expect(toMaxItemQuantity(0)).toBe(0);
  });
});
