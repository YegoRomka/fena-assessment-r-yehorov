import { useTranslation } from 'react-i18next';

import type { BasketTotalsView } from '../../basket.types.ts';
import { useStyles } from './use-basket-totals.styles.ts';

interface BasketTotalsProps {
  totals: BasketTotalsView;
  isUpdating: boolean;
}

export function BasketTotals({ totals, isUpdating }: BasketTotalsProps) {
  const { t } = useTranslation();
  const styles = useStyles({ isUpdating });

  return (
    <dl aria-busy={isUpdating} className={styles.root()}>
      <div className={styles.row()}>
        <dt>{t('basket.summary.subtotal')}</dt>
        <dd>{totals.subtotal}</dd>
      </div>
      {totals.discount && (
        <div className={styles.discount()}>
          <dt>{t('basket.summary.discount')}</dt>
          <dd>{t('basket.summary.discountAmount', { amount: totals.discount })}</dd>
        </div>
      )}
      <div className={styles.row()}>
        <dt>{t('basket.summary.vat', { rate: totals.vatRatePercentage })}</dt>
        <dd>{totals.vat}</dd>
      </div>
      <div className={styles.total()}>
        <dt>{t('basket.summary.total')}</dt>
        <dd>{totals.total}</dd>
      </div>
    </dl>
  );
}
