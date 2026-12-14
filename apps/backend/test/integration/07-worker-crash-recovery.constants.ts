import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';

import { SeedCustomerEmail, SeedProductId } from '../support/seed/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Alice;

export const PRODUCT_ID = SeedProductId.Notebook;

export const ORDER_ITEMS = [{ productId: PRODUCT_ID, quantity: 1 }];

export const [PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const LEASE_TOLERANCE_SECONDS = 5;

export const POSTPONE_SECONDS = 3_600;

export const BATCH_ROW_COUNT = 3;

export const STORED_RESULTS_BEFORE_CRASH = 1;

export const BATCH_MESSAGE_SUBJECT = 'Crash recovery';

export const BATCH_MESSAGE_BODY = '<p>Crash recovery</p>';

export const BATCH_MESSAGE_KEY_PREFIX = 'test:crash-recovery:';

export const EXPIRY_CRASH_ERROR = 'Simulated worker crash before commit';
