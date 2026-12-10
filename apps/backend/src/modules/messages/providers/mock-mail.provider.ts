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
      '<body style="margin:0;padding:24px;background:#f0f1ea">',
      '<div style="max-width:720px;margin:0 auto;padding:24px 32px;background:#ffffff;border:1px solid #dbe0d6;' +
        'border-radius:16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222a23">',
      `<p style="margin:0 0 16px;color:#505d53;font-size:13px">To: ${escapeHtml(mail.recipient)}</p>`,
      `<h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(mail.subject)}</h1>`,
      mail.body,
      '</div></body></html>',
    ].join('\n');

    await mkdir(this.outboxDir, { recursive: true });
    await writeFile(join(this.outboxDir, `${mail.id}.html`), mailHtml);

    return { ok: true };
  }
}
