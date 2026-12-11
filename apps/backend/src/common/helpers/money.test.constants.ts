export const PERCENTAGE_CASES = [
  { name: 'rounds exactly half up', amountMinor: 250, percentage: 1, expectedMinor: 3 },
  { name: 'rounds just below half down', amountMinor: 249, percentage: 1, expectedMinor: 2 },
  { name: 'rounds just above half up', amountMinor: 251, percentage: 1, expectedMinor: 3 },
  { name: 'gives 0 for a zero amount', amountMinor: 0, percentage: 20, expectedMinor: 0 },
  { name: 'gives 0 for a zero rate', amountMinor: 1_000, percentage: 0, expectedMinor: 0 },
  { name: 'gives the whole amount for 100%', amountMinor: 1_234, percentage: 100, expectedMinor: 1_234 },
] as const;

export const VAT_CASES = [
  { name: 'exact VAT', netMinor: 1_000, vatRatePercentage: 20, vatMinor: 200, priceWithVatMinor: 1_200 },
  { name: 'VAT rounded up at half', netMinor: 50, vatRatePercentage: 23, vatMinor: 12, priceWithVatMinor: 62 },
  {
    name: 'VAT rounded down below half',
    netMinor: 1_002,
    vatRatePercentage: 20,
    vatMinor: 200,
    priceWithVatMinor: 1_202,
  },
  {
    name: 'VAT rounded up above half',
    netMinor: 1_003,
    vatRatePercentage: 20,
    vatMinor: 201,
    priceWithVatMinor: 1_204,
  },
  { name: 'zero net amount', netMinor: 0, vatRatePercentage: 20, vatMinor: 0, priceWithVatMinor: 0 },
  { name: 'zero VAT rate', netMinor: 1_000, vatRatePercentage: 0, vatMinor: 0, priceWithVatMinor: 1_000 },
] as const;
