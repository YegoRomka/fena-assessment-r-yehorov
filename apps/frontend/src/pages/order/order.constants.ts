import type { MessageFailureReason } from './order.types.ts';

export const PAYMENT_ID_PARAM = 'payment_id';
export const PENDING_POLL_MS = 2_000;
export const NEW_ORDER_POLL_MS = 10_000;
export const COUNTDOWN_TICK_MS = 1_000;

export const MESSAGE_FAILURE_REASON_PRIORITY: readonly MessageFailureReason[] = [
  'recipient_rejected',
  'provider_unavailable',
  'internal',
];

export const DEFAULT_MESSAGE_FAILURE_REASON: MessageFailureReason = 'internal';
