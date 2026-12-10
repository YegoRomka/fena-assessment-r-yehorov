export function calculatePercentageHalfUp(amountMinor: number, percentage: number): number {
  return Math.floor((amountMinor * percentage + 50) / 100);
}

export function calculateVatMinor(netMinor: number, vatRatePercentage: number): number {
  return calculatePercentageHalfUp(netMinor, vatRatePercentage);
}

export function calculatePriceWithVatMinor(netMinor: number, vatRatePercentage: number): number {
  return netMinor + calculateVatMinor(netMinor, vatRatePercentage);
}
