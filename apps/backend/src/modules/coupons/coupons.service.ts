import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@orders/shared';
import { Repository, type EntityManager } from 'typeorm';

import { Coupon } from '#common/entities/coupon.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { trimEnd } from '#db/transformers/trim-end.transformer.js';

import type { AvailableCoupon } from './coupons.dto.js';

export interface RedeemedCoupon {
  code: string;
  discountPercentage: number;
  category: string | null;
}

interface RedeemedCouponRow {
  code: string;
  discount_percentage: number;
  category: string | null;
}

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

    throw await CouponsService.getCouponUnavailableError(manager, customerId, code);
  }

  static async getUnusedCoupon(manager: EntityManager, customerId: string, code: string): Promise<RedeemedCoupon> {
    const coupon = await manager.findOneBy(Coupon, { customerId, code, expired: false });

    if (!coupon) {
      throw await CouponsService.getCouponUnavailableError(manager, customerId, code);
    }

    return { code: coupon.code, discountPercentage: coupon.discountPercentage, category: coupon.category };
  }

  static async releaseCoupon(manager: EntityManager, customerId: string, code: string): Promise<void> {
    await manager.update(Coupon, { customerId, code, expired: true }, { expired: false });
  }

  private static async getCouponUnavailableError(
    manager: EntityManager,
    customerId: string,
    code: string,
  ): Promise<DomainError> {
    const couponExists = await manager.existsBy(Coupon, { customerId, code });

    if (couponExists) {
      return new DomainError(ErrorCode.CouponAlreadyUsed, `Coupon ${code} is already used`);
    }

    return new DomainError(ErrorCode.CouponNotFound, `Coupon ${code} not found`);
  }
}
