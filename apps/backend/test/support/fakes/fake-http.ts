import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { HttpStatus } from '@nestjs/common';

import { FAKE_PROVIDER_HOST, JSON_CONTENT_TYPE } from './fake-payment-provider.constants.js';

export async function startFakeServer(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, FAKE_PROVIDER_HOST, resolve));

  const address = server.address() as AddressInfo;

  return `http://${FAKE_PROVIDER_HOST}:${address.port}`;
}

export async function stopFakeServer(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}

export async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }

  const text = Buffer.concat(chunks).toString('utf8');

  return text === '' ? {} : (JSON.parse(text) as Record<string, unknown>);
}

export function sendJson(response: ServerResponse, status: HttpStatus, body: unknown): void {
  response.writeHead(status, { 'content-type': JSON_CONTENT_TYPE });
  response.end(JSON.stringify(body));
}

export function sendError(response: ServerResponse, status: HttpStatus, code: string, message: string): void {
  sendJson(response, status, { error: { code, message } });
}
