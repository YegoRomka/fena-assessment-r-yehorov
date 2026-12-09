import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';

import { findRepoRoot } from '#config/repo-root.js';

import { MailProvider, type OutgoingMail, type SendResult } from './mail-provider.js';

const FAILURE_MODES = ['none', 'temporary', 'permanent', 'random'] as const;

type FailureMode = (typeof FAILURE_MODES)[number];

function readFailureMode(): FailureMode {
  const value = process.env.MOCK_MAIL_FAILURE ?? 'none';
  if (!FAILURE_MODES.includes(value as FailureMode)) {
    throw new Error(`MOCK_MAIL_FAILURE must be one of ${FAILURE_MODES.join(', ')}`);
  }

  return value as FailureMode;
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

@Injectable()
export class MockMailProvider extends MailProvider {
  private readonly outboxDir = process.env.MAIL_OUTBOX_DIR ?? join(findRepoRoot(), 'var', 'mail');
  private readonly failureMode = readFailureMode();

  async send(mail: OutgoingMail): Promise<SendResult> {
    const failure = this.simulatedFailure();
    if (failure) {
      return failure;
    }

    const html = [
      '<!doctype html>',
      `<html><head><meta charset="utf-8"><title>${escapeHtml(mail.subject)}</title></head>`,
      `<body><p>To: ${escapeHtml(mail.recipient)}</p>${mail.body}</body></html>`,
    ].join('\n');

    await mkdir(this.outboxDir, { recursive: true });
    await writeFile(join(this.outboxDir, `${mail.id}.html`), html);

    return { ok: true };
  }

  private simulatedFailure(): SendResult | null {
    switch (this.failureMode) {
      case 'temporary':
        return { ok: false, permanent: false, error: 'Simulated temporary failure' };
      case 'permanent':
        return { ok: false, permanent: true, error: 'Simulated permanent failure' };
      case 'random':
        return Math.random() < 0.5 ? { ok: false, permanent: false, error: 'Simulated random failure' } : null;
      case 'none':
        return null;
    }
  }
}
