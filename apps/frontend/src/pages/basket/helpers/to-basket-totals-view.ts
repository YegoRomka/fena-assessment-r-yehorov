import type { OrderPreview } from '#common/api/api-types.ts';
import { formatMoney } from '#common/helpers/format-money.ts';

import type { BasketTotalsView } from '../basket.types.ts';

export function toBasketTotalsView({ totals, currency, vatRatePercentage }: OrderPreview): BasketTotalsView {
  return {
    subtotal: formatMoney(totals.subtotalMinor, currency),
    discount: totals.discountMinor > 0 ? formatMoney(totals.discountMinor, currency) : null,
    vatRatePercentage,
    vat: formatMoney(totals.vatMinor, currency),
    total: formatMoney(totals.totalMinor, currency),
  };
}
