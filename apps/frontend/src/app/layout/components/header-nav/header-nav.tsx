import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { CountBadge } from '#ui/count-badge/count-badge.tsx';

import type { NavBadgeView } from '../../app-layout.types.ts';
import { useStyles } from './use-header-nav.styles.ts';

interface HeaderNavProps {
  isSignedIn: boolean;
  ordersBadge: NavBadgeView | null;
}

export function HeaderNav({ isSignedIn, ordersBadge }: HeaderNavProps) {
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
          {ordersBadge && <CountBadge {...ordersBadge} />}
        </NavLink>
      )}
    </nav>
  );
}
