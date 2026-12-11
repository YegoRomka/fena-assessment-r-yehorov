import { RESOURCES } from '#common/i18n/resources.ts';

import type { PaymentProviderKey } from '../payments.types.ts';

export function toPaymentProviderKey(provider: string): PaymentProviderKey | null {
  return Object.hasOwn(RESOURCES.en['payment-providers'].name, provider) ? (provider as PaymentProviderKey) : null;
}
