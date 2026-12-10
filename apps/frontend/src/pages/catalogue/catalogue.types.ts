import type { ErrorCode } from '@orders/shared';

import type { Country } from '#common/api/api-types.ts';

export interface ProductCardView {
  id: string;
  name: string;
  path: string;
  description: string;
  category: string;
  imageUrl: string;
  prices: string[];
  isAvailable: boolean;
}

export type CatalogueStatus = 'loading' | 'error' | 'empty' | 'ready';

export interface SearchState {
  value: string;
  onChange: (value: string) => void;
}

export interface CategoryFilterState {
  options: { id: string; label: string }[];
  selected: string[];
  hasSelected: boolean;
  onChange: (selected: string[]) => void;
  onClear: () => void;
}

export interface VatInfo {
  rate: number;
  country: Country;
}

export interface LoadMoreState {
  hasMore: boolean;
  isLoading: boolean;
  isError: boolean;
  onLoad: () => void;
  onRetry: () => void;
}

export interface ProductResultsState {
  status: CatalogueStatus;
  cards: ProductCardView[];
  isRefreshing: boolean;
  vat: VatInfo | null;
  errorCode: ErrorCode;
  loadMore: LoadMoreState;
  onRetry: () => void;
  onFiltersReset: () => void;
}
