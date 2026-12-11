import type { IncomingHttpHeaders } from 'node:http';
import type { PaymentStatus, RefundStatus } from '@orders/shared';

export interface CreatePaymentInput {
  paymentId: string;
  amountMinor: number;
  currency: string;
  returnUrl: string;
}

export interface ProviderPayment {
  id: string;
  merchantReference: string;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  checkoutUrl: string | null;
  failureReason: string | null;
}

export interface CreateRefundInput {
  refundId: string;
  providerPaymentId: string;
}

export interface ProviderRefund {
  id: string;
  merchantReference: string;
  providerPaymentId: string;
  status: RefundStatus;
  failureReason: string | null;
}

export type ProviderEventType =
  'payment.succeeded' | 'payment.failed' | 'payment.canceled' | 'refund.succeeded' | 'refund.failed';

interface ProviderEventBase {
  eventId: string;
  type: ProviderEventType;
  payload: Record<string, unknown>;
}

export type ProviderEvent =
  | (ProviderEventBase & { object: 'payment'; payment: ProviderPayment })
  | (ProviderEventBase & { object: 'refund'; refund: ProviderRefund });

export interface WebhookRequest {
  rawBody: Buffer;
  headers: IncomingHttpHeaders;
}

export abstract class PaymentProvider {
  abstract readonly name: string;

  abstract checkHealth(): Promise<void>;

  abstract createPayment(input: CreatePaymentInput): Promise<ProviderPayment>;

  abstract getPayment(providerPaymentId: string): Promise<ProviderPayment>;

  abstract cancelPayment(providerPaymentId: string): Promise<ProviderPayment>;

  abstract createRefund(input: CreateRefundInput): Promise<ProviderRefund>;

  abstract getRefund(providerRefundId: string): Promise<ProviderRefund>;

  abstract parseWebhookEvent(request: WebhookRequest): ProviderEvent | null;
}
