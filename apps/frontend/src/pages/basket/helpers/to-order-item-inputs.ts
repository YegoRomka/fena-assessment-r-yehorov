import type { OrderItemInput } from '#common/api/api-types.ts';
import type { BasketItem } from '#modules/basket/basket.store.ts';

export function toOrderItemInputs(items: BasketItem[]): OrderItemInput[] {
  return items.map(({ productId, quantity }) => ({ productId, quantity }));
}
