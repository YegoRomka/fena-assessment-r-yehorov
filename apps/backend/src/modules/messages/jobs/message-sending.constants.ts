export const MESSAGES_POLL_INTERVAL_MS = 30_000;
export const MESSAGES_BATCH_SIZE = 10;
export const MESSAGES_LEASE_SECONDS = 120;
export const MESSAGES_MAX_ATTEMPTS = 3;
export const MESSAGES_RETRY_BASE_DELAY_SECONDS = 60;
export const MESSAGES_RETRY_BACKOFF_FACTOR = 2;
export const ABANDONED_MESSAGE_ERROR = 'The worker stopped before it stored the result of the last attempt';
