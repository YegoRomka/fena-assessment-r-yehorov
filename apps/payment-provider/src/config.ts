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

const port = Number(process.env.PAYMENT_PROVIDER_PORT ?? 4000);

export const config = {
  port,
  publicUrl: process.env.PAYMENT_PROVIDER_PUBLIC_URL ?? `http://localhost:${port}`,
  apiKey: process.env.PAYMENT_PROVIDER_API_KEY ?? 'sk_test_mock',
  webhookUrl: process.env.PAYMENT_PROVIDER_WEBHOOK_URL ?? 'http://localhost:3000/api/payments/webhook',
  webhookSecret: process.env.PAYMENT_PROVIDER_WEBHOOK_SECRET ?? 'whsec_mock',
  refundDelayMs: 5_000,
};

export const behaviour = {
  dropWebhooks: false,
  createFailure: 'none' as CreateFailure,
  cancelFails: false,
  refundOutcome: 'succeed' as RefundOutcome,
};
