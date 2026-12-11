import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import { ErrorCode, PaymentStatus, RefundStatus } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';
import type { MockPaymentProviderConfig } from '#config/payments.js';

import { PaymentProviderRejectedError, PaymentProviderUnavailableError } from './payment-provider.errors.js';
import {
  PaymentProvider,
  type CreatePaymentInput,
  type CreateRefundInput,
  type ProviderEvent,
  type ProviderEventType,
  type ProviderPayment,
  type ProviderRefund,
  type WebhookRequest,
} from './payment-provider.js';

type JsonObject = Record<string, unknown>;

const SIGNATURE_HEADER = 'x-mock-signature';

const PAYMENT_STATUS_BY_NAME: Record<string, PaymentStatus> = {
  pending: PaymentStatus.Pending,
  succeeded: PaymentStatus.Succeeded,
  failed: PaymentStatus.Failed,
  canceled: PaymentStatus.Canceled,
};

const REFUND_STATUS_BY_NAME: Record<string, RefundStatus> = {
  pending: RefundStatus.Pending,
  succeeded: RefundStatus.Succeeded,
  failed: RefundStatus.Failed,
};

const SUPPORTED_EVENT_TYPES: readonly ProviderEventType[] = [
  'payment.succeeded',
  'payment.failed',
  'payment.canceled',
  'refund.succeeded',
  'refund.failed',
];

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(json: JsonObject, field: string): string {
  const value = json[field];

  if (typeof value !== 'string' || value === '') {
    throw new Error(`Mock provider response: ${field} must be a non-empty string`);
  }

  return value;
}

function readNullableString(json: JsonObject, field: string): string | null {
  const value = json[field];

  return value === null || value === undefined ? null : readString(json, field);
}

function readInteger(json: JsonObject, field: string): number {
  const value = json[field];

  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new Error(`Mock provider response: ${field} must be an integer`);
  }

  return value;
}

function readStatus<T>(statusByName: Record<string, T>, json: JsonObject): T {
  const value = statusByName[readString(json, 'status')];

  if (value === undefined) {
    throw new Error(`Mock provider response: unknown status ${String(json.status)}`);
  }

  return value;
}

function toProviderPayment(json: JsonObject): ProviderPayment {
  return {
    id: readString(json, 'id'),
    merchantReference: readString(json, 'merchant_reference'),
    status: readStatus(PAYMENT_STATUS_BY_NAME, json),
    amountMinor: readInteger(json, 'amount_minor'),
    currency: readString(json, 'currency'),
    checkoutUrl: readNullableString(json, 'checkout_url'),
    failureReason: readNullableString(json, 'failure_reason'),
  };
}

function toProviderRefund(json: JsonObject): ProviderRefund {
  return {
    id: readString(json, 'id'),
    merchantReference: readString(json, 'merchant_reference'),
    providerPaymentId: readString(json, 'payment_id'),
    status: readStatus(REFUND_STATUS_BY_NAME, json),
    failureReason: readNullableString(json, 'failure_reason'),
  };
}

function getInvalidSignatureError(message: string): DomainError {
  return new DomainError(ErrorCode.InvalidWebhookSignature, message);
}

export class MockPaymentProvider extends PaymentProvider {
  constructor(
    readonly name: string,
    private readonly config: MockPaymentProviderConfig,
  ) {
    super();
  }

  async checkHealth(): Promise<void> {
    await this.sendProviderRequest('GET', '/v1/health', { timeoutMs: this.config.healthCheckTimeoutMs });
  }

  async createPayment(input: CreatePaymentInput): Promise<ProviderPayment> {
    const responseBody = await this.sendProviderRequest('POST', '/v1/payments', {
      idempotencyKey: input.paymentId,
      body: {
        amount_minor: input.amountMinor,
        currency: input.currency,
        merchant_reference: input.paymentId,
        return_url: input.returnUrl,
      },
    });

    return toProviderPayment(responseBody);
  }

  async getPayment(providerPaymentId: string): Promise<ProviderPayment> {
    return toProviderPayment(
      await this.sendProviderRequest('GET', `/v1/payments/${encodeURIComponent(providerPaymentId)}`),
    );
  }

  async cancelPayment(providerPaymentId: string): Promise<ProviderPayment> {
    return toProviderPayment(
      await this.sendProviderRequest('POST', `/v1/payments/${encodeURIComponent(providerPaymentId)}/cancel`),
    );
  }

