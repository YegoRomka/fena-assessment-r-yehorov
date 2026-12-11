import { useTranslation } from 'react-i18next';

import { CountBadge } from '#ui/count-badge/count-badge.tsx';

import type { NavBadges } from '../../app-layout.types.ts';
import { TabBarLink } from '../tab-bar-link/tab-bar-link.tsx';
import { TAB_BAR_ITEMS } from './tab-bar-items.ts';
import { useStyles } from './use-tab-bar.styles.ts';

interface TabBarProps {
  badges: NavBadges;
}

export function TabBar({ badges }: TabBarProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <nav aria-label={t('navigation.label')} className={styles.root()}>
      {TAB_BAR_ITEMS.map(({ id, path, labelKey, Icon, end }) => (
        <TabBarLink
          key={path}
          to={path}
          end={end}
          label={t(labelKey)}
          icon={<Icon />}
          badge={badges[id] && <CountBadge {...badges[id]} placement="corner" />}
        />
      ))}
    </nav>
  );
}
