import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { Button, buttonVariants } from '#ui/button/button.ts';
import { AccountIcon, BasketIcon } from '#ui/icons/icons.tsx';

const NAV_LINK_CLASS =
  'rounded-full px-3 py-2 text-sm font-semibold text-heading transition-colors hover:bg-surface-secondary aria-[current=page]:bg-surface-tertiary';

export function AppHeader() {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="page-container flex h-header items-center gap-4 lg:h-header-desktop lg:gap-8">
        <Link to={PATHS.shop} className="font-serif text-xl font-bold text-heading">
          {t('appName')}
        </Link>
        <nav aria-label={t('navigation.label')} className="hidden items-center gap-1 lg:flex">
          <NavLink to={PATHS.shop} end className={NAV_LINK_CLASS}>
            {t('navigation.shop')}
          </NavLink>
          <NavLink to={PATHS.orders} className={NAV_LINK_CLASS}>
            {t('navigation.orders')}
          </NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button isIconOnly variant="ghost" aria-label={t('navigation.account')}>
            <AccountIcon />
          </Button>
          <NavLink to={PATHS.basket} className={`${buttonVariants({ variant: 'secondary' })} hidden lg:inline-flex`}>
            <BasketIcon />
            {t('navigation.basket')}
          </NavLink>
        </div>
      </div>
    </header>
  );
}
