import { ErrorCode } from '@orders/shared';

import type { OrderPreview } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';
import { toProductPath } from '#common/routing/helpers/to-product-path.ts';
import type { BasketItem } from '#modules/basket/basket.store.ts';

import type { BasketLineView } from '../basket.types.ts';
import { toStockNote } from './to-stock-note.ts';

export function toBasketLineViews(items: BasketItem[], preview: OrderPreview | undefined): BasketLineView[] {
  return items.map((item) => {
    const previewItem = preview?.items.find((line) => line.productId === item.productId);
    const unavailableItem = preview?.unavailableItems.find((line) => line.productId === item.productId);
    const availableQuantity = previewItem?.availableQuantity ?? unavailableItem?.availableQuantity ?? null;
    const currency = preview?.currency;
    const errorCode = unavailableItem?.code ?? null;

    return {
      productId: item.productId,
      name: previewItem?.name ?? unavailableItem?.name ?? (item.name || item.productId),
      path: toProductPath(item.productId),
      quantity: item.quantity,
      availableQuantity,
      unitPrice: previewItem && currency ? formatMoney(previewItem.unitPriceWithVatMinor, currency) : null,
      total: previewItem && currency ? formatMoney(previewItem.totalMinor, currency) : null,
      discount:
        previewItem && currency && previewItem.discountMinor > 0
          ? formatMoney(previewItem.discountMinor, currency)
          : null,
      stockNote: errorCode === ErrorCode.ProductNotFound ? null : toStockNote(availableQuantity, item.quantity),
      errorCode: errorCode === ErrorCode.InsufficientStock ? null : errorCode,
      isUnavailable: errorCode !== null,
    };
  });
}
