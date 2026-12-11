import {
  MESSAGES_RETRY_BACKOFF_FACTOR,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from '#modules/messages/jobs/message-sending.constants.js';

import { SeedCustomerEmail, SeedProductId } from '../support/seed/seed-data.constants.js';

export const CUSTOMER_EMAIL = SeedCustomerEmail.Alice;

export const ORDER_ITEMS = [{ productId: SeedProductId.Notebook, quantity: 1 }];

export const SECOND_RETRY_DELAY_SECONDS = MESSAGES_RETRY_BASE_DELAY_SECONDS * MESSAGES_RETRY_BACKOFF_FACTOR;

export const RETRY_DELAY_TOLERANCE_SECONDS = 5;

export const FAILED_ATTEMPTS_BEFORE_SUCCESS = 2;

export const DUPLICATE_MESSAGE_SUBJECT = 'Duplicate request';

export const DUPLICATE_MESSAGE_BODY = '<p>Duplicate request</p>';
