import { mkdir, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';

import { behaviour, config, SEND_FAILURES, type SendFailure } from './config.ts';
import { HttpError, readBody, redirect, requireString, sendHtml, sendJson } from './http.ts';
import { adminPage, mailDocument } from './pages.ts';
import { findMailByIdempotencyKey, logRequest, mailJson, mails, newId, rememberMail, type Mail } from './store.ts';

interface Context {
  req: IncomingMessage;
  res: ServerResponse;
  params: string[];
}

interface Route {
  method: string;
  path: RegExp;
  api: boolean;
  handle: (context: Context) => Promise<void> | void;
}

function idempotencyKey(req: IncomingMessage): string {
  const key = req.headers['idempotency-key'];
  if (typeof key !== 'string' || key.trim() === '') {
    throw new HttpError(400, 'idempotency_key_required', 'Idempotency-Key header is required');
  }

  return key;
}

function authorize(req: IncomingMessage): void {
  if (req.headers.authorization !== `Bearer ${config.apiKey}`) {
    throw new HttpError(401, 'unauthorized', 'Invalid API key');
  }
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

async function acceptMail(key: string, to: string, subject: string, html: string): Promise<Mail> {
  const id = newId();
  const file = join(config.outboxDir, `${id}.html`);
  const mail: Mail = { id, idempotencyKey: key, to, subject, html, file, acceptedAt: new Date() };

  await mkdir(config.outboxDir, { recursive: true });
  await writeFile(file, mailDocument(mail));
  rememberMail(mail);

  return mail;
}

async function sendMessage({ req, res }: Context): Promise<void> {
  const key = idempotencyKey(req);
  const body = await readBody(req);
  const to = requireString(body, 'to');
  const subject = requireString(body, 'subject');
  const html = requireString(body, 'html');
  const logEntry = { at: new Date(), idempotencyKey: key, to, subject };

  if (behaviour.sendFailure === 'temporary') {
    logRequest({ ...logEntry, result: '503 temporarily unavailable (simulated)', mailId: null });
    throw new HttpError(503, 'temporarily_unavailable', 'Simulated temporary failure');
  }

  if (behaviour.sendFailure === 'permanent' || !to.includes('@')) {
    logRequest({ ...logEntry, result: '422 invalid recipient', mailId: null });
    throw new HttpError(422, 'invalid_recipient', `Recipient ${to} is not valid`);
  }

  const existingMail = findMailByIdempotencyKey(key);
  const mail = existingMail ?? (await acceptMail(key, to, subject, html));
  const outcome = existingMail ? 'duplicate, already accepted' : 'accepted';

  if (behaviour.sendFailure === 'lost_response') {
    logRequest({ ...logEntry, result: `${outcome}, connection closed (simulated)`, mailId: mail.id });
    res.destroy();

    return;
  }

  logRequest({ ...logEntry, result: `200 ${outcome}`, mailId: mail.id });
  sendJson(res, 200, mailJson(mail));
}

function getMail(id: string): Mail {
  const mail = mails.get(id);
  if (!mail) {
    throw new HttpError(404, 'not_found', `Message ${id} not found`);
  }

  return mail;
}

const routes: Route[] = [
  {
    method: 'GET',
    path: /^\/v1\/health$/,
    api: true,
    handle: ({ res }) => sendJson(res, 200, { status: 'ok' }),
  },
  {
    method: 'POST',
    path: /^\/v1\/messages$/,
    api: true,
    handle: sendMessage,
  },
  {
    method: 'GET',
    path: /^\/(admin)?$/,
    api: false,
    handle: ({ res }) => sendHtml(res, 200, adminPage()),
  },
  {
    method: 'GET',
    path: /^\/admin\/mails\/([\w-]+)$/,
    api: false,
    handle: ({ res, params }) => sendHtml(res, 200, mailDocument(getMail(params[0]))),
  },
  {
    method: 'POST',
    path: /^\/admin\/config$/,
    api: false,
    handle: async ({ req, res }) => {
      const body = await readBody(req);

      behaviour.sendFailure = pick<SendFailure>(body.sendFailure, SEND_FAILURES, 'none');
      redirect(res, '/admin');
    },
  },
];

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  const route = routes.find((candidate) => candidate.method === req.method && candidate.path.test(pathname));

  try {
    if (!route) {
      throw new HttpError(404, 'not_found', `No route for ${req.method} ${pathname}`);
    }

    if (route.api) {
      authorize(req);
    }

    const params = route.path.exec(pathname)?.slice(1) ?? [];

    await route.handle({ req, res, params });
  } catch (error) {
    if (res.headersSent || res.destroyed) {
      return;
    }

    if (error instanceof HttpError) {
      sendJson(res, error.status, { error: { code: error.code, message: error.message } });

      return;
    }

    console.error(error);
    sendJson(res, 500, { error: { code: 'internal_error', message: 'Internal error' } });
  } finally {
    console.log(
      `${req.method} ${pathname} ${res.destroyed && !res.headersSent ? 'connection closed' : res.statusCode}`,
    );
  }
}

createServer((req, res) => void handle(req, res)).listen(config.port, () => {
  console.log(`Mock mail provider: ${config.publicUrl} (admin: ${config.publicUrl}/admin)`);
  console.log(`Outbox: ${config.outboxDir}`);
});
