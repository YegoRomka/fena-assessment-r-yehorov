import { NO_COUPON } from '../basket.constants.ts';

export function toCouponCode(value: string): string | undefined {
  return value === NO_COUPON ? undefined : value;
}
