import type { AvailableCoupon, OrderCouponView } from '#common/api/api-types.ts';

export function toSelectableCoupons(current: OrderCouponView | null, available: AvailableCoupon[]): AvailableCoupon[] {
  return current ? [current, ...available.filter((coupon) => coupon.code !== current.code)] : available;
}
