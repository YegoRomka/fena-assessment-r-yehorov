import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';

import {
  SeedCouponCode,
  SeedCustomerEmail,
  SeedCustomerId,
  SeedProductId,
} from '../support/seed/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Alice;

export const CUSTOMER_ID = SeedCustomerId.Alice;

export const PRODUCT_ID = SeedProductId.OakDiningTable;

export const ORDER_ITEMS = [{ productId: PRODUCT_ID, quantity: 1 }];

export const [PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const CANCEL_COUPON_CODE = SeedCouponCode.AllItems10;

export const EDIT_COUPON_CODE = SeedCouponCode.Furniture20;

export const INVALID_STATUS_REASON = 'invalid_status';

export const WINDOW_END_MARGIN_SECONDS = 5;
