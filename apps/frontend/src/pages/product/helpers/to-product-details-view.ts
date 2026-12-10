import type { ProductView } from '#common/api/api-types.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';
import { formatProductPrices } from '#modules/products/helpers/format-product-prices.ts';
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from '#modules/products/products.constants.ts';

import type { ProductDetailsView } from '../product.types.ts';

export function toProductDetailsView(product: ProductView): ProductDetailsView {
  return {
    name: product.name,
    category: formatCategory(product.category),
    description: product.shortDescription,
    imageUrl: PRODUCT_IMAGE_PLACEHOLDER_URL,
    prices: formatProductPrices(product.prices),
    isAvailable: product.available,
    availableQuantity: product.availableQuantity,
  };
}
