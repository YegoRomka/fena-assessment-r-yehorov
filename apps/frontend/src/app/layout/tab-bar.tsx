import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { TAB_BAR_ITEMS } from './tab-bar-items.ts';

export function TabBar() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t('navigation.label')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-safe lg:hidden"
    >
      <ul className="flex h-tab-bar items-stretch">
        {TAB_BAR_ITEMS.map(({ path, labelKey, Icon, end }) => (
          <li key={path} className="flex-1">
            <NavLink
              to={path}
              end={end}
              className="group flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold text-muted aria-[current=page]:text-heading"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-surface-tertiary">
                <Icon />
              </span>
              {t(labelKey)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
