import { useTranslation } from 'react-i18next';

import { OrderStatusBadge } from '#modules/orders/components/order-status-badge/order-status-badge.tsx';
import { CopyButton } from '#ui/copy-button/copy-button.tsx';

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
        <h1 className={styles.title()}>
          {t('orders.numberLabel')}
          <CopyButton
            value={header.numberValue}
            label={t('orders.copyNumber', { number: header.numberValue })}
            copiedLabel={t('orders.copied')}
            className={styles.number()}
          >
            {header.number}
          </CopyButton>
        </h1>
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
