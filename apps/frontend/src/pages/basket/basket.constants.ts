import { ErrorCode } from '@orders/shared';

export const PREVIEW_DEBOUNCE_MS = 400;
export const NO_COUPON = 'none';
export const COUPON_ERROR_CODES: readonly ErrorCode[] = [ErrorCode.CouponNotFound, ErrorCode.CouponAlreadyUsed];
