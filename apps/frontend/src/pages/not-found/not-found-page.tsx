import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { useStyles } from './use-not-found-page.styles.ts';

export function NotFoundPage() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>{t('notFound.title')}</h1>
      <Link className={styles.link()} to={PATHS.shop}>
        {t('notFound.backToShop')}
      </Link>
    </div>
  );
}
