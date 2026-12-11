import type { ProviderRefund } from '#modules/payments/providers/payment-provider.js';

export type ProviderRefundResult = Pick<ProviderRefund, 'status' | 'failureReason'> & { id: string | null };

export interface InsertedRefundRow {
  id: string;
}
