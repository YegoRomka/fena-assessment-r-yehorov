import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';

import { escapeHtml } from '#common/helpers/escape-html.js';
import { getMockMailConfig } from '#config/mail.js';

import { MailProvider, type MailSendResult, type OutgoingMail } from './mail-provider.js';

@Injectable()
export class MockMailProvider extends MailProvider {
  private readonly config = getMockMailConfig();

  async sendMail(mail: OutgoingMail): Promise<MailSendResult> {
    const simulatedFailure = this.getSimulatedFailure();

    if (simulatedFailure) {
      return simulatedFailure;
    }

    const mailHtml = [
      '<!doctype html>',
      `<html><head><meta charset="utf-8"><title>${escapeHtml(mail.subject)}</title></head>`,
      `<body><p>To: ${escapeHtml(mail.recipient)}</p>${mail.body}</body></html>`,
    ].join('\n');

    await mkdir(this.config.outboxDir, { recursive: true });
    await writeFile(join(this.config.outboxDir, `${mail.id}.html`), mailHtml);

    return { ok: true };
  }

  private getSimulatedFailure(): MailSendResult | null {
    switch (this.config.failureMode) {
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
