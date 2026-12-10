import { calculatePercentageHalfUp, calculatePriceWithVatMinor, calculateVatMinor } from '#common/helpers/money.js';

export interface PricingLine {
  category: string;
  quantity: number;
  priceMinor: number;
}

export interface PricingCoupon {
  category: string | null;
  discountPercentage: number;
}

export interface OrderLineAmounts {
  unitPriceWithVatMinor: number;
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

export interface OrderAmounts {
  lines: OrderLineAmounts[];
  subtotalMinor: number;
  discountMinor: number;
  afterDiscountMinor: number;
  vatMinor: number;
  totalMinor: number;
}

function calculateOrderLineAmounts(
  line: PricingLine,
  coupon: PricingCoupon | null,
  vatRatePercentage: number,
): OrderLineAmounts {
  const subtotalMinor = line.priceMinor * line.quantity;
  const couponApplies = coupon !== null && (coupon.category === null || coupon.category === line.category);
  const discountMinor = couponApplies ? calculatePercentageHalfUp(subtotalMinor, coupon.discountPercentage) : 0;
  const afterDiscountMinor = subtotalMinor - discountMinor;
  const vatMinor = calculateVatMinor(afterDiscountMinor, vatRatePercentage);

  return {
    unitPriceWithVatMinor: calculatePriceWithVatMinor(line.priceMinor, vatRatePercentage),
    subtotalMinor,
    discountMinor,
    afterDiscountMinor,
    vatMinor,
    totalMinor: afterDiscountMinor + vatMinor,
  };
}

function sumLineAmounts(lines: OrderLineAmounts[], key: keyof OrderLineAmounts): number {
  return lines.reduce((sum, line) => sum + line[key], 0);
}

export function calculateOrderAmounts(
  lines: PricingLine[],
  coupon: PricingCoupon | null,
  vatRatePercentage: number,
): OrderAmounts {
  const orderLineAmounts = lines.map((line) => calculateOrderLineAmounts(line, coupon, vatRatePercentage));

  return {
    lines: orderLineAmounts,
    subtotalMinor: sumLineAmounts(orderLineAmounts, 'subtotalMinor'),
    discountMinor: sumLineAmounts(orderLineAmounts, 'discountMinor'),
    afterDiscountMinor: sumLineAmounts(orderLineAmounts, 'afterDiscountMinor'),
    vatMinor: sumLineAmounts(orderLineAmounts, 'vatMinor'),
    totalMinor: sumLineAmounts(orderLineAmounts, 'totalMinor'),
  };
}
