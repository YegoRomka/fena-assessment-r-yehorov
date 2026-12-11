import type { OrderCardView } from '../../orders.types.ts';
import { OrderCard } from '../order-card/order-card.tsx';
import { useStyles } from './use-order-list.styles.ts';

interface OrderListProps {
  orders: OrderCardView[];
}

export function OrderList({ orders }: OrderListProps) {
  const styles = useStyles();

  return (
    <ul className={styles.root()}>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </ul>
  );
}
