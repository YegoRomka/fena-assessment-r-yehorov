import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { useStyles } from './use-header-nav.styles.ts';

interface HeaderNavProps {
  isSignedIn: boolean;
}

export function HeaderNav({ isSignedIn }: HeaderNavProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <nav aria-label={t('navigation.label')} className={styles.root()}>
      <NavLink to={PATHS.shop} end className={styles.link()}>
        {t('navigation.shop')}
      </NavLink>
      {isSignedIn && (
        <NavLink to={PATHS.orders} className={styles.link()}>
          {t('navigation.orders')}
        </NavLink>
      )}
    </nav>
  );
}
