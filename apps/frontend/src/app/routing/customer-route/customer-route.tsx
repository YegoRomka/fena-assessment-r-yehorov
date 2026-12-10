import { Navigate, Outlet } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import { useIsSignedIn } from '#modules/customers/customers.store.ts';

export function CustomerRoute() {
  const isSignedIn = useIsSignedIn();

  return isSignedIn ? <Outlet /> : <Navigate to={PATHS.shop} replace />;
}
