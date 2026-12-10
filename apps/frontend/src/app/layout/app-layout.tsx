import { Outlet } from 'react-router';

import { AppHeader } from './components/app-header/app-header.tsx';
import { TabBar } from './components/tab-bar/tab-bar.tsx';
import { useStyles } from './use-app-layout.styles.ts';

export function AppLayout() {
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <AppHeader />
      <main className={styles.main()}>
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
}
