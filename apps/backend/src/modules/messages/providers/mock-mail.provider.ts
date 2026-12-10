import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';

import { escapeHtml } from '#common/helpers/escape-html.js';
import { getWorkerMailOutboxDir } from '#config/worker.js';

import { MailProvider, type MailSendResult, type OutgoingMail } from './mail-provider.js';

@Injectable()
export class MockMailProvider extends MailProvider {
  private readonly outboxDir = getWorkerMailOutboxDir();

  async sendMail(mail: OutgoingMail): Promise<MailSendResult> {
    const mailHtml = [
      '<!doctype html>',
      `<html><head><meta charset="utf-8"><title>${escapeHtml(mail.subject)}</title></head>`,
      `<body><p>To: ${escapeHtml(mail.recipient)}</p>${mail.body}</body></html>`,
    ].join('\n');

    await mkdir(this.outboxDir, { recursive: true });
    await writeFile(join(this.outboxDir, `${mail.id}.html`), mailHtml);

    return { ok: true };
  }
}
