import { useTranslation } from 'react-i18next';

import { INITIAL_SKELETON_COUNT, LOAD_MORE_SKELETON_COUNT } from '../../catalogue.constants.ts';
import type { ProductResultsState } from '../../catalogue.types.ts';
import { EmptyState } from '../empty-state/empty-state.tsx';
import { ErrorState } from '../error-state/error-state.tsx';
import { ProductGridSkeleton } from '../product-grid-skeleton/product-grid-skeleton.tsx';
import { ProductGrid } from '../product-grid/product-grid.tsx';
import { useStyles } from './use-product-results.styles.ts';

export function ProductResults({
  status,
  cards,
  isRefreshing,
  vat,
  errorCode,
  loadMore,
  onRetry,
  onFiltersReset,
}: ProductResultsState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      {vat && (
        <p className={styles.vatNote()}>
          {t('catalogue.vatNote', { rate: vat.rate, country: t(`countries.${vat.country}`) })}
        </p>
      )}
      {status === 'loading' && <ProductGridSkeleton count={INITIAL_SKELETON_COUNT} />}
      {status === 'error' && <ErrorState errorCode={errorCode} onRetry={onRetry} />}
      {status === 'empty' && <EmptyState onReset={onFiltersReset} />}
      {status === 'ready' && <ProductGrid cards={cards} isRefreshing={isRefreshing} loadMore={loadMore} />}
      {loadMore.isLoading && <ProductGridSkeleton count={LOAD_MORE_SKELETON_COUNT} />}
      {loadMore.isError && <ErrorState errorCode={errorCode} onRetry={loadMore.onRetry} />}
    </div>
  );
}
