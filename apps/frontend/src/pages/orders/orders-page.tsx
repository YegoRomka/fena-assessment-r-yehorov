import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button } from '#ui/button/button.ts';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { OrderCard } from './components/order-card/order-card.tsx';
import { OrderListSkeleton } from './components/order-list-skeleton/order-list-skeleton.tsx';
import { useStyles } from './use-orders-page.styles.ts';
import { useOrdersPage } from './use-orders-page.ts';

export function OrdersPage() {
  const { t } = useTranslation();
  const page = useOrdersPage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('orders.title')}</h1>
      {page.basketItemCount > 0 && (
        <MessagePanel
          title={t('orders.basketReminder.title', { count: page.basketItemCount })}
          description={t('orders.basketReminder.description')}
          action={
            <Link to={PATHS.basket} className={styles.primaryLink()}>
              {t('orders.basketReminder.link')}
            </Link>
          }
        />
      )}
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
      {page.status === 'empty' && (
        <MessagePanel
          title={t('orders.empty.title')}
          description={t('orders.empty.description')}
          action={
            <Link to={PATHS.shop} className={styles.primaryLink()}>
              {t('orders.empty.shop')}
            </Link>
          }
        />
      )}
      {page.status === 'ready' && (
        <ul className={styles.list()}>
          {page.orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
      )}
    </div>
  );
}
