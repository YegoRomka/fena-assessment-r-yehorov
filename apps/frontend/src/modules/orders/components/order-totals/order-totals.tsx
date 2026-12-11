import { useTranslation } from 'react-i18next';

import type { OrderTotalsView } from '../../orders.types.ts';
import { useStyles } from './use-order-totals.styles.ts';

interface OrderTotalsProps {
  totals: OrderTotalsView;
  isUpdating?: boolean;
  className?: string;
}

export function OrderTotals({ totals, isUpdating = false, className }: OrderTotalsProps) {
  const { t } = useTranslation();
  const styles = useStyles({ isUpdating });

  return (
    <dl aria-busy={isUpdating} className={styles.root({ class: className })}>
      <div className={styles.row()}>
        <dt>{t('orderTotals.subtotal')}</dt>
        <dd>{totals.subtotal}</dd>
      </div>
      {totals.discount && (
        <div className={styles.discount()}>
          <dt>{t('orderTotals.discount')}</dt>
          <dd>{t('orderTotals.discountAmount', { amount: totals.discount })}</dd>
        </div>
      )}
      <div className={styles.row()}>
        <dt>{t('orderTotals.vat', { rate: totals.vatRatePercentage })}</dt>
        <dd>{totals.vat}</dd>
      </div>
      <div className={styles.total()}>
        <dt>{t('orderTotals.total')}</dt>
        <dd>{totals.total}</dd>
      </div>
    </dl>
  );
}
