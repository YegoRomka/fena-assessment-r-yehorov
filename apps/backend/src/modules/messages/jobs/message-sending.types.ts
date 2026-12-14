export interface DispatchSummary {
  sent: number;
  retried: number;
  failed: number;
  abandoned: number;
  stale: number;
}

export type SendOutcome = 'sent' | 'retried' | 'failed' | 'stale';

export interface LeasedMessage {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  attempts: number;
  resendCount: number;
}
