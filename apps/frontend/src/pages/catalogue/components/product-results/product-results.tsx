import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { INITIAL_SKELETON_COUNT, LOAD_MORE_SKELETON_COUNT } from '../../catalogue.constants.ts';
import type { ProductResultsState } from '../../catalogue.types.ts';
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
      {status === 'error' && (
        <MessagePanel
          tone="danger"
          titleLevel="h3"
          title={t('catalogue.error')}
          description={t(errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={onRetry}>
              {t('catalogue.retry')}
            </Button>
          }
        />
      )}
      {status === 'empty' && (
        <MessagePanel
          titleLevel="h3"
          title={t('catalogue.empty.title')}
          description={t('catalogue.empty.description')}
          action={
            <Button variant="secondary" onPress={onFiltersReset}>
              {t('catalogue.empty.reset')}
            </Button>
          }
        />
      )}
      {status === 'ready' && <ProductGrid cards={cards} isRefreshing={isRefreshing} loadMore={loadMore} />}
      {loadMore.isLoading && <ProductGridSkeleton count={LOAD_MORE_SKELETON_COUNT} />}
      {loadMore.isError && (
        <MessagePanel
          tone="danger"
          titleLevel="h3"
          title={t('catalogue.error')}
          description={t(errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={loadMore.onRetry}>
              {t('catalogue.retry')}
            </Button>
          }
        />
      )}
    </div>
  );
}
