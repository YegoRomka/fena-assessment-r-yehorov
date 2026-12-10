import type { BasketPageStatus } from '../basket.types.ts';

export function toBasketPageStatus(itemCount: number, isPending: boolean, hasData: boolean): BasketPageStatus {
  if (itemCount === 0) {
    return 'empty';
  }

  if (hasData) {
    return 'ready';
  }

  return isPending ? 'loading' : 'error';
}
