import { HALF_UP_OFFSET, PERCENTAGE_BASE } from '#common/constants/money.js';

export function calculatePercentageHalfUp(amountMinor: number, percentage: number): number {
  return Math.floor((amountMinor * percentage + HALF_UP_OFFSET) / PERCENTAGE_BASE);
}

export function calculateVatMinor(netMinor: number, vatRatePercentage: number): number {
  return calculatePercentageHalfUp(netMinor, vatRatePercentage);
}

export function calculatePriceWithVatMinor(netMinor: number, vatRatePercentage: number): number {
  return netMinor + calculateVatMinor(netMinor, vatRatePercentage);
}
