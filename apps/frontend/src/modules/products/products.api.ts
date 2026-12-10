import type { CategoryListQuery, ProductListQuery, ProductQuery } from '#common/api/api-types.ts';
import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';

export type ProductListFilters = Omit<ProductListQuery, 'skip'>;

export const productsQueryKeys = {
  all: ['products'] as const,
  lists: () => [...productsQueryKeys.all, 'list'] as const,
  list: (filters: ProductListFilters) => [...productsQueryKeys.lists(), filters] as const,
  details: () => [...productsQueryKeys.all, 'detail'] as const,
  detail: (productId: string, query: ProductQuery) => [...productsQueryKeys.details(), productId, query] as const,
  categoryLists: () => [...productsQueryKeys.all, 'categories'] as const,
  categoryList: (query: CategoryListQuery) => [...productsQueryKeys.categoryLists(), query] as const,
};

export async function getProductList(query: ProductListQuery) {
  return requireData(await httpClient.GET('/api/products', { params: { query } }));
}

export async function getProduct(productId: string, query: ProductQuery) {
  return requireData(await httpClient.GET('/api/products/{productId}', { params: { path: { productId }, query } }));
}

export async function getCategoryList(query: CategoryListQuery) {
  return requireData(await httpClient.GET('/api/products/categories', { params: { query } }));
}
