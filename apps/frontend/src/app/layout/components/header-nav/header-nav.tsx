import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { useStyles } from './use-header-nav.styles.ts';

export function HeaderNav() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <nav aria-label={t('navigation.label')} className={styles.root()}>
      <NavLink to={PATHS.shop} end className={styles.link()}>
        {t('navigation.shop')}
      </NavLink>
      <NavLink to={PATHS.orders} className={styles.link()}>
        {t('navigation.orders')}
      </NavLink>
    </nav>
  );
}
