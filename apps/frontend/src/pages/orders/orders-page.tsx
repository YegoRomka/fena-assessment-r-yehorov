import { useTranslation } from 'react-i18next';

import { useStyles } from './use-orders-page.styles.ts';

export function OrdersPage() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('orders.title')}</h1>
      <p className={styles.description()}>{t('comingSoon')}</p>
    </div>
  );
}
