import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-product-grid-skeleton.styles.ts';

interface ProductGridSkeletonProps {
  count: number;
}

export function ProductGridSkeleton({ count }: ProductGridSkeletonProps) {
  const styles = useStyles();

  return (
    <div aria-hidden className={styles.root()}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={styles.card()}>
          <Skeleton className={styles.image()} />
          <Skeleton className={styles.category()} />
          <Skeleton className={styles.name()} />
          <Skeleton className={styles.price()} />
        </div>
      ))}
    </div>
  );
}
