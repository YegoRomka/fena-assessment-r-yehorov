import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import type { AccountState, NavBadgeView } from '../../app-layout.types.ts';
import { HeaderActions } from '../header-actions/header-actions.tsx';
import { HeaderNav } from '../header-nav/header-nav.tsx';
import { useStyles } from './use-app-header.styles.ts';

interface AppHeaderProps {
  account: AccountState;
  ordersBadge: NavBadgeView | null;
}

export function AppHeader({ account, ordersBadge }: AppHeaderProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <header className={styles.root()}>
      <div className={styles.container()}>
        <Link to={PATHS.shop} className={styles.brand()}>
          {t('appName')}
        </Link>
        <HeaderNav isSignedIn={account.isSignedIn} ordersBadge={ordersBadge} />
        <HeaderActions account={account} />
      </div>
    </header>
  );
}
