import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button } from '#ui/button/button.ts';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { OrderListSkeleton } from './components/order-list-skeleton/order-list-skeleton.tsx';
import { OrderList } from './components/order-list/order-list.tsx';
import { OrderStatusStats } from './components/order-status-stats/order-status-stats.tsx';
import { useStyles } from './use-orders-page.styles.ts';
import { useOrdersPage } from './use-orders-page.ts';

export function OrdersPage() {
  const { t } = useTranslation();
  const page = useOrdersPage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('orders.title')}</h1>
      {page.showStatusStats && <OrderStatusStats stats={page.statusStats} />}
      {page.status === 'loading' && <OrderListSkeleton count={page.skeletonCount} />}
      {page.status === 'error' && (
        <MessagePanel
          tone="danger"
          title={t('orders.error')}
          description={t(page.error.errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={page.error.onRetry}>
              {t('orders.retry')}
            </Button>
          }
        />
      )}
      {page.status === 'ready' && page.hasNewOrders && (
        <section className={styles.section()}>
          <h2 className={styles.sectionTitle()}>{t('orders.newOrders')}</h2>
          <OrderList orders={page.newOrders} />
        </section>
      )}
      {page.status === 'ready' && !page.hasNewOrders && (
        <div className={styles.placeholders()}>
          {page.showBasketPlaceholder && (
            <MessagePanel
              title={t('orders.basketPlaceholder.title', { count: page.basketItemCount })}
              description={t('orders.basketPlaceholder.description')}
              action={
                <Link to={PATHS.basket} className={styles.primaryLink()}>
                  {t('orders.basketPlaceholder.link')}
                </Link>
              }
            />
          )}
          <MessagePanel
            title={t('orders.shopPlaceholder.title')}
            description={t('orders.shopPlaceholder.description')}
            action={
              <Link to={PATHS.shop} className={styles.primaryLink()}>
                {t('orders.shopPlaceholder.link')}
              </Link>
            }
          />
        </div>
      )}
      {page.status === 'ready' && page.hasPastOrders && (
        <section className={styles.section()}>
          <h2 className={styles.sectionTitle()}>{t('orders.history')}</h2>
          <OrderList orders={page.pastOrders} />
        </section>
      )}
    </div>
  );
}
