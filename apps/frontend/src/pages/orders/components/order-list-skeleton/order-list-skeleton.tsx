import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-order-list-skeleton.styles.ts';

interface OrderListSkeletonProps {
  count: number;
}

export function OrderListSkeleton({ count }: OrderListSkeletonProps) {
  const styles = useStyles();

  return (
    <div aria-hidden className={styles.root()}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={styles.card()} />
      ))}
    </div>
  );
}
