import { MAX_ITEM_QUANTITY, MIN_ITEM_QUANTITY } from '../basket.constants.ts';

export function toItemQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return MIN_ITEM_QUANTITY;
  }

  return Math.min(Math.max(Math.trunc(quantity), MIN_ITEM_QUANTITY), MAX_ITEM_QUANTITY);
}
