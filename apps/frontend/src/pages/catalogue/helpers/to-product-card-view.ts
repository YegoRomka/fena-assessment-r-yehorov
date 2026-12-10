import type { ProductView } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from '#modules/products/products.constants.ts';

import type { ProductCardView } from '../catalogue.types.ts';

export function toProductCardView(product: ProductView): ProductCardView {
  return {
    id: product.id,
    name: product.name,
    description: product.shortDescription,
    category: formatCategory(product.category),
    imageUrl: PRODUCT_IMAGE_PLACEHOLDER_URL,
    prices: product.prices.map((price) => formatMoney(price.priceWithVatMinor, price.currency)),
    isAvailable: product.available,
  };
}
