import type { OrderCurrency } from '#common/types/order-currency.js';

export const PRICE_FIELD_BY_CURRENCY: Record<OrderCurrency, 'gbpMinor' | 'eurMinor'> = {
  GBP: 'gbpMinor',
  EUR: 'eurMinor',
};
