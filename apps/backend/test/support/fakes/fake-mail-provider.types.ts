import type { FakeSendFailure } from './fake-mail-provider.constants.js';

export type FakeSendFailure = (typeof FakeSendFailure)[keyof typeof FakeSendFailure];

export interface FakeMail {
  id: string;
  idempotencyKey: string;
  to: string;
  subject: string;
  html: string;
}
