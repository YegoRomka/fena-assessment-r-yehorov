import type { ProductCategory } from '#common/types/product-category.js';

export interface PricedLine {
  category: ProductCategory;
  quantity: number;
  priceMinor: number;
}

export interface PricingCoupon {
  category: ProductCategory | null;
  discountPercentage: number;
}

export interface LineAmounts {
  subtotalMinor: number;
  discountMinor: number;
}

export interface OrderAmounts {
  lines: LineAmounts[];
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

export function percentOfHalfUp(amountMinor: number, percentage: number): number {
  return Math.floor((amountMinor * percentage + 50) / 100);
}

export function priceOrder(lines: PricedLine[], coupon: PricingCoupon | null, vatRatePercentage: number): OrderAmounts {
  const lineAmounts = lines.map((line) => {
    const subtotalMinor = line.priceMinor * line.quantity;
    const applies = coupon !== null && (coupon.category === null || coupon.category === line.category);

    return {
      subtotalMinor,
      discountMinor: applies ? percentOfHalfUp(subtotalMinor, coupon.discountPercentage) : 0,
    };
  });
  const subtotalMinor = lineAmounts.reduce((sum, line) => sum + line.subtotalMinor, 0);
  const discountMinor = lineAmounts.reduce((sum, line) => sum + line.discountMinor, 0);
  const afterDiscountMinor = subtotalMinor - discountMinor;
  const vatMinor = percentOfHalfUp(afterDiscountMinor, vatRatePercentage);

  return {
    lines: lineAmounts,
    subtotalMinor,
    discountMinor,
    afterDiscountMinor,
    vatMinor,
    totalMinor: afterDiscountMinor + vatMinor,
  };
}
