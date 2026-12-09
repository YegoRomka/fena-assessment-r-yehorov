export interface OutgoingMail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
}

export type SendResult = { ok: true } | { ok: false; permanent: boolean; error: string };

export abstract class MailProvider {
  abstract send(mail: OutgoingMail): Promise<SendResult>;
}
