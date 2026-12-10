import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { GuestRegionSelect } from '#modules/customers/components/guest-region-select/guest-region-select.tsx';
import { Button } from '#ui/button/button.ts';
import { AccountIcon, BasketIcon } from '#ui/icons/icons.tsx';

import { useStyles } from './use-header-actions.styles.ts';

export function HeaderActions() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <GuestRegionSelect />
      <NavLink to={PATHS.basket} className={styles.basketLink()}>
        <BasketIcon />
        {t('navigation.basket')}
      </NavLink>
      <Button isIconOnly variant="ghost" aria-label={t('navigation.account')}>
        <AccountIcon />
      </Button>
    </div>
  );
}
