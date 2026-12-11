import type { RESOURCES } from '#common/i18n/resources.ts';

export type PaymentProviderKey = keyof (typeof RESOURCES)['en']['payment-providers']['name'];
export type PaymentStatusKey = 'pending' | 'succeeded' | 'failed' | 'canceled';
export type RefundStatusKey = 'pending' | 'succeeded' | 'failed';
export type FailureReasonKey = 'card_declined' | 'provider_unavailable' | 'refund_declined' | 'other';
