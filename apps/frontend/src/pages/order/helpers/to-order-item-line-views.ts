import type { OrderDetails } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';
import { toProductPath } from '#common/routing/helpers/to-product-path.ts';

import type { OrderItemLineView } from '../order.types.ts';

export function toOrderItemLineViews({ items, currency }: OrderDetails): OrderItemLineView[] {
  return items.map((item) => ({
    productId: item.productId,
    name: item.name,
    path: toProductPath(item.productId),
    quantity: item.quantity,
    unitPrice: formatMoney(item.unitPriceWithVatMinor, currency),
    discount: item.discountMinor > 0 ? formatMoney(item.discountMinor, currency) : null,
    total: formatMoney(item.totalMinor, currency),
  }));
}
