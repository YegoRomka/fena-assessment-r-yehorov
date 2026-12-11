import { useTranslation } from 'react-i18next';

import type { OrderItemLineView } from '../../order.types.ts';
import { OrderItem } from '../order-item/order-item.tsx';
import { useStyles } from './use-order-item-list.styles.ts';

interface OrderItemListProps {
  items: OrderItemLineView[];
}

export function OrderItemList({ items }: OrderItemListProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <section aria-labelledby="order-items-title" className={styles.root()}>
      <h2 id="order-items-title" className={styles.title()}>
        {t('order.items.title')}
      </h2>
      <ul className={styles.list()}>
        {items.map((item) => (
          <OrderItem key={item.productId} item={item} />
        ))}
      </ul>
    </section>
  );
}
