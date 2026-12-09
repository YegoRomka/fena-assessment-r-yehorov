import { randomBytes } from 'node:crypto';

import { config } from './config.ts';

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'canceled';
export type RefundStatus = 'pending' | 'succeeded' | 'failed';

export interface Payment {
  id: string;
  amountMinor: number;
  currency: string;
  merchantReference: string;
  returnUrl: string;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: Date;
}

export interface Refund {
  id: string;
  paymentId: string;
  amountMinor: number;
  currency: string;
  merchantReference: string;
  status: RefundStatus;
  failureReason: string | null;
  createdAt: Date;
}

export const payments = new Map<string, Payment>();
export const refunds = new Map<string, Refund>();

const idempotencyKeys = new Map<string, string>();

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(12).toString('hex')}`;
}

export function findByIdempotencyKey(scope: string, key: string): string | undefined {
  return idempotencyKeys.get(`${scope}:${key}`);
}

export function rememberIdempotencyKey(scope: string, key: string, id: string): void {
  idempotencyKeys.set(`${scope}:${key}`, id);
}

export function checkoutUrl(payment: Payment): string {
  return `${config.publicUrl}/checkout/${payment.id}`;
}

export function paymentJson(payment: Payment): Record<string, unknown> {
  return {
    id: payment.id,
    object: 'payment',
    status: payment.status,
    amount_minor: payment.amountMinor,
    currency: payment.currency,
    merchant_reference: payment.merchantReference,
    checkout_url: checkoutUrl(payment),
    failure_reason: payment.failureReason,
    created: Math.floor(payment.createdAt.getTime() / 1000),
  };
}

export function refundJson(refund: Refund): Record<string, unknown> {
  return {
    id: refund.id,
    object: 'refund',
    status: refund.status,
    payment_id: refund.paymentId,
    amount_minor: refund.amountMinor,
    currency: refund.currency,
    merchant_reference: refund.merchantReference,
    failure_reason: refund.failureReason,
    created: Math.floor(refund.createdAt.getTime() / 1000),
  };
}
