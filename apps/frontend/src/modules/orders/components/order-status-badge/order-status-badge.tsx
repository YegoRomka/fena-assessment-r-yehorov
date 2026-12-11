import type { OrderStatus } from '@orders/shared';
import { useTranslation } from 'react-i18next';

import { ORDER_STATUS_KEYS } from '../../orders.constants.ts';
import { useStyles } from './use-order-status-badge.styles.ts';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const { t } = useTranslation();
  const statusKey = ORDER_STATUS_KEYS[status];
  const styles = useStyles({ status: statusKey });

  return <span className={styles.root({ class: className })}>{t(`orderStatus.${statusKey}`)}</span>;
}
