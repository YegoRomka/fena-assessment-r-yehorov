import type { ErrorCode } from '@orders/shared';

export type ProductPageStatus = 'loading' | 'error' | 'not-found' | 'ready';

export interface ProductDetailsView {
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  prices: string[];
  isAvailable: boolean;
  availableQuantity: number | null;
}

export interface AddToBasketState {
  quantity: number;
  minQuantity: number;
  maxQuantity: number;
  isDisabled: boolean;
  basketQuantity: number;
  isBasketFull: boolean;
  addCount: number;
  onQuantityChange: (quantity: number) => void;
  onAdd: () => void;
}

export interface ProductErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
