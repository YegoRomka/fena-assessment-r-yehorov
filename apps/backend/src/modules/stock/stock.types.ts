import type { ErrorCode } from '@orders/shared';

export interface StockReservationLine {
  productId: string;
  quantity: number;
}

export interface ProductSnapshot {
  productId: string;
  name: string;
  category: string;
  priceMinor: number;
}

export type StockCheckErrorCode =
  typeof ErrorCode.ProductNotFound | typeof ErrorCode.ProductPriceUnavailable | typeof ErrorCode.InsufficientStock;

export interface UnavailableStockLine extends StockReservationLine {
  code: StockCheckErrorCode;
  name: string | null;
  availableQuantity: number | null;
}

export interface StockCheck {
  productSnapshots: Map<string, ProductSnapshot>;
  availableQuantities: Map<string, number | null>;
  unavailableLines: UnavailableStockLine[];
}

export interface ReservedProductRow {
  id: string;
  name: string;
  category: string;
  price_minor: string;
}

export type PriceColumn = 'gbp_minor' | 'eur_minor';
