export interface OrderTotalsView {
  subtotal: string;
  discount: string | null;
  vatRatePercentage: number;
  vat: string;
  total: string;
}

export type OrderStatusKey = 'new' | 'paid' | 'canceled' | 'expired' | 'refunded';
