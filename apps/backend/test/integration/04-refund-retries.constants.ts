import { OrderStatus } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';
import { REFUND_REASON_BY_ORDER_STATUS } from '#modules/payments/events/payment-events.constants.js';

import { FakeCreateFailure } from '../support/fake-payment-provider.constants.js';
import { SeedCustomerEmail, SeedProductId } from '../support/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Bob;

export const PRODUCT_ID = SeedProductId.Laptop;

export const ORDER_ITEMS = [{ productId: PRODUCT_ID, quantity: 1 }];

export const [PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const CUSTOMER_REQUEST_REASON = 'customer_request';

export const AUTOMATIC_REFUND_REASON = REFUND_REASON_BY_ORDER_STATUS[OrderStatus.Canceled];

export const REFUND_DECLINED_FAILURE_REASON = 'refund_declined';

export const RETRY_DELAY_TOLERANCE_SECONDS = 5;

export const UNREACHABLE_REFUND_CASES = [
  { createFailure: FakeCreateFailure.Error, providerRefundsBeforeCheck: 0 },
  { createFailure: FakeCreateFailure.LostResponse, providerRefundsBeforeCheck: 1 },
] as const;
