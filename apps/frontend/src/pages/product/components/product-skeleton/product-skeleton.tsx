import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-product-skeleton.styles.ts';

export function ProductSkeleton() {
  const styles = useStyles();

  return (
    <div aria-hidden className={styles.root()}>
      <Skeleton className={styles.image()} />
      <div className={styles.details()}>
        <Skeleton className={styles.category()} />
        <Skeleton className={styles.name()} />
        <Skeleton className={styles.description()} />
        <Skeleton className={styles.price()} />
      </div>
    </div>
  );
}
