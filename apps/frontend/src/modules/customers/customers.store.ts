import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Country, Currency } from '#common/api/api-types.ts';

import { detectCountry } from './helpers/detect-country.ts';

export const COUNTRIES = ['GB', 'IE'] as const satisfies readonly Country[];
export const CURRENCIES = ['GBP', 'EUR'] as const satisfies readonly Currency[];

interface GuestRegionState {
  country: Country;
  currency: Currency | null;
  setRegion: (country: Country, currency: Currency | null) => void;
}

export const useGuestRegionStore = create<GuestRegionState>()(
  persist(
    (set) => ({
      country: detectCountry(),
      currency: null,
      setRegion: (country, currency) => set({ country, currency }),
    }),
    {
      name: 'guest-region',
      partialize: ({ country, currency }) => ({ country, currency }),
      merge: (persisted, current) => {
        const state = persisted as Partial<GuestRegionState> | undefined;
        const country = COUNTRIES.find((item) => item === state?.country) ?? current.country;
        const currency = CURRENCIES.find((item) => item === state?.currency) ?? null;

        return { ...current, country, currency };
      },
    },
  ),
);

interface CustomerSessionState {
  email: string | null;
  signIn: (email: string) => void;
  signOut: () => void;
}

export const useCustomerSessionStore = create<CustomerSessionState>()(
  persist(
    (set) => ({
      email: null,
      signIn: (email) => set({ email }),
      signOut: () => set({ email: null }),
    }),
    {
      name: 'customer-session',
      partialize: ({ email }) => ({ email }),
    },
  ),
);

export function useIsSignedIn(): boolean {
  return useCustomerSessionStore((state) => state.email !== null);
}

export function useCataloguePricing(): { country?: Country; currency?: Currency } {
  const isSignedIn = useIsSignedIn();
  const country = useGuestRegionStore((state) => state.country);
  const currency = useGuestRegionStore((state) => state.currency);

  return isSignedIn ? {} : { country, currency: currency ?? undefined };
}
