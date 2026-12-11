import { NOW } from '../order.test.constants.ts';

export const WINDOW_OFFSET_MS = 1;

export const EXPIRES_AT_NOW = new Date(NOW).toISOString();

export const EXPIRES_AT_LATER = new Date(NOW + WINDOW_OFFSET_MS).toISOString();

export const EXPIRES_AT_EARLIER = new Date(NOW - WINDOW_OFFSET_MS).toISOString();
