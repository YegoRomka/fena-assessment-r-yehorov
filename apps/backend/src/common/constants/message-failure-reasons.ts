export const MESSAGE_FAILURE_REASON = {
  RecipientRejected: 'recipient_rejected',
  ProviderUnavailable: 'provider_unavailable',
  Internal: 'internal',
} as const;

export const MESSAGE_FAILURE_REASONS = Object.values(MESSAGE_FAILURE_REASON);
