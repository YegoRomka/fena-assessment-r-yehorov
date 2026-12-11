import type { OrderCurrency } from '#common/types/order-currency.js';

import type { PriceColumn } from './stock.types.js';

export const PRICE_COLUMN_BY_CURRENCY: Record<OrderCurrency, PriceColumn> = { GBP: 'gbp_minor', EUR: 'eur_minor' };
