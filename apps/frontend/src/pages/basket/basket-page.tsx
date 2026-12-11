import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button } from '#ui/button/button.ts';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { BasketLineList } from './components/basket-line-list/basket-line-list.tsx';
import { BasketSkeleton } from './components/basket-skeleton/basket-skeleton.tsx';
import { BasketSummary } from './components/basket-summary/basket-summary.tsx';
import { useStyles } from './use-basket-page.styles.ts';
import { useBasketPage } from './use-basket-page.ts';

export function BasketPage() {
  const { t } = useTranslation();
  const page = useBasketPage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('basket.title')}</h1>
      {page.status === 'empty' && (
        <MessagePanel
          title={t('basket.empty.title')}
          description={t('basket.empty.description')}
          action={
            <Link to={PATHS.shop} className={styles.shopLink()}>
              {t('basket.empty.shop')}
            </Link>
          }
        />
      )}
      {page.status === 'loading' && <BasketSkeleton />}
      {page.status === 'error' && (
        <MessagePanel
          tone="danger"
          title={t('basket.error')}
          description={t(page.error.errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={page.error.onRetry}>
              {t('basket.retry')}
            </Button>
          }
        />
      )}
      {page.status === 'ready' && (
        <div className={styles.layout()}>
          <BasketLineList lines={page.lines} />
          <BasketSummary {...page.summary} />
        </div>
      )}
    </div>
  );
}
