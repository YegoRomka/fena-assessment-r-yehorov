import type { LoadMoreState, ProductCardView } from '../../catalogue.types.ts';
import { ProductCard } from '../product-card/product-card.tsx';
import { useStyles } from './use-product-grid.styles.ts';
import { useProductGrid } from './use-product-grid.ts';

interface ProductGridProps {
  cards: ProductCardView[];
  isRefreshing: boolean;
  loadMore: LoadMoreState;
}

export function ProductGrid({ cards, isRefreshing, loadMore }: ProductGridProps) {
  const { listRef, totalHeight, rows, measureRow } = useProductGrid(cards, loadMore);
  const styles = useStyles({ isRefreshing });

  return (
    <div
      ref={listRef}
      role="list"
      aria-busy={isRefreshing || loadMore.isLoading}
      className={styles.root()}
      style={{ height: totalHeight }}
    >
      {rows.map((row) => (
        <div
          key={row.key}
          ref={measureRow}
          data-index={row.index}
          className={styles.row()}
          style={{ transform: `translateY(${row.offset}px)` }}
        >
          {row.cards.map((product) => (
            <div key={product.id} role="listitem" className={styles.item()}>
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
