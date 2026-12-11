import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { OrderItemLineView } from '../../order.types.ts';
import { useStyles } from './use-order-item.styles.ts';

interface OrderItemProps {
  item: OrderItemLineView;
}

export function OrderItem({ item }: OrderItemProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <li className={styles.root()}>
      <div className={styles.info()}>
        <Link to={item.path} className={styles.name()}>
          {item.name}
        </Link>
        <p className={styles.meta()}>{t('order.items.quantity', { quantity: item.quantity, price: item.unitPrice })}</p>
        {item.discount && <p className={styles.discount()}>{t('order.items.discount', { amount: item.discount })}</p>}
      </div>
      <p className={styles.total()}>{item.total}</p>
    </li>
  );
}
