import type { TFunction } from 'i18next';

import type { AvailableCoupon } from '#common/api/api-types.ts';
import { formatCategory } from '#modules/products/helpers/format-category.ts';
import type { SelectOption } from '#ui/select/select.tsx';

import { NO_COUPON } from '../basket.constants.ts';

export function toCouponOptions(coupons: AvailableCoupon[], t: TFunction): SelectOption<string>[] {
  return [
    { id: NO_COUPON, label: t('basket.coupon.none') },
    ...coupons.map((coupon) => ({
      id: coupon.code,
      label: coupon.category
        ? t('basket.coupon.categoryOption', {
            code: coupon.code,
            percentage: coupon.discountPercentage,
            category: formatCategory(coupon.category),
          })
        : t('basket.coupon.allOption', { code: coupon.code, percentage: coupon.discountPercentage }),
    })),
  ];
}
