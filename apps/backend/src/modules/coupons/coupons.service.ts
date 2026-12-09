import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@orders/shared';
import { Repository, type EntityManager } from 'typeorm';

import { Coupon } from '#common/entities/coupon.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import type { ProductCategory } from '#common/types/product-category.js';
import { queryRows } from '#db/query.js';

import type { AvailableCoupon } from './coupons.dto.js';

export interface RedeemedCoupon {
  code: string;
  discountPercentage: number;
  category: ProductCategory | null;
}

interface CouponRow {
  code: string;
  discount_percentage: number;
  category: ProductCategory | null;
}

@Injectable()
export class CouponsService {
  constructor(@InjectRepository(Coupon) private readonly coupons: Repository<Coupon>) {}

  listAvailable(customerId: string): Promise<AvailableCoupon[]> {
    return this.coupons.find({
      select: { code: true, discountPercentage: true, category: true },
      where: { customerId, expired: false },
      order: { code: 'ASC' },
    });
  }

  async redeem(manager: EntityManager, customerId: string, code: string): Promise<RedeemedCoupon> {
    const [row] = await queryRows<CouponRow>(
      manager,
      `UPDATE coupons SET expired = true
       WHERE customer_id = $1 AND code = $2 AND NOT expired
       RETURNING code, discount_percentage, category`,
      [customerId, code],
    );
    if (row) {
      return { code: row.code.trimEnd(), discountPercentage: row.discount_percentage, category: row.category };
    }

    const exists = await manager.existsBy(Coupon, { customerId, code });
    if (exists) {
      throw new DomainError(ErrorCode.CouponAlreadyUsed, `Coupon ${code} is already used`);
    }

    throw new DomainError(ErrorCode.CouponNotFound, `Coupon ${code} not found`);
  }

  async release(manager: EntityManager, customerId: string, code: string): Promise<void> {
    await queryRows(manager, `UPDATE coupons SET expired = false WHERE customer_id = $1 AND code = $2 AND expired`, [
      customerId,
      code,
    ]);
  }
}
