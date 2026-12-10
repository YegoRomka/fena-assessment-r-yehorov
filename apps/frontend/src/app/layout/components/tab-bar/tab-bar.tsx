import { useTranslation } from 'react-i18next';

import { TabBarLink } from '../tab-bar-link/tab-bar-link.tsx';
import { TAB_BAR_ITEMS } from './tab-bar-items.ts';
import { useStyles } from './use-tab-bar.styles.ts';

export function TabBar() {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <nav aria-label={t('navigation.label')} className={styles.root()}>
      {TAB_BAR_ITEMS.map(({ path, labelKey, Icon, end }) => (
        <TabBarLink key={path} to={path} end={end} label={t(labelKey)} icon={<Icon />} />
      ))}
    </nav>
  );
}
