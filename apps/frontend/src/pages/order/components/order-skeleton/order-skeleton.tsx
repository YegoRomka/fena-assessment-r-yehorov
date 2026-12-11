import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-order-skeleton.styles.ts';

export function OrderSkeleton() {
  const styles = useStyles();

  return (
    <div aria-hidden className={styles.root()}>
      <Skeleton className={styles.title()} />
      <div className={styles.layout()}>
        <Skeleton className={styles.items()} />
        <Skeleton className={styles.summary()} />
      </div>
    </div>
  );
}
