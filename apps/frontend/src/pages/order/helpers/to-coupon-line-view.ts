import type { OrderCouponView } from '#common/api/api-types.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';

import type { OrderCouponLineView } from '../order.types.ts';

export function toCouponLineView(coupon: OrderCouponView | null): OrderCouponLineView | null {
  return coupon
    ? {
        code: coupon.code,
        percentage: coupon.discountPercentage,
        category: coupon.category ? formatCategory(coupon.category) : null,
      }
    : null;
}
