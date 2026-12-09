import type { PRODUCT_CATEGORIES } from '#common/constants/product-categories.js';

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
