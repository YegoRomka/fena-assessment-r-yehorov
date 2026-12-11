import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type EntityManager } from 'typeorm';

import { Coupon } from '#common/entities/coupon.entity.js';
import { trimEnd } from '#db/transformers/trim-end.transformer.js';

import type { AvailableCoupon } from './coupons.dto.js';
import { CouponAlreadyUsedError, CouponNotFoundError } from './coupons.errors.js';
import type { RedeemedCoupon, RedeemedCouponRow } from './coupons.types.js';

@Injectable()
export class CouponsService {
  constructor(@InjectRepository(Coupon) private readonly couponRepository: Repository<Coupon>) {}

  getAvailableCouponList(customerId: string): Promise<AvailableCoupon[]> {
    return this.couponRepository.find({
      select: { code: true, discountPercentage: true, category: true },
      where: { customerId, expired: false },
      order: { code: 'ASC' },
    });
  }

  static async redeemCoupon(manager: EntityManager, customerId: string, code: string): Promise<RedeemedCoupon> {
    const updateResult = await manager
      .createQueryBuilder()
      .update(Coupon)
      .set({ expired: true })
      .where({ customerId, code, expired: false })
      .returning(['code', 'discountPercentage', 'category'])
      .updateEntity(false)
      .execute();
    const [redeemedCoupon] = updateResult.raw as RedeemedCouponRow[];

    if (redeemedCoupon) {
      return {
        code: trimEnd(redeemedCoupon.code),
        discountPercentage: redeemedCoupon.discount_percentage,
        category: redeemedCoupon.category,
      };
    }

    if (await manager.existsBy(Coupon, { customerId, code })) {
      throw new CouponAlreadyUsedError(code);
    }

    throw new CouponNotFoundError(code);
  }

  static async getUnusedCoupon(manager: EntityManager, customerId: string, code: string): Promise<RedeemedCoupon> {
    const coupon = await manager.findOneBy(Coupon, { customerId, code });

    if (!coupon) {
      throw new CouponNotFoundError(code);
    }

    if (coupon.expired) {
      throw new CouponAlreadyUsedError(code);
    }

    return { code: coupon.code, discountPercentage: coupon.discountPercentage, category: coupon.category };
  }

  static async releaseCoupon(manager: EntityManager, customerId: string, code: string): Promise<void> {
    await manager.update(Coupon, { customerId, code, expired: true }, { expired: false });
  }
}
