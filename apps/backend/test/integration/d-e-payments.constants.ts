import { PaymentStatus } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';

import { FakePaymentStatus } from '../support/fake-payment-provider.constants.js';
import { PaymentEventType } from '../support/payment-webhooks.constants.js';
import { SeedCustomerEmail, SeedProductId } from '../support/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Bob;

export const ORDER_ITEMS = [
  { productId: SeedProductId.OakDiningTable, quantity: 1 },
  { productId: SeedProductId.Notebook, quantity: 2 },
];

export const [PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const UNKNOWN_PROVIDER = 'mock_unknown';

export const INVALID_STATUS_REASON = 'invalid_status';

export const CARD_DECLINED_FAILURE_REASON = 'card_declined';

export const UNSUCCESSFUL_EVENTS = [
  { eventType: PaymentEventType.Failed, providerStatus: FakePaymentStatus.Failed, paymentStatus: PaymentStatus.Failed },
  {
    eventType: PaymentEventType.Canceled,
    providerStatus: FakePaymentStatus.Canceled,
    paymentStatus: PaymentStatus.Canceled,
  },
] as const;
