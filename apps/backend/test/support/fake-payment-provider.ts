import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HttpStatus } from '@nestjs/common';

import {
  FAKE_CANCEL_PATH_SUFFIX,
  FAKE_CHECKOUT_BASE_URL,
  FAKE_PAYMENT_ID_PREFIX,
  FAKE_PAYMENT_OBJECT,
  FAKE_PAYMENT_PATH_PATTERN,
  FAKE_PAYMENTS_PATH,
  FAKE_PROVIDER_HOST,
  FakeCreateFailure,
  FakePaymentStatus,
  FakeProviderErrorCode,
  IDEMPOTENCY_KEY_HEADER,
  JSON_CONTENT_TYPE,
} from './fake-payment-provider.constants.js';
import type {
  BeforeCreateResponseHook,
  FakeCreateFailure as FakeCreateFailureValue,
  FakePayment,
  FakePaymentStatus as FakePaymentStatusValue,
} from './fake-payment-provider.types.js';

export function toPaymentJson(payment: FakePayment): Record<string, unknown> {
  return {
    id: payment.id,
    object: FAKE_PAYMENT_OBJECT,
    status: payment.status,
    amount_minor: payment.amountMinor,
    currency: payment.currency,
    merchant_reference: payment.merchantReference,
    checkout_url: payment.status === FakePaymentStatus.Pending ? `${FAKE_CHECKOUT_BASE_URL}/${payment.id}` : null,
    failure_reason: payment.failureReason,
  };
}

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }

  const text = Buffer.concat(chunks).toString('utf8');

  return text === '' ? {} : (JSON.parse(text) as Record<string, unknown>);
}

function sendJson(response: ServerResponse, status: HttpStatus, body: unknown): void {
  response.writeHead(status, { 'content-type': JSON_CONTENT_TYPE });
  response.end(JSON.stringify(body));
}

function sendError(response: ServerResponse, status: HttpStatus, code: string, message: string): void {
  sendJson(response, status, { error: { code, message } });
}

export class FakePaymentProvider {
  readonly payments = new Map<string, FakePayment>();
  beforeCreateResponse: BeforeCreateResponseHook | null = null;
  createFailure: FakeCreateFailureValue = FakeCreateFailure.None;
  cancelFails = false;
  private readonly paymentIdsByIdempotencyKey = new Map<string, string>();
  private readonly server: Server;

  constructor(readonly name: string) {
    this.server = createServer((request, response) => {
      this.handleRequest(request, response).catch((error: unknown) => {
        sendError(response, HttpStatus.INTERNAL_SERVER_ERROR, FakeProviderErrorCode.FakeFailure, String(error));
      });
    });
  }

  async start(): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(0, FAKE_PROVIDER_HOST, resolve));

    const address = this.server.address() as AddressInfo;

    return `http://${FAKE_PROVIDER_HOST}:${address.port}`;
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>((resolve, reject) => this.server.close((error) => (error ? reject(error) : resolve())));
  }

  reset(): void {
    this.payments.clear();
    this.paymentIdsByIdempotencyKey.clear();
    this.beforeCreateResponse = null;
    this.createFailure = FakeCreateFailure.None;
    this.cancelFails = false;
  }

  addPayment(idempotencyKey: string, payment: Omit<FakePayment, 'id'>): FakePayment {
    const storedPayment: FakePayment = { ...payment, id: `${FAKE_PAYMENT_ID_PREFIX}${randomUUID()}` };

    this.payments.set(storedPayment.id, storedPayment);
    this.paymentIdsByIdempotencyKey.set(idempotencyKey, storedPayment.id);

    return storedPayment;
  }

  findPaymentsByReference(merchantReference: string): FakePayment[] {
    return [...this.payments.values()].filter((payment) => payment.merchantReference === merchantReference);
  }

  getPaymentByReference(merchantReference: string): FakePayment {
    const [payment] = this.findPaymentsByReference(merchantReference);

    if (!payment) {
      throw new Error(`${this.name}: no payment for merchant reference ${merchantReference}`);
    }

    return payment;
  }

  completePayment(
    merchantReference: string,
    status: FakePaymentStatusValue,
    failureReason: string | null = null,
  ): void {
    const payment = this.getPaymentByReference(merchantReference);

    payment.status = status;
    payment.failureReason = failureReason;
  }

  private async handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const { pathname } = new URL(request.url ?? '/', `http://${FAKE_PROVIDER_HOST}`);
    const body = await readJsonBody(request);

    if (request.method === 'POST' && pathname === FAKE_PAYMENTS_PATH) {
      await this.createPayment(request, response, body);

      return;
    }

    const paymentMatch = FAKE_PAYMENT_PATH_PATTERN.exec(pathname);
    const payment = paymentMatch ? this.payments.get(decodeURIComponent(paymentMatch[1])) : undefined;

    if (!payment) {
      sendError(response, HttpStatus.NOT_FOUND, FakeProviderErrorCode.ResourceMissing, `No payment: ${pathname}`);

      return;
    }

    if (request.method === 'POST' && paymentMatch?.[2] === FAKE_CANCEL_PATH_SUFFIX) {
      this.cancelPayment(response, payment);

      return;
    }

    sendJson(response, HttpStatus.OK, toPaymentJson(payment));
  }

  private cancelPayment(response: ServerResponse, payment: FakePayment): void {
    if (this.cancelFails) {
      sendError(response, HttpStatus.SERVICE_UNAVAILABLE, FakeProviderErrorCode.ProviderUnavailable, 'Cancel fails');

      return;
    }

    if (payment.status === FakePaymentStatus.Pending) {
      payment.status = FakePaymentStatus.Canceled;
    }

    if (payment.status !== FakePaymentStatus.Canceled) {
      sendError(
        response,
        HttpStatus.CONFLICT,
        FakeProviderErrorCode.PaymentNotCancelable,
        `Payment is already ${payment.status}`,
      );

      return;
    }

    sendJson(response, HttpStatus.OK, toPaymentJson(payment));
  }

  private async createPayment(
    request: IncomingMessage,
    response: ServerResponse,
    body: Record<string, unknown>,
  ): Promise<void> {
    if (this.createFailure === FakeCreateFailure.Error) {
      sendError(response, HttpStatus.SERVICE_UNAVAILABLE, FakeProviderErrorCode.ProviderUnavailable, 'Create fails');

      return;
    }

    const idempotencyKey = String(request.headers[IDEMPOTENCY_KEY_HEADER]);
    const existingId = this.paymentIdsByIdempotencyKey.get(idempotencyKey);
    const payment = existingId
      ? (this.payments.get(existingId) as FakePayment)
      : this.addPayment(idempotencyKey, {
          status: FakePaymentStatus.Pending,
          amountMinor: Number(body.amount_minor),
          currency: String(body.currency),
          merchantReference: String(body.merchant_reference),
          failureReason: null,
        });

    if (this.createFailure === FakeCreateFailure.LostResponse) {
      response.destroy();

      return;
    }

    const responseBody = toPaymentJson(payment);

    await this.beforeCreateResponse?.(payment);
    sendJson(response, HttpStatus.OK, responseBody);
  }
}
