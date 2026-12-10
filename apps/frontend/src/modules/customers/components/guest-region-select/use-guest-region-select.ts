import { useTranslation } from 'react-i18next';

import type { Country, Currency } from '#common/api/api-types.ts';

import { COUNTRIES, CURRENCIES, useGuestRegionStore } from '../../customers.store.ts';

const ALL_CURRENCIES = 'all' as const;

type CurrencyOptionId = Currency | typeof ALL_CURRENCIES;

export function useGuestRegionSelect() {
  const { t } = useTranslation();
  const country = useGuestRegionStore((state) => state.country);
  const currency = useGuestRegionStore((state) => state.currency);
  const setRegion = useGuestRegionStore((state) => state.setRegion);

  const countryOptions = COUNTRIES.map((id) => ({ id, label: id }));
  const currencyOptions: { id: CurrencyOptionId; label: string }[] = [
    ...CURRENCIES.map((id) => ({ id, label: id })),
    { id: ALL_CURRENCIES, label: t('region.allCurrencies') },
  ];

  const handleCountryChange = (nextCountry: Country) => {
    setRegion(nextCountry, currency);
  };

  const handleCurrencyChange = (nextCurrency: CurrencyOptionId) => {
    setRegion(country, nextCurrency === ALL_CURRENCIES ? null : nextCurrency);
  };

  return {
    countryOptions,
    country,
    handleCountryChange,
    currencyOptions,
    currency: currency ?? ALL_CURRENCIES,
    handleCurrencyChange,
  };
}
