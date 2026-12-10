import type { ProductCategory } from '#common/types/product-category.js';

export interface PricingLine {
  category: ProductCategory;
  quantity: number;
  priceMinor: number;
}

export interface PricingCoupon {
  category: ProductCategory | null;
  discountPercentage: number;
}

export interface OrderLineAmounts {
  subtotalMinor: number;
  discountMinor: number;
}

export interface OrderAmounts {
  lines: OrderLineAmounts[];
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

function calculatePercentageHalfUp(amountMinor: number, percentage: number): number {
  return Math.floor((amountMinor * percentage + 50) / 100);
}

export function calculateOrderAmounts(
  lines: PricingLine[],
  coupon: PricingCoupon | null,
  vatRatePercentage: number,
): OrderAmounts {
  const orderLineAmounts = lines.map((line) => {
    const subtotalMinor = line.priceMinor * line.quantity;
    const couponApplies = coupon !== null && (coupon.category === null || coupon.category === line.category);

    return {
      subtotalMinor,
      discountMinor: couponApplies ? calculatePercentageHalfUp(subtotalMinor, coupon.discountPercentage) : 0,
    };
  });

  const subtotalMinor = orderLineAmounts.reduce((sum, line) => sum + line.subtotalMinor, 0);
  const discountMinor = orderLineAmounts.reduce((sum, line) => sum + line.discountMinor, 0);
  const afterDiscountMinor = subtotalMinor - discountMinor;
  const vatMinor = calculatePercentageHalfUp(afterDiscountMinor, vatRatePercentage);

  return {
    lines: orderLineAmounts,
    subtotalMinor,
    discountMinor,
    afterDiscountMinor,
    vatMinor,
    totalMinor: afterDiscountMinor + vatMinor,
  };
}
