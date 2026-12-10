import { join } from 'node:path';

import { findRepoRoot } from './repo-root.js';

export const MOCK_MAIL_FAILURE_MODES = ['none', 'temporary', 'permanent', 'random'] as const;

export type MockMailFailureMode = (typeof MOCK_MAIL_FAILURE_MODES)[number];

export interface MockMailConfig {
  outboxDir: string;
  failureMode: MockMailFailureMode;
}

function readMockMailFailureMode(): MockMailFailureMode {
  const value = process.env.MOCK_MAIL_FAILURE ?? 'none';

  if (!MOCK_MAIL_FAILURE_MODES.includes(value as MockMailFailureMode)) {
    throw new Error(`MOCK_MAIL_FAILURE must be one of ${MOCK_MAIL_FAILURE_MODES.join(', ')}`);
  }

  return value as MockMailFailureMode;
}

export function getMockMailConfig(): MockMailConfig {
  return {
    outboxDir: process.env.MAIL_OUTBOX_DIR ?? join(findRepoRoot(), 'var', 'mail'),
    failureMode: readMockMailFailureMode(),
  };
}
