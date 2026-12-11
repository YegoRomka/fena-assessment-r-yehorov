import { Outlet, ScrollRestoration } from 'react-router';

import { AppHeader } from './components/app-header/app-header.tsx';
import { TabBar } from './components/tab-bar/tab-bar.tsx';
import { useStyles } from './use-app-layout.styles.ts';
import { useAppLayout } from './use-app-layout.ts';

export function AppLayout() {
  const layout = useAppLayout();
  const styles = useStyles({ hasTabBar: layout.isSignedIn });

  return (
    <div className={styles.root()}>
      <AppHeader account={layout.account} ordersBadge={layout.badges.orders} />
      <main className={styles.main()}>
        <Outlet />
      </main>
      {layout.isSignedIn && <TabBar badges={layout.badges} />}
      <ScrollRestoration />
    </div>
  );
}
