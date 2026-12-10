import type { ProductView } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';

export function formatProductPrices(prices: ProductView['prices']): string[] {
  return prices.map((price) => formatMoney(price.priceWithVatMinor, price.currency));
}
