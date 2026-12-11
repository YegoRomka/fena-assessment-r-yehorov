import { useTranslation } from 'react-i18next';

import { OrderTotals } from '#modules/orders/components/order-totals/order-totals.tsx';

import type { BasketSummaryState } from '../../basket.types.ts';
import { Checkout } from '../checkout/checkout.tsx';
import { CouponSelect } from '../coupon-select/coupon-select.tsx';
import { useStyles } from './use-basket-summary.styles.ts';

export function BasketSummary({ totals, isUpdating, coupon, checkout }: BasketSummaryState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <aside aria-labelledby="basket-summary-title" className={styles.root()}>
      <h2 id="basket-summary-title" className={styles.title()}>
        {t('basket.summary.title')}
      </h2>
      <CouponSelect {...coupon} />
      {totals && <OrderTotals totals={totals} isUpdating={isUpdating} />}
      <Checkout {...checkout} />
    </aside>
  );
}
