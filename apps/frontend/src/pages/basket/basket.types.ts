import type { ErrorCode } from '@orders/shared';

import type { OrderPreview } from '#common/api/api-types.ts';
import type { CouponSelectState } from '#modules/coupons/coupons.types.ts';
import type { OrderTotalsView } from '#modules/orders/orders.types.ts';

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

export interface CheckoutState {
  canPlaceOrder: boolean;
  hasUnavailableItems: boolean;
  isPending: boolean;
  errorCode: ErrorCode | null;
  onPlaceOrder: () => void;
}

export interface BasketSummaryState {
  totals: OrderTotalsView | null;
  isUpdating: boolean;
  coupon: CouponSelectState;
  checkout: CheckoutState;
}

export interface BasketErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
