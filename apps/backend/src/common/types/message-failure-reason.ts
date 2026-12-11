import type { MESSAGE_FAILURE_REASON } from '#common/constants/message-failure-reasons.js';

export type MessageFailureReason = (typeof MESSAGE_FAILURE_REASON)[keyof typeof MESSAGE_FAILURE_REASON];
