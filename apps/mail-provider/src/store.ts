import { randomBytes } from 'node:crypto';

import { config } from './config.ts';

export interface Mail {
  id: string;
  idempotencyKey: string;
  to: string;
  subject: string;
  html: string;
  file: string;
  acceptedAt: Date;
}

export interface RequestLogEntry {
  at: Date;
  idempotencyKey: string;
  to: string;
  subject: string;
  result: string;
  mailId: string | null;
}

export const mails = new Map<string, Mail>();
export const requestLog: RequestLogEntry[] = [];

const mailIdByIdempotencyKey = new Map<string, string>();

export function newId(): string {
  return `mail_${randomBytes(12).toString('hex')}`;
}

export function findMailByIdempotencyKey(key: string): Mail | undefined {
  const id = mailIdByIdempotencyKey.get(key);

  return id === undefined ? undefined : mails.get(id);
}

export function rememberMail(mail: Mail): void {
  mails.set(mail.id, mail);
  mailIdByIdempotencyKey.set(mail.idempotencyKey, mail.id);
}

export function logRequest(entry: RequestLogEntry): void {
  requestLog.unshift(entry);
  requestLog.length = Math.min(requestLog.length, config.requestLogSize);
}

export function mailJson(mail: Mail): Record<string, unknown> {
  return {
    id: mail.id,
    object: 'message',
    status: 'accepted',
    to: mail.to,
    created: Math.floor(mail.acceptedAt.getTime() / 1000),
  };
}
