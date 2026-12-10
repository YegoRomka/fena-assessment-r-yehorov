import { Outlet } from 'react-router';

import { AppHeader } from './app-header.tsx';
import { TabBar } from './tab-bar.tsx';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col pb-tab-bar lg:pb-0">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
}