  async createRefund(input: CreateRefundInput): Promise<ProviderRefund> {
    const responseBody = await this.sendProviderRequest('POST', '/v1/refunds', {
      idempotencyKey: input.refundId,
      body: { payment_id: input.providerPaymentId, merchant_reference: input.refundId },
    });

    return toProviderRefund(responseBody);
  }

  async getRefund(providerRefundId: string): Promise<ProviderRefund> {
    return toProviderRefund(
      await this.sendProviderRequest('GET', `/v1/refunds/${encodeURIComponent(providerRefundId)}`),
    );
  }

  parseWebhookEvent(request: WebhookRequest): ProviderEvent | null {
    this.verifyWebhookSignature(request);

    let webhookBody: unknown;

    try {
      webhookBody = JSON.parse(request.rawBody.toString('utf8'));
    } catch {
      throw new DomainError(ErrorCode.ValidationFailed, 'Webhook body is not valid JSON');
    }

    if (!isJsonObject(webhookBody) || !isJsonObject(webhookBody.data)) {
      throw new DomainError(ErrorCode.ValidationFailed, 'Webhook body has no data object');
    }

    const eventType = SUPPORTED_EVENT_TYPES.find((candidate) => candidate === webhookBody.type);

    if (eventType === undefined) {
      return null;
    }

    const eventBase = { eventId: readString(webhookBody, 'id'), type: eventType, payload: webhookBody };

    return eventType.startsWith('payment.')
      ? { ...eventBase, object: 'payment', payment: toProviderPayment(webhookBody.data) }
      : { ...eventBase, object: 'refund', refund: toProviderRefund(webhookBody.data) };
  }

  private verifyWebhookSignature({ rawBody, headers }: WebhookRequest): void {
    const signatureHeader = headers[SIGNATURE_HEADER];

    if (typeof signatureHeader !== 'string') {
      throw getInvalidSignatureError('Webhook signature is missing');
    }

    const signatureParts = new Map(signatureHeader.split(',').map((part) => part.split('=', 2) as [string, string]));
    const timestamp = Number(signatureParts.get('t'));
    const signature = signatureParts.get('v1');

    if (!Number.isSafeInteger(timestamp) || signature === undefined) {
      throw getInvalidSignatureError('Webhook signature is malformed');
    }

    const signatureAgeSeconds = Math.abs(Date.now() / 1000 - timestamp);

    if (signatureAgeSeconds > this.config.signatureToleranceSeconds) {
      throw getInvalidSignatureError('Webhook signature is too old');
    }

    const expectedSignature = createHmac('sha256', this.config.webhookSecret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest();
    const receivedSignature = Buffer.from(signature, 'hex');

    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      throw getInvalidSignatureError('Webhook signature does not match');
    }
  }

  private async sendProviderRequest(
    method: 'GET' | 'POST',
    path: string,
    options: { idempotencyKey?: string; body?: JsonObject; timeoutMs?: number } = {},
  ): Promise<JsonObject> {
    const headers: Record<string, string> = { authorization: `Bearer ${this.config.apiKey}` };

    if (options.idempotencyKey !== undefined) {
      headers['idempotency-key'] = options.idempotencyKey;
    }

    if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    let response: Response;
    let responseBody: unknown;

    try {
      response = await fetch(new URL(path, this.config.baseUrl), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(options.timeoutMs ?? this.config.timeoutMs),
      });
      responseBody = await response.json();
    } catch (error) {
      throw new PaymentProviderUnavailableError(`${this.name}: ${method} ${path} failed`, { cause: error });
    }

    const responseStatus = response.status as HttpStatus;

    if (responseStatus >= HttpStatus.INTERNAL_SERVER_ERROR || responseStatus === HttpStatus.TOO_MANY_REQUESTS) {
      throw new PaymentProviderUnavailableError(`${this.name}: ${method} ${path} answered ${responseStatus}`);
    }

    if (!response.ok) {
      const errorBody = isJsonObject(responseBody) && isJsonObject(responseBody.error) ? responseBody.error : {};

      throw new PaymentProviderRejectedError(
        responseStatus,
        typeof errorBody.code === 'string' ? errorBody.code : 'unknown',
        typeof errorBody.message === 'string' ? errorBody.message : `${method} ${path} answered ${responseStatus}`,
      );
    }

    if (!isJsonObject(responseBody)) {
      throw new Error(`${this.name}: ${method} ${path} answered with a non-object body`);
    }

    return responseBody;
  }
}
