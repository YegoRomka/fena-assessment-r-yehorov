import type { ProductCardView } from '../../catalogue.types.ts';
import { ProductCard } from '../product-card/product-card.tsx';
import { ProductGridSkeleton } from '../product-grid-skeleton/product-grid-skeleton.tsx';
import { useStyles } from './use-product-grid.styles.ts';

interface ProductGridProps {
  cards: ProductCardView[];
  isLoading: boolean;
  isFetching: boolean;
}

export function ProductGrid({ cards, isLoading, isFetching }: ProductGridProps) {
  const styles = useStyles({ isFetching });

  return (
    <ul aria-busy={isFetching} className={styles.root()}>
      {isLoading ? (
        <ProductGridSkeleton />
      ) : (
        cards.map((product) => (
          <li key={product.id} className={styles.item()}>
            <ProductCard product={product} />
          </li>
        ))
      )}
    </ul>
  );
}
