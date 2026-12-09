import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { findRepoRoot } from './repo-root.js';

export function loadEnv(): void {
  const path = join(findRepoRoot(), '.env');
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }

  return value;
}
