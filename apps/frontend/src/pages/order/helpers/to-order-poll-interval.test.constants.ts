import { NEW_ORDER_POLL_MS, PENDING_POLL_MS } from '../order.constants.ts';
import { NOW } from '../order.test.constants.ts';

export const FAR_EXPIRES_AT = new Date(NOW + NEW_ORDER_POLL_MS * 30).toISOString();

export const NEAR_EXPIRY_MS = 5_000;

export const NEAR_EXPIRES_AT = new Date(NOW + NEAR_EXPIRY_MS).toISOString();

export const VERY_NEAR_EXPIRES_AT = new Date(NOW + PENDING_POLL_MS / 2).toISOString();

export const PAST_EXPIRES_AT = new Date(NOW - NEAR_EXPIRY_MS).toISOString();
