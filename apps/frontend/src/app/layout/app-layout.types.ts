import type { Country, Currency } from '#common/api/api-types.ts';
import type { ReturnToState } from '#common/routing/routing.types.ts';

export type AccountAction = 'signOut';

export interface NavBadgeView {
  value: string;
  label: string;
}

export interface AccountState {
  isSignedIn: boolean;
  name: string | null;
  email: string | null;
  region: { country: Country; currency: Currency } | null;
  signInState: ReturnToState | undefined;
  basketBadge: NavBadgeView | null;
  onAction: (action: AccountAction) => void;
}

export interface NavBadges {
  shop: null;
  basket: NavBadgeView | null;
  orders: NavBadgeView | null;
}
