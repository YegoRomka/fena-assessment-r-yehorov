import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export type CreateFailure = 'none' | 'error' | 'lost_response';
export type RefundOutcome = 'succeed' | 'fail';

export const CREATE_FAILURES: readonly CreateFailure[] = ['none', 'error', 'lost_response'];
export const REFUND_OUTCOMES: readonly RefundOutcome[] = ['succeed', 'fail'];

function loadRepoEnv(): void {
  let dir = process.cwd();
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir);
    if (parent === dir) {
      return;
    }

    dir = parent;
  }

  const path = join(dir, '.env');
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}

loadRepoEnv();

const PROVIDER_DEFAULTS: Record<string, { url: string; apiKey: string; webhookSecret: string }> = {
  mock_a: { url: 'http://localhost:4000', apiKey: 'sk_test_a', webhookSecret: 'whsec_a' },
  mock_b: { url: 'http://localhost:4001', apiKey: 'sk_test_b', webhookSecret: 'whsec_b' },
};

const name = process.argv[2] ?? 'mock_a';
const defaults = PROVIDER_DEFAULTS[name];

if (defaults === undefined) {
  throw new Error(`Unknown provider ${name}; expected one of ${Object.keys(PROVIDER_DEFAULTS).join(', ')}`);
}

function env(key: string): string | undefined {
  return process.env[`PAYMENT_${name.toUpperCase()}_${key}`];
}

const publicUrl = new URL(env('URL') ?? defaults.url);

export const config = {
  name,
  port: Number(publicUrl.port || 80),
  publicUrl: publicUrl.origin,
  apiKey: env('API_KEY') ?? defaults.apiKey,
  webhookUrl: `http://localhost:${process.env.PORT ?? 3000}/api/payments/webhooks/${name}`,
  webhookSecret: env('WEBHOOK_SECRET') ?? defaults.webhookSecret,
  refundDelayMs: 5_000,
};

export const behaviour = {
  dropWebhooks: false,
  createFailure: 'none' as CreateFailure,
  cancelFails: false,
  refundOutcome: 'succeed' as RefundOutcome,
};
