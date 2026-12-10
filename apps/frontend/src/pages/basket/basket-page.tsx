import { useTranslation } from 'react-i18next';

import { useStyles } from './use-basket-page.styles.ts';

export function BasketPage() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('basket.title')}</h1>
      <p className={styles.description()}>{t('comingSoon')}</p>
    </div>
  );
}
