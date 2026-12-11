import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import {
  behaviour,
  config,
  CREATE_FAILURES,
  REFUND_OUTCOMES,
  type CreateFailure,
  type RefundOutcome,
} from './config.ts';
import { HttpError, readBody, redirect, sendHtml, sendJson, type Body } from './http.ts';
import {
  cancelPayment,
  completeCheckout,
  createPayment,
  createRefund,
  getPayment,
  getRefund,
  type CheckoutAction,
} from './operations.ts';
import { adminPage, checkoutPage } from './pages.ts';
import { paymentJson, refundJson } from './store.ts';
import { resend } from './webhooks.ts';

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

const CHECKOUT_ACTIONS: readonly CheckoutAction[] = ['succeed', 'fail', 'cancel'];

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

const routes: Route[] = [
  {
    method: 'GET',
    path: /^\/v1\/health$/,
    api: true,
    handle: ({ res }) => sendJson(res, 200, { status: 'ok' }),
  },
  {
    method: 'POST',
    path: /^\/v1\/payments$/,
    api: true,
    handle: async ({ req, res }) => {
      const key = idempotencyKey(req);
      const body: Body = await readBody(req);
      if (behaviour.createFailure === 'error') {
        throw new HttpError(500, 'provider_error', 'Simulated provider error');
      }

      const payment = createPayment(body, key);
      if (behaviour.createFailure === 'lost_response') {
        res.destroy();

        return;
      }

      sendJson(res, 200, paymentJson(payment));
    },
  },
  {
    method: 'GET',
    path: /^\/v1\/payments\/([\w-]+)$/,
    api: true,
    handle: ({ res, params }) => sendJson(res, 200, paymentJson(getPayment(params[0]))),
  },
  {
    method: 'POST',
    path: /^\/v1\/payments\/([\w-]+)\/cancel$/,
    api: true,
    handle: ({ res, params }) => sendJson(res, 200, paymentJson(cancelPayment(params[0]))),
  },
  {
    method: 'POST',
    path: /^\/v1\/refunds$/,
    api: true,
    handle: async ({ req, res }) => {
      const key = idempotencyKey(req);

      sendJson(res, 200, refundJson(createRefund(await readBody(req), key)));
    },
  },
  {
    method: 'GET',
    path: /^\/v1\/refunds\/([\w-]+)$/,
    api: true,
    handle: ({ res, params }) => sendJson(res, 200, refundJson(getRefund(params[0]))),
  },
  {
    method: 'GET',
    path: /^\/checkout\/([\w-]+)$/,
    api: false,
    handle: ({ res, params }) => sendHtml(res, 200, checkoutPage(getPayment(params[0]))),
  },
  {
    method: 'POST',
    path: /^\/checkout\/([\w-]+)$/,
    api: false,
    handle: async ({ req, res, params }) => {
      const body = await readBody(req);
      const payment = completeCheckout(params[0], pick(body.action, CHECKOUT_ACTIONS, 'cancel'));
      const target = new URL(payment.returnUrl);

      target.searchParams.set('payment_id', payment.id);
      redirect(res, target.toString());
    },
  },
  {
    method: 'GET',
    path: /^\/(admin)?$/,
    api: false,
    handle: ({ res }) => sendHtml(res, 200, adminPage()),
  },
  {
    method: 'POST',
    path: /^\/admin\/config$/,
    api: false,
    handle: async ({ req, res }) => {
      const body = await readBody(req);

      behaviour.dropWebhooks = body.dropWebhooks === 'on';
      behaviour.cancelFails = body.cancelFails === 'on';
      behaviour.chargeDifferentAmount = body.chargeDifferentAmount === 'on';
      behaviour.createFailure = pick<CreateFailure>(body.createFailure, CREATE_FAILURES, 'none');
      behaviour.refundOutcome = pick<RefundOutcome>(body.refundOutcome, REFUND_OUTCOMES, 'succeed');
      redirect(res, '/admin');
    },
  },
  {
    method: 'POST',
    path: /^\/admin\/events\/([\w-]+)\/resend$/,
    api: false,
    handle: ({ res, params }) => {
      resend(params[0]);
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
  console.log(`Mock payment provider ${config.name}: ${config.publicUrl} (admin: ${config.publicUrl}/admin)`);
  console.log(`Webhooks go to ${config.webhookUrl}`);
});
