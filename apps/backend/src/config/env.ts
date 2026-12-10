import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { findRepoRoot } from './repo-root.js';

export function loadEnvFile(): void {
  const envFilePath = join(findRepoRoot(), '.env');

  if (existsSync(envFilePath)) {
    process.loadEnvFile(envFilePath);
  }
}

export function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }

  return value;
}
