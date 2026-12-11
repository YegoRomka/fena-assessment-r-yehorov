import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

export type SendFailure = 'none' | 'temporary' | 'permanent' | 'lost_response';

export const SEND_FAILURES: readonly SendFailure[] = ['none', 'temporary', 'permanent', 'lost_response'];

function findRepoRoot(): string {
  let dir = process.cwd();
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir);
    if (parent === dir) {
      return process.cwd();
    }

    dir = parent;
  }

  return dir;
}

const repoRoot = findRepoRoot();
const envPath = join(repoRoot, '.env');
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

function getRequiredEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Environment variable ${key} is not set`);
  }

  return value;
}

const publicUrl = new URL(getRequiredEnv('MAIL_MOCK_URL'));
const outboxDir = getRequiredEnv('MAIL_MOCK_OUTBOX_DIR');

export const config = {
  port: Number(publicUrl.port || 80),
  publicUrl: publicUrl.origin,
  apiKey: getRequiredEnv('MAIL_MOCK_API_KEY'),
  outboxDir: isAbsolute(outboxDir) ? outboxDir : join(repoRoot, outboxDir),
  requestLogSize: 200,
};

export const behaviour = {
  sendFailure: 'none' as SendFailure,
};
