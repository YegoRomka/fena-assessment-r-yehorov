import type { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';

export type OrderCurrency = (typeof ORDER_CURRENCIES)[number];
