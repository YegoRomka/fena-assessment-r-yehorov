import type { CategoryListQuery, ProductListQuery } from '#common/api/api-types.ts';
import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';

export const productsQueryKeys = {
  all: ['products'] as const,
  listPages: () => [...productsQueryKeys.all, 'list-page'] as const,
  listPage: (query: ProductListQuery) => [...productsQueryKeys.listPages(), query] as const,
  categoryLists: () => [...productsQueryKeys.all, 'categories'] as const,
  categoryList: (query: CategoryListQuery) => [...productsQueryKeys.categoryLists(), query] as const,
};

export async function getProductListPage(query: ProductListQuery) {
  return requireData(await httpClient.GET('/api/products', { params: { query } }));
}

export async function getCategoryList(query: CategoryListQuery) {
  return requireData(await httpClient.GET('/api/products/categories', { params: { query } }));
}
