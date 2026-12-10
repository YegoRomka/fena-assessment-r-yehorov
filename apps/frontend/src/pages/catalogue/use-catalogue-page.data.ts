import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { useCataloguePricing } from '#modules/customers/customers.store.ts';
import { getCategoryList, getProductList, productsQueryKeys } from '#modules/products/products.api.ts';

import { toNextSkip } from './helpers/to-next-skip.ts';

export interface ProductFilters {
  search: string;
  categories: string[];
  limit: number;
}

export function useProductListData({ search, categories, limit }: ProductFilters) {
  const pricing = useCataloguePricing();
  const filters = {
    ...pricing,
    search: search || undefined,
    category: categories.length > 0 ? categories : undefined,
    limit,
  };

  return useInfiniteQuery({
    queryKey: productsQueryKeys.list(filters),
    queryFn: ({ pageParam }) => getProductList({ ...filters, skip: pageParam }),
    initialPageParam: 0,
    getNextPageParam: toNextSkip,
    placeholderData: keepPreviousData,
  });
}

export function useCategoryListData() {
  const pricing = useCataloguePricing();

  return useQuery({
    queryKey: productsQueryKeys.categoryList(pricing),
    queryFn: () => getCategoryList(pricing),
  });
}
