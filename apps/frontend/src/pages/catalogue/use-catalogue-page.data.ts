import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useGuestPricing } from '#modules/customers/customers.store.ts';
import { getCategoryList, getProductListPage, productsQueryKeys } from '#modules/products/products.api.ts';

export interface ProductFilters {
  search: string;
  categories: string[];
  page: number;
  limit: number;
}

export function useProductPageData({ search, categories, page, limit }: ProductFilters) {
  const pricing = useGuestPricing();
  const query = {
    ...pricing,
    search: search || undefined,
    category: categories.length > 0 ? categories : undefined,
    page,
    limit,
  };

  return useQuery({
    queryKey: productsQueryKeys.listPage(query),
    queryFn: () => getProductListPage(query),
    placeholderData: keepPreviousData,
  });
}

export function useCategoryListData() {
  const pricing = useGuestPricing();

  return useQuery({
    queryKey: productsQueryKeys.categoryList(pricing),
    queryFn: () => getCategoryList(pricing),
  });
}
