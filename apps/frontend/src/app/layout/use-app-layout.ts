import { ErrorCode } from '@orders/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { toReturnToState } from '#common/routing/helpers/to-return-to-state.ts';
import { PATHS } from '#common/routing/paths.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import type { AccountAction, AccountState } from './app-layout.types.ts';
import { useCurrentCustomerData } from './use-app-layout.data.ts';

export function useAppLayout() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const email = useCustomerSessionStore((state) => state.email);
  const signOut = useCustomerSessionStore((state) => state.signOut);
  const customer = useCurrentCustomerData(email);
  const isSignedIn = email !== null;
  const isCustomerMissing = customer.isError && toErrorCode(customer.error) === ErrorCode.CustomerNotFound;

  const handleSignOut = () => {
    signOut();
    queryClient.removeQueries();
  };

  useEffect(() => {
    if (isCustomerMissing) {
      signOut();
      queryClient.removeQueries();
    }
  }, [isCustomerMissing, signOut, queryClient]);

  const handleAccountAction = (action: AccountAction) => {
    if (action === 'signOut') {
      handleSignOut();
    }
  };

  const account: AccountState = {
    isSignedIn,
    name: customer.data?.name ?? null,
    region: customer.data ? { country: customer.data.deliveryCountry, currency: customer.data.orderCurrency } : null,
    email,
    signInState: location.pathname === PATHS.login ? undefined : toReturnToState(location),
    onAction: handleAccountAction,
  };

  return { isSignedIn, account };
}
