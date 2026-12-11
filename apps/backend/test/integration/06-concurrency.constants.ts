import { OrderStatus } from '@orders/shared';

import { MOCK_PAYMENT_PROVIDERS } from '#config/payments.js';
import { REFUND_REASON_BY_ORDER_STATUS } from '#modules/payments/events/payment-events.constants.js';
import { PAYMENT_RECONCILIATION_BATCH_SIZE } from '#modules/payments/jobs/payment-reconciliation.constants.js';

import {
  SeedCouponCode,
  SeedCustomerEmail,
  SeedCustomerId,
  SeedProductId,
} from '../support/seed/seed-data.constants.js';

export const ALICE_EMAIL = SeedCustomerEmail.Alice;

export const ALICE_ID = SeedCustomerId.Alice;

export const BOB_EMAIL = SeedCustomerEmail.Bob;

export const LAST_UNIT_PRODUCT_ID = SeedProductId.DesignerChair;

export const LAST_UNIT_STOCK = 1;

export const SOLD_OUT_STOCK = 0;

export const PLENTIFUL_PRODUCT_ID = SeedProductId.Notebook;

export const ORDER_ITEMS = [{ productId: PLENTIFUL_PRODUCT_ID, quantity: 1 }];

export const LAST_UNIT_ITEMS = [{ productId: LAST_UNIT_PRODUCT_ID, quantity: 1 }];

export const FURNITURE_ITEMS = [{ productId: SeedProductId.OakDiningTable, quantity: 1 }];

export const ORDER_COUPON_CODE = SeedCouponCode.AllItems10;

export const FURNITURE_COUPON_CODE = SeedCouponCode.Furniture20;

export const [PRIMARY_PROVIDER, SECONDARY_PROVIDER] = MOCK_PAYMENT_PROVIDERS;

export const PAYMENT_IN_PROGRESS_REASON = 'payment_in_progress';

export const DUPLICATE_PAYMENT_REASON = 'duplicate_payment';

export const EXPIRED_REFUND_REASON = REFUND_REASON_BY_ORDER_STATUS[OrderStatus.Expired];

export const CANCELED_REFUND_REASON = REFUND_REASON_BY_ORDER_STATUS[OrderStatus.Canceled];

export const RACE_REPEATS = 5;

export const REPLICA_ROW_COUNT = PAYMENT_RECONCILIATION_BATCH_SIZE + PAYMENT_RECONCILIATION_BATCH_SIZE / 2;

export const POSTPONE_SECONDS = 3_600;

export const REPLICA_MESSAGE_SUBJECT = 'Replica race';

export const REPLICA_MESSAGE_BODY = '<p>Replica race</p>';

export const REPLICA_MESSAGE_KEY_PREFIX = 'test:replica-race:';
