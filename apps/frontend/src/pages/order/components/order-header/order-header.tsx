import { useTranslation } from 'react-i18next';

import { OrderStatusBadge } from '#modules/orders/components/order-status-badge/order-status-badge.tsx';

import type { OrderHeaderView } from '../../order.types.ts';
import { useStyles } from './use-order-header.styles.ts';

interface OrderHeaderProps {
  header: OrderHeaderView;
}

export function OrderHeader({ header }: OrderHeaderProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <header className={styles.root()}>
      <div className={styles.titleRow()}>
        <h1 className={styles.title()}>{t('order.title', { number: header.number })}</h1>
        <OrderStatusBadge status={header.status} />
      </div>
      <p className={styles.meta()}>{t('order.createdAt', { date: header.createdAt })}</p>
      {header.countdown && (
        <p role="timer" className={styles.countdown()}>
          {t('order.countdown', { time: header.countdown })}
        </p>
      )}
    </header>
  );
}
