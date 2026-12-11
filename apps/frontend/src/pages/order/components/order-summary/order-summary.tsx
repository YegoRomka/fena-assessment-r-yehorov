import { useTranslation } from 'react-i18next';

import { CouponSelect } from '#modules/coupons/components/coupon-select/coupon-select.tsx';
import { OrderTotals } from '#modules/orders/components/order-totals/order-totals.tsx';

import type { OrderSummaryState } from '../../order.types.ts';
import { OrderActions } from '../order-actions/order-actions.tsx';
import { useStyles } from './use-order-summary.styles.ts';

export function OrderSummary({ coupon, couponSelect, totals, actions }: OrderSummaryState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <aside aria-labelledby="order-summary-title" className={styles.root()}>
      <h2 id="order-summary-title" className={styles.title()}>
        {t('order.summary.title')}
      </h2>
      {couponSelect && <CouponSelect {...couponSelect} />}
      {!couponSelect && coupon && (
        <p className={styles.coupon()}>
          {coupon.category
            ? t('order.summary.categoryCoupon', {
                code: coupon.code,
                percentage: coupon.percentage,
                category: coupon.category,
              })
            : t('order.summary.allCoupon', { code: coupon.code, percentage: coupon.percentage })}
        </p>
      )}
      <OrderTotals totals={totals} />
      <OrderActions {...actions} />
    </aside>
  );
}
