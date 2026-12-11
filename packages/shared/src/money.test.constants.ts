import { COUNTRY_CURRENCY } from './country-currency.js';

export const FORMAT_MINOR_CASES = [
  { name: 'formats zero', amountMinor: 0, currency: COUNTRY_CURRENCY.GB, expected: '0.00 GBP' },
  { name: 'pads minor units', amountMinor: 5, currency: COUNTRY_CURRENCY.GB, expected: '0.05 GBP' },
  { name: 'formats GBP', amountMinor: 1_999, currency: COUNTRY_CURRENCY.GB, expected: '19.99 GBP' },
  { name: 'formats EUR', amountMinor: 1_050, currency: COUNTRY_CURRENCY.IE, expected: '10.50 EUR' },
  { name: 'formats thousands', amountMinor: 123_456, currency: COUNTRY_CURRENCY.IE, expected: '1234.56 EUR' },
  { name: 'formats a negative amount', amountMinor: -150, currency: COUNTRY_CURRENCY.GB, expected: '-1.50 GBP' },
] as const;
