import { ErrorCode } from '@orders/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { toReturnToState } from '#common/routing/helpers/to-return-to-state.ts';
import { PATHS } from '#common/routing/paths.ts';
import { useBasketItemCount } from '#modules/basket/basket.store.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import type { AccountAction, AccountState, NavBadges } from './app-layout.types.ts';
import { formatBadgeCount } from './helpers/format-badge-count.ts';
import { useCurrentCustomerData, useUnpaidOrderCountData } from './use-app-layout.data.ts';

export function useAppLayout() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const location = useLocation();
  const email = useCustomerSessionStore((state) => state.email);
  const signOut = useCustomerSessionStore((state) => state.signOut);
  const customer = useCurrentCustomerData(email);
  const basketCount = useBasketItemCount();
  const unpaidOrderCount = useUnpaidOrderCountData(email).data ?? 0;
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

  const badges: NavBadges = {
    shop: null,
    basket:
      basketCount > 0
        ? { value: formatBadgeCount(basketCount), label: t('navigation.basketCount', { count: basketCount }) }
        : null,
    orders:
      unpaidOrderCount > 0
        ? {
            value: formatBadgeCount(unpaidOrderCount),
            label: t('navigation.unpaidOrderCount', { count: unpaidOrderCount }),
          }
        : null,
  };

  const account: AccountState = {
    isSignedIn,
    name: customer.data?.name ?? null,
    region: customer.data ? { country: customer.data.deliveryCountry, currency: customer.data.orderCurrency } : null,
    email,
    signInState: location.pathname === PATHS.login ? undefined : toReturnToState(location),
    basketBadge: badges.basket,
    onAction: handleAccountAction,
  };

  return { isSignedIn, account, badges };
}
