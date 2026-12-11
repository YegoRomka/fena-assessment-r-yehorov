import type { Payment } from '#common/entities/payment.entity.js';
import type { ProviderPayment } from '#modules/payments/providers/payment-provider.js';

export function isPaymentAmountMatching(
  payment: Pick<Payment, 'amountMinor' | 'currency'>,
  providerPayment: Pick<ProviderPayment, 'amountMinor' | 'currency'>,
): boolean {
  return payment.amountMinor === providerPayment.amountMinor && payment.currency === providerPayment.currency;
}
