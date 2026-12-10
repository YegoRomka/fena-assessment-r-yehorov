import { Skeleton } from '#ui/skeleton/skeleton.ts';

import { useStyles } from './use-product-grid-skeleton.styles.ts';

const SKELETON_CARD_COUNT = 8;

export function ProductGridSkeleton() {
  const styles = useStyles();

  return (
    <>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <li key={index} className={styles.card()}>
          <Skeleton className={styles.image()} />
          <Skeleton className={styles.category()} />
          <Skeleton className={styles.name()} />
          <Skeleton className={styles.price()} />
        </li>
      ))}
    </>
  );
}
