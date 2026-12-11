import type { MESSAGE_FAILURE_REASONS } from '#common/constants/message-failure-reasons.js';

export type MessageFailureReason = (typeof MESSAGE_FAILURE_REASONS)[number];
