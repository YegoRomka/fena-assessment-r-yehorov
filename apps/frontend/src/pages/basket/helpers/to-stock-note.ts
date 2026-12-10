import type { StockNoteView } from '../basket.types.ts';

export function toStockNote(availableQuantity: number | null, quantity: number): StockNoteView | null {
  if (availableQuantity === null) {
    return null;
  }

  if (availableQuantity === 0) {
    return { status: 'out', count: 0 };
  }

  return { status: availableQuantity < quantity ? 'short' : 'available', count: availableQuantity };
}
