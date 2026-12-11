import { PaymentStatus } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';

import { FakePaymentStatus } from '../support/fakes/fake-payment-provider.constants.js';
import { SeedCustomerEmail, SeedProductId } from '../support/seed/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Alice;

export const ORDER_ITEMS = [{ productId: SeedProductId.OakDiningTable, quantity: 1 }];

export const [PRIMARY_PROVIDER, SECONDARY_PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const PROVIDER_UNAVAILABLE_FAILURE_REASON = 'provider_unavailable';

export const CARD_DECLINED_FAILURE_REASON = 'card_declined';

export const LEASE_TOLERANCE_SECONDS = 5;

export const UNSUCCESSFUL_OUTCOMES = [
  { providerStatus: FakePaymentStatus.Failed, paymentStatus: PaymentStatus.Failed },
  { providerStatus: FakePaymentStatus.Canceled, paymentStatus: PaymentStatus.Canceled },
] as const;
