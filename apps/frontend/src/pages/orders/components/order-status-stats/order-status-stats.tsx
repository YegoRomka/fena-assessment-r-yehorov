import { useTranslation } from 'react-i18next';

import { OrderStatusBadge } from '#modules/orders/components/order-status-badge/order-status-badge.tsx';

import type { OrderStatusStatView } from '../../orders.types.ts';
import { useStyles } from './use-order-status-stats.styles.ts';

interface OrderStatusStatsProps {
  stats: OrderStatusStatView[];
}

export function OrderStatusStats({ stats }: OrderStatusStatsProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <ul aria-label={t('orders.statusStats')} className={styles.root()}>
      {stats.map((stat) => (
        <li key={stat.status} className={styles.item()}>
          <OrderStatusBadge status={stat.status} className={styles.badge()} />
          <span className={styles.count()}>{stat.count}</span>
        </li>
      ))}
    </ul>
  );
}
