import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { OrderStatusBadge } from '#modules/orders/components/order-status-badge/order-status-badge.tsx';
import { CopyButton } from '#ui/copy-button/copy-button.tsx';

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
        <div className={styles.numberRow()}>
          <Link
            to={order.path}
            aria-label={t('orders.number', { number: order.numberValue })}
            className={styles.link()}
          >
            {t('orders.numberLabel')}
          </Link>
          <CopyButton
            value={order.numberValue}
            label={t('orders.copyNumber', { number: order.numberValue })}
            copiedLabel={t('orders.copied')}
          >
            {order.number}
          </CopyButton>
        </div>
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
