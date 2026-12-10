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

export function getRequiredUrlEnv(name: string): string {
  const value = getRequiredEnv(name);

  if (!URL.canParse(value)) {
    throw new Error(`Environment variable ${name} must be a URL`);
  }

  return value.replace(/\/+$/, '');
}

export function getRequiredPortEnv(name: string): number {
  const value = getRequiredEnv(name);
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`Environment variable ${name} must be a port number`);
  }

  return port;
}

export function getOptionalBooleanEnv(name: string): boolean {
  const value = process.env[name];

  if (!value || value === 'false') {
    return false;
  }

  if (value === 'true') {
    return true;
  }

  throw new Error(`Environment variable ${name} must be true or false`);
}
