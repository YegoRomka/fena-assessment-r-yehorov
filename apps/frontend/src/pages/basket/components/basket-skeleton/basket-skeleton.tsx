import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-basket-skeleton.styles.ts';

export function BasketSkeleton() {
  const styles = useStyles();

  return (
    <div aria-hidden className={styles.root()}>
      <div className={styles.lines()}>
        <Skeleton className={styles.line()} />
        <Skeleton className={styles.line()} />
        <Skeleton className={styles.line()} />
      </div>
      <Skeleton className={styles.summary()} />
    </div>
  );
}
