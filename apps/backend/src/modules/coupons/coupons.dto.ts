import { PickType } from '@nestjs/swagger';

import { Coupon } from '#common/entities/coupon.entity.js';

export class AvailableCoupon extends PickType(Coupon, ['code', 'discountPercentage', 'category'] as const) {}
