import { COUNTRY_CURRENCY } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';

import { SeedCustomerEmail, SeedProductId } from '../support/seed/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Alice;

export const ORDER_ITEMS = [{ productId: SeedProductId.OakDiningTable, quantity: 1 }];

export const [PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const MALFORMED_MERCHANT_REFERENCE = 'not-a-uuid';

export const CARD_DECLINED_FAILURE_REASON = 'card_declined';

export const AMOUNT_DIFFERENCE_MINOR = 1;

export const OTHER_CURRENCY = COUNTRY_CURRENCY.IE;
