import type { Country, Currency } from '#common/api/api-types.ts';

export type AccountAction = 'signOut';

export interface AccountState {
  isSignedIn: boolean;
  name: string | null;
  email: string | null;
  region: { country: Country; currency: Currency } | null;
  onAction: (action: AccountAction) => void;
}
