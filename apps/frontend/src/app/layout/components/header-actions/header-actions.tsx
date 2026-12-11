import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { GuestRegionSelect } from '#modules/customers/components/guest-region-select/guest-region-select.tsx';
import { CountBadge } from '#ui/count-badge/count-badge.tsx';
import { AccountIcon, BasketIcon } from '#ui/icons/icons.tsx';

import type { AccountState } from '../../app-layout.types.ts';
import { AccountMenu } from '../account-menu/account-menu.tsx';
import { CustomerRegion } from '../customer-region/customer-region.tsx';
import { useStyles } from './use-header-actions.styles.ts';

interface HeaderActionsProps {
  account: AccountState;
}

export function HeaderActions({ account }: HeaderActionsProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  if (!account.isSignedIn) {
    return (
      <div className={styles.root()}>
        <GuestRegionSelect />
        <Link
          to={PATHS.login}
          state={account.signInState}
          aria-label={t('navigation.signIn')}
          className={styles.signInLink()}
        >
          <AccountIcon />
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.root()}>
      {account.region && <CustomerRegion {...account.region} />}
      <NavLink to={PATHS.basket} className={styles.basketLink()}>
        <BasketIcon />
        {t('navigation.basket')}
        {account.basketBadge && <CountBadge {...account.basketBadge} />}
      </NavLink>
      <AccountMenu account={account} />
    </div>
  );
}
