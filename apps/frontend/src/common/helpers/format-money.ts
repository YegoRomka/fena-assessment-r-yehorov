import type { Currency } from '#common/api/api-types.ts';

const LOCALE_BY_CURRENCY: Record<Currency, string> = {
  GBP: 'en-GB',
  EUR: 'en-IE',
};

const MINOR_UNITS_PER_MAJOR = 100;

export function formatMoney(amountMinor: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALE_BY_CURRENCY[currency], { style: 'currency', currency }).format(
    amountMinor / MINOR_UNITS_PER_MAJOR,
  );
}
