import type { Payment } from '#common/entities/payment.entity.js';
import type { WebhookRequest } from '#modules/payments/providers/payment-provider.js';

export interface ReceivedWebhook {
  rawBody: Buffer | undefined;
  headers: WebhookRequest['headers'];
}

export type AppliedPayment = Pick<Payment, 'id' | 'status'>;
