import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { OrderCurrency } from '#common/types/order-currency.js';

export interface CatalogueContext {
  country: DeliveryCountry;
  primaryCurrency: OrderCurrency;
  currencies: OrderCurrency[];
  vatRatePercentage: number;
}

export interface CategoryRow {
  category: string;
}
