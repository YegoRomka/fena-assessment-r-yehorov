export interface OutgoingMail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
}

export type MailSendResult = { ok: true } | { ok: false; permanent: boolean; error: string };

export abstract class MailProvider {
  abstract sendMail(mail: OutgoingMail): Promise<MailSendResult>;
}
