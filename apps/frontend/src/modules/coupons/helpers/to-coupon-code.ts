import { NO_COUPON } from '../coupons.constants.ts';

export function toCouponCode(value: string): string | null {
  return value === NO_COUPON ? null : value;
}
