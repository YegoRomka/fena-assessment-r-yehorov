import { MAX_ITEM_QUANTITY } from '../basket.constants.ts';

export function toMaxItemQuantity(availableQuantity: number | null, reservedQuantity = 0): number {
  const limit = availableQuantity === null ? MAX_ITEM_QUANTITY : Math.min(availableQuantity, MAX_ITEM_QUANTITY);

  return Math.max(limit - reservedQuantity, 0);
}
