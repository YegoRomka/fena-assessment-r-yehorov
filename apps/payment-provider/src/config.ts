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

const PROVIDER_NAMES = ['mock_a', 'mock_b'];

const name = process.argv[2] ?? 'mock_a';

if (!PROVIDER_NAMES.includes(name)) {
  throw new Error(`Unknown provider ${name}; expected one of ${PROVIDER_NAMES.join(', ')}`);
}

function getRequiredEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Environment variable ${key} is not set`);
  }

  return value;
}

function getProviderEnv(key: string): string {
  return getRequiredEnv(`PAYMENT_${name.toUpperCase()}_${key}`);
}

const publicUrl = new URL(getProviderEnv('URL'));
const apiUrl = getRequiredEnv('API_URL').replace(/\/+$/, '');

export const config = {
  name,
  port: Number(publicUrl.port || 80),
  publicUrl: publicUrl.origin,
  apiKey: getProviderEnv('API_KEY'),
  webhookUrl: `${apiUrl}/api/payments/webhooks/${name}`,
  webhookSecret: getProviderEnv('WEBHOOK_SECRET'),
  refundDelayMs: 5_000,
};

export const behaviour = {
  dropWebhooks: false,
  createFailure: 'none' as CreateFailure,
  cancelFails: false,
  chargeDifferentAmount: false,
  refundOutcome: 'succeed' as RefundOutcome,
};
