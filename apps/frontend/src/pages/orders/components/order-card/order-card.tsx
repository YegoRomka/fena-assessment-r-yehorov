import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { OrderStatusBadge } from '#modules/orders/components/order-status-badge/order-status-badge.tsx';

import type { OrderCardView } from '../../orders.types.ts';
import { useStyles } from './use-order-card.styles.ts';

interface OrderCardProps {
  order: OrderCardView;
}

export function OrderCard({ order }: OrderCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <li className={styles.root()}>
      <div className={styles.header()}>
        <Link to={order.path} className={styles.link()}>
          {t('orders.number', { number: order.number })}
        </Link>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className={styles.date()}>{order.createdAt}</p>
      <p className={styles.total()}>{order.total}</p>
      {order.minutesLeft !== null && (
        <p className={styles.expiry()}>{t('orders.minutesLeft', { count: order.minutesLeft })}</p>
      )}
    </li>
  );
}
