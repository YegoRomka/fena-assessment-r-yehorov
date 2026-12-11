import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import { useStyles } from './use-tab-bar-link.styles.ts';

interface TabBarLinkProps {
  to: string;
  end: boolean;
  label: string;
  icon: ReactNode;
  badge?: ReactNode;
}

export function TabBarLink({ to, end, label, icon, badge }: TabBarLinkProps) {
  const styles = useStyles();

  return (
    <NavLink to={to} end={end} className={styles.root()}>
      <span className={styles.iconWrapper()}>
        {icon}
        {badge}
      </span>
      {label}
    </NavLink>
  );
}
