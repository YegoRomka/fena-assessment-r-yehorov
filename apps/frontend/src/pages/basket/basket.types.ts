import type { ErrorCode } from '@orders/shared';

import type { OrderPreview } from '#common/api/api-types.ts';
import type { SelectOption } from '#ui/select/select.tsx';

export type BasketPageStatus = 'empty' | 'loading' | 'error' | 'ready';

export interface BasketPreview {
  preview: OrderPreview;
  couponErrorCode: ErrorCode | null;
}

export interface StockNoteView {
  status: 'available' | 'short' | 'out';
  count: number;
}

export interface BasketLineView {
  productId: string;
  name: string;
  path: string;
  quantity: number;
  availableQuantity: number | null;
  unitPrice: string | null;
  total: string | null;
  discount: string | null;
  stockNote: StockNoteView | null;
  errorCode: ErrorCode | null;
  isUnavailable: boolean;
}

export interface BasketLineState extends BasketLineView {
  minQuantity: number;
  maxQuantity: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export interface BasketTotalsView {
  subtotal: string;
  discount: string | null;
  vatRatePercentage: number;
  vat: string;
  total: string;
}

export interface CouponState {
  value: string;
  options: SelectOption<string>[];
  hasCoupons: boolean;
  errorCode: ErrorCode | null;
  onChange: (value: string) => void;
}

export interface CheckoutState {
  canPlaceOrder: boolean;
  hasUnavailableItems: boolean;
  isPending: boolean;
  errorCode: ErrorCode | null;
  onPlaceOrder: () => void;
}

export interface BasketSummaryState {
  totals: BasketTotalsView | null;
  isUpdating: boolean;
  coupon: CouponState;
  checkout: CheckoutState;
}

export interface BasketErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
