import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class CouponNotFoundError extends DomainError {
  constructor(code: string) {
    super(ErrorCode.CouponNotFound, `Coupon ${code} not found`);
  }
}

export class CouponAlreadyUsedError extends DomainError {
  constructor(code: string) {
    super(ErrorCode.CouponAlreadyUsed, `Coupon ${code} is already used`);
  }
}
