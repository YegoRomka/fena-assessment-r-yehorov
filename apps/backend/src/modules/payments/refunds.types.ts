import type { ProviderRefund } from './providers/payment-provider.js';

export type ProviderRefundResult = Pick<ProviderRefund, 'status' | 'failureReason'> & { id: string | null };
