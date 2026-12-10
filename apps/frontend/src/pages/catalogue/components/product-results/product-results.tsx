import { useTranslation } from 'react-i18next';

import type { ProductResultsState } from '../../catalogue.types.ts';
import { CataloguePager } from '../catalogue-pager/catalogue-pager.tsx';
import { EmptyState } from '../empty-state/empty-state.tsx';
import { ErrorState } from '../error-state/error-state.tsx';
import { ProductGrid } from '../product-grid/product-grid.tsx';
import { useStyles } from './use-product-results.styles.ts';

export function ProductResults({
  status,
  cards,
  isFetching,
  vat,
  errorCode,
  pager,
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
      {status === 'error' && <ErrorState errorCode={errorCode} onRetry={onRetry} />}
      {status === 'empty' && <EmptyState onReset={onFiltersReset} />}
      {(status === 'loading' || status === 'ready') && (
        <ProductGrid cards={cards} isLoading={status === 'loading'} isFetching={isFetching} />
      )}
      {pager && <CataloguePager {...pager} />}
    </div>
  );
}
