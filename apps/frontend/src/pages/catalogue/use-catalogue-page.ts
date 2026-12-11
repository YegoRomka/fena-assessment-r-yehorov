import { useEffect, useState, type MouseEvent } from 'react';
import { useSearchParams } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';

import {
  CATEGORY_PARAM,
  LIST_LIMIT,
  PRODUCTS_SECTION_ID,
  SEARCH_DEBOUNCE_MS,
  SEARCH_PARAM,
} from './catalogue.constants.ts';
import type { CategoryFilterState, ProductResultsState, SearchState } from './catalogue.types.ts';
import { scrollToSection } from './helpers/scroll-to-section.ts';
import { toCatalogueStatus } from './helpers/to-catalogue-status.ts';
import { toProductCardView } from './helpers/to-product-card-view.ts';
import { useCategoryListData, useProductListData } from './use-catalogue-page.data.ts';

export function useCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get(SEARCH_PARAM) ?? '';
  const categories = searchParams.getAll(CATEGORY_PARAM);
  const [searchInput, setSearchInput] = useState(search);

  const products = useProductListData({ search, categories, limit: LIST_LIMIT });
  const categoryList = useCategoryListData();

  useEffect(() => {
    const nextSearch = searchInput.trim();

    if (nextSearch === search) {
      return;
    }

    const timeout = setTimeout(() => {
      setSearchParams(
        (params) => {
          if (nextSearch) {
            params.set(SEARCH_PARAM, nextSearch);
          } else {
            params.delete(SEARCH_PARAM);
          }

          return params;
        },
        { replace: true, preventScrollReset: true },
      );
      scrollToSection(PRODUCTS_SECTION_ID, { isSmooth: true });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [searchInput, search, setSearchParams]);

  const handleCategoriesChange = (selected: string[]) => {
    setSearchParams(
      (params) => {
        params.delete(CATEGORY_PARAM);
        selected.forEach((category) => params.append(CATEGORY_PARAM, category));

        return params;
      },
      { preventScrollReset: true },
    );
    scrollToSection(PRODUCTS_SECTION_ID, { isSmooth: true });
  };

  const handleCategoriesClear = () => {
    handleCategoriesChange([]);
  };

  const handleFiltersReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleShopNow = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollToSection(PRODUCTS_SECTION_ID, { isSmooth: true, onlyBack: false });
  };

  const handleRetry = () => {
    void products.refetch();
  };

  const handleLoadMore = () => {
    if (products.hasNextPage && !products.isFetching && !products.isFetchNextPageError) {
      void products.fetchNextPage();
    }
  };

  const handleLoadMoreRetry = () => {
    void products.fetchNextPage();
  };

  const pages = products.data?.pages ?? [];
  const firstPage = pages.at(0);
  const items = pages.flatMap((page) => page.items);

  const searchState: SearchState = { value: searchInput, onChange: setSearchInput };

  const categoryFilter: CategoryFilterState = {
    options: (categoryList.data ?? []).map((category) => ({ id: category, label: formatCategory(category) })),
    selected: categories,
    hasSelected: categories.length > 0,
    onChange: handleCategoriesChange,
    onClear: handleCategoriesClear,
  };

  const results: ProductResultsState = {
    status: toCatalogueStatus(products.isPending, products.isError && items.length === 0, items.length),
    cards: items.map(toProductCardView),
    isRefreshing: products.isFetching && !products.isFetchingNextPage,
    vat: firstPage ? { rate: firstPage.vatRatePercentage, country: firstPage.country } : null,
    errorCode: toErrorCode(products.error),
    loadMore: {
      hasMore: products.hasNextPage,
      isLoading: products.isFetchingNextPage,
      isError: products.isFetchNextPageError,
      onLoad: handleLoadMore,
      onRetry: handleLoadMoreRetry,
    },
    onRetry: handleRetry,
    onFiltersReset: handleFiltersReset,
  };

  return { search: searchState, categoryFilter, results, onShopNow: handleShopNow };
}
