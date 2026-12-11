import { createHmac, randomUUID } from 'node:crypto';

import { MS_PER_SECOND } from '#common/constants/time.js';
import { SIGNATURE_HEADER } from '#modules/payments/providers/mock-payment.constants.js';

import { FAKE_WEBHOOK_SECRET } from '../app/test-app.constants.js';
import { JSON_CONTENT_TYPE } from '../fakes/fake-payment-provider.constants.js';
import { toPaymentJson, toRefundJson } from '../fakes/fake-payment-provider.js';
import type { FakePayment, FakeRefund } from '../fakes/fake-payment-provider.types.js';
import { FAKE_EVENT_ID_PREFIX, SIGNATURE_ALGORITHM, SIGNATURE_ENCODING } from './payment-webhooks.constants.js';

export function toUnixSeconds(date: Date): number {
  return Math.floor(date.getTime() / MS_PER_SECOND);
}

export function signWebhookBody(body: string, secret: string, timestamp = toUnixSeconds(new Date())): string {
  const signature = createHmac(SIGNATURE_ALGORITHM, secret).update(`${timestamp}.${body}`).digest(SIGNATURE_ENCODING);

  return `t=${timestamp},v1=${signature}`;
}

function buildEventBody(type: string, data: Record<string, unknown>, eventId: string): string {
  return JSON.stringify({ id: eventId, type, data });
}

export function buildPaymentEventBody(
  type: string,
  payment: FakePayment,
  eventId = `${FAKE_EVENT_ID_PREFIX}${randomUUID()}`,
): string {
  return buildEventBody(type, toPaymentJson(payment), eventId);
}

export function buildRefundEventBody(
  type: string,
  refund: FakeRefund,
  eventId = `${FAKE_EVENT_ID_PREFIX}${randomUUID()}`,
): string {
  return buildEventBody(type, toRefundJson(refund), eventId);
}

export function postWebhook(
  baseUrl: string,
  providerName: string,
  body: string,
  signature: string | null,
): Promise<Response> {
  const headers: Record<string, string> = { 'content-type': JSON_CONTENT_TYPE };

  if (signature !== null) {
    headers[SIGNATURE_HEADER] = signature;
  }

  return fetch(`${baseUrl}/payments/webhooks/${providerName}`, { method: 'POST', headers, body });
}

export function postSignedWebhook(baseUrl: string, providerName: string, body: string): Promise<Response> {
  return postWebhook(baseUrl, providerName, body, signWebhookBody(body, FAKE_WEBHOOK_SECRET));
}

export function sendSignedPaymentEvent(
  baseUrl: string,
  providerName: string,
  type: string,
  payment: FakePayment,
): Promise<Response> {
  return postSignedWebhook(baseUrl, providerName, buildPaymentEventBody(type, payment));
}
