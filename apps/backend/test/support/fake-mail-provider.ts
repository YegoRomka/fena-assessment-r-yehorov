import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { HttpStatus } from '@nestjs/common';

import { readJsonBody, sendError, sendJson, startFakeServer, stopFakeServer } from './fake-http.js';
import {
  FAKE_MAIL_ID_PREFIX,
  FAKE_MESSAGES_PATH,
  FakeMailErrorCode,
  FakeSendFailure,
} from './fake-mail-provider.constants.js';
import type { FakeMail, FakeSendFailure as FakeSendFailureValue } from './fake-mail-provider.types.js';
import { FAKE_PROVIDER_HOST, IDEMPOTENCY_KEY_HEADER } from './fake-payment-provider.constants.js';

export class FakeMailProvider {
  readonly mails: FakeMail[] = [];
  sendFailure: FakeSendFailureValue = FakeSendFailure.None;
  private readonly server: Server;

  constructor() {
    this.server = createServer((request, response) => {
      this.handleRequest(request, response).catch((error: unknown) => {
        sendError(response, HttpStatus.INTERNAL_SERVER_ERROR, FakeMailErrorCode.TemporarilyUnavailable, String(error));
      });
    });
  }

  start(): Promise<string> {
    return startFakeServer(this.server);
  }

  stop(): Promise<void> {
    return stopFakeServer(this.server);
  }

  reset(): void {
    this.mails.length = 0;
    this.sendFailure = FakeSendFailure.None;
  }

  findMailsByKey(idempotencyKey: string): FakeMail[] {
    return this.mails.filter((mail) => mail.idempotencyKey === idempotencyKey);
  }

  private async handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const { pathname } = new URL(request.url ?? '/', `http://${FAKE_PROVIDER_HOST}`);
    const body = await readJsonBody(request);

    if (request.method !== 'POST' || pathname !== FAKE_MESSAGES_PATH) {
      sendError(response, HttpStatus.NOT_FOUND, FakeMailErrorCode.NotFound, `No route: ${pathname}`);

      return;
    }

    if (this.sendFailure === FakeSendFailure.Temporary) {
      sendError(response, HttpStatus.SERVICE_UNAVAILABLE, FakeMailErrorCode.TemporarilyUnavailable, 'Send fails');

      return;
    }

    if (this.sendFailure === FakeSendFailure.Permanent) {
      sendError(response, HttpStatus.UNPROCESSABLE_ENTITY, FakeMailErrorCode.InvalidRecipient, 'Recipient rejected');

      return;
    }

    if (this.sendFailure === FakeSendFailure.Rejected) {
      sendError(response, HttpStatus.BAD_REQUEST, FakeMailErrorCode.BadRequest, 'Request rejected');

      return;
    }

    const idempotencyKey = String(request.headers[IDEMPOTENCY_KEY_HEADER]);
    const mail = this.findMailsByKey(idempotencyKey)[0] ?? this.acceptMail(idempotencyKey, body);

    if (this.sendFailure === FakeSendFailure.LostResponse) {
      response.destroy();

      return;
    }

    sendJson(response, HttpStatus.OK, mail);
  }

  private acceptMail(idempotencyKey: string, body: Record<string, unknown>): FakeMail {
    const mail: FakeMail = {
      id: `${FAKE_MAIL_ID_PREFIX}${randomUUID()}`,
      idempotencyKey,
      to: String(body.to),
      subject: String(body.subject),
      html: String(body.html),
    };

    this.mails.push(mail);

    return mail;
  }
}
