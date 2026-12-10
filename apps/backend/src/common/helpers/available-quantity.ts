import type { Product } from '#common/entities/product.entity.js';

export function calculateAvailableQuantity(
  product: Pick<Product, 'inStock' | 'allowSellingWhenOutOfStock'>,
): number | null {
  return product.allowSellingWhenOutOfStock ? null : Math.max(product.inStock, 0);
}
