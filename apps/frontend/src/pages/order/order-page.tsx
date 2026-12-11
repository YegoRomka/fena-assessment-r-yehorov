import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button } from '#ui/button/button.ts';
import { ArrowLeftIcon } from '#ui/icons/icons.tsx';
import { MessagePanel } from '#ui/message-panel/message-panel.tsx';

import { EmailNotice } from './components/email-notice/email-notice.tsx';
import { OrderHeader } from './components/order-header/order-header.tsx';
import { OrderItemList } from './components/order-item-list/order-item-list.tsx';
import { OrderSkeleton } from './components/order-skeleton/order-skeleton.tsx';
import { OrderSummary } from './components/order-summary/order-summary.tsx';
import { PaymentHistory } from './components/payment-history/payment-history.tsx';
import { PaymentNotice } from './components/payment-notice/payment-notice.tsx';
import { useStyles } from './use-order-page.styles.ts';
import { useOrderPage } from './use-order-page.ts';

export function OrderPage() {
  const { t } = useTranslation();
  const page = useOrderPage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Link to={PATHS.orders} onClick={page.onBack} className={styles.back()}>
        <ArrowLeftIcon />
        {t('order.back')}
      </Link>
      {page.status === 'loading' && <OrderSkeleton />}
      {page.status === 'not-found' && (
        <MessagePanel titleLevel="h1" title={t('order.notFound.title')} description={t('order.notFound.description')} />
      )}
      {page.status === 'error' && (
        <MessagePanel
          tone="danger"
          titleLevel="h1"
          title={t('order.error')}
          description={t(page.error.errorCode, { ns: 'errors' })}
          action={
            <Button variant="secondary" onPress={page.error.onRetry}>
              {t('order.retry')}
            </Button>
          }
        />
      )}
      {page.header && <OrderHeader header={page.header} />}
      {page.paymentNotice && <PaymentNotice status={page.paymentNotice} />}
      {page.emailNotice && <EmailNotice notice={page.emailNotice} />}
      {page.summary && (
        <div className={styles.layout()}>
          <div className={styles.main()}>
            <OrderItemList items={page.items} />
            <PaymentHistory payments={page.payments} />
          </div>
          <OrderSummary {...page.summary} />
        </div>
      )}
    </div>
  );
}
