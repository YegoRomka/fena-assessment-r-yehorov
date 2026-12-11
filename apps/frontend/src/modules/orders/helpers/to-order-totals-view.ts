import type { Currency, OrderTotals } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';

import type { OrderTotalsView } from '../orders.types.ts';

interface OrderPricing {
  totals: OrderTotals;
  currency: Currency;
  vatRatePercentage: number;
}

export function toOrderTotalsView({ totals, currency, vatRatePercentage }: OrderPricing): OrderTotalsView {
  return {
    subtotal: formatMoney(totals.subtotalMinor, currency),
    discount: totals.discountMinor > 0 ? formatMoney(totals.discountMinor, currency) : null,
    vatRatePercentage,
    vat: formatMoney(totals.vatMinor, currency),
    total: formatMoney(totals.totalMinor, currency),
  };
}
