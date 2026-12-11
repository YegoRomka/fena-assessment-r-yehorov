export interface MessageRequest {
  recipient: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}
