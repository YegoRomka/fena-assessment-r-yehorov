import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';

import { CATEGORY_PARAM, PAGE_PARAM, PAGE_SIZE, SEARCH_DEBOUNCE_MS, SEARCH_PARAM } from './catalogue.constants.ts';
import type { CategoryFilterState, ProductResultsState, SearchState } from './catalogue.types.ts';
import { toCatalogueStatus } from './helpers/to-catalogue-status.ts';
import { toPageNumber } from './helpers/to-page-number.ts';
import { toProductCardView } from './helpers/to-product-card-view.ts';
import { useCategoryListData, useProductPageData } from './use-catalogue-page.data.ts';

export function useCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get(SEARCH_PARAM) ?? '';
  const categories = searchParams.getAll(CATEGORY_PARAM);
  const page = toPageNumber(searchParams.get(PAGE_PARAM));
  const [searchInput, setSearchInput] = useState(search);

  const products = useProductPageData({ search, categories, page, limit: PAGE_SIZE });
  const categoryList = useCategoryListData();

  useEffect(() => {
    const nextSearch = searchInput.trim();

    if (nextSearch === search) {
      return;
    }

    const timeout = setTimeout(() => {
      setSearchParams(
        (params) => {
          params.delete(PAGE_PARAM);

          if (nextSearch) {
            params.set(SEARCH_PARAM, nextSearch);
          } else {
            params.delete(SEARCH_PARAM);
          }

          return params;
        },
        { replace: true },
      );
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [searchInput, search, setSearchParams]);

  const handleCategoriesChange = (selected: string[]) => {
    setSearchParams((params) => {
      params.delete(PAGE_PARAM);
      params.delete(CATEGORY_PARAM);
      selected.forEach((category) => params.append(CATEGORY_PARAM, category));

      return params;
    });
  };

  const handleCategoriesClear = () => {
    handleCategoriesChange([]);
  };

  const handlePageChange = (nextPage: number) => {
    setSearchParams((params) => {
      params.set(PAGE_PARAM, String(nextPage));

      return params;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFiltersReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleRetry = () => {
    void products.refetch();
  };

  const items = products.data?.items ?? [];
  const totalPages = products.data ? Math.ceil(products.data.total / products.data.limit) : 0;

  const searchState: SearchState = { value: searchInput, onChange: setSearchInput };

  const categoryFilter: CategoryFilterState = {
    options: (categoryList.data ?? []).map((category) => ({ id: category, label: formatCategory(category) })),
    selected: categories,
    hasSelected: categories.length > 0,
    onChange: handleCategoriesChange,
    onClear: handleCategoriesClear,
  };

  const results: ProductResultsState = {
    status: toCatalogueStatus(products.isPending, products.isError, items.length),
    cards: items.map(toProductCardView),
    isFetching: products.isFetching,
    vat: products.data ? { rate: products.data.vatRatePercentage, country: products.data.country } : null,
    errorCode: toErrorCode(products.error),
    pager:
      totalPages > 1
        ? {
            page,
            totalPages,
            hasPrevious: page > 1,
            hasNext: page < totalPages,
            onPrevious: () => handlePageChange(page - 1),
            onNext: () => handlePageChange(page + 1),
          }
        : null,
    onRetry: handleRetry,
    onFiltersReset: handleFiltersReset,
  };

  return { search: searchState, categoryFilter, results };
}
