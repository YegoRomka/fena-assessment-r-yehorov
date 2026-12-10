import type { ProductView } from '#common/api/api-types.ts';
import { toProductPath } from '#common/routing/helpers/to-product-path.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';
import { formatProductPrices } from '#modules/products/helpers/format-product-prices.ts';
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from '#modules/products/products.constants.ts';

import type { ProductCardView } from '../catalogue.types.ts';

export function toProductCardView(product: ProductView): ProductCardView {
  return {
    id: product.id,
    name: product.name,
    path: toProductPath(product.id),
    description: product.shortDescription,
    category: formatCategory(product.category),
    imageUrl: PRODUCT_IMAGE_PLACEHOLDER_URL,
    prices: formatProductPrices(product.prices),
    isAvailable: product.available,
  };
}
