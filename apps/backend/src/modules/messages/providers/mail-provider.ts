import type { MessageFailureReason } from '#common/types/message-failure-reason.js';

export interface OutgoingMail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
}

export type MailSendResult =
  { ok: true } | { ok: false; permanent: boolean; reason: MessageFailureReason; error: string };

export abstract class MailProvider {
  abstract sendMail(mail: OutgoingMail): Promise<MailSendResult>;
}
