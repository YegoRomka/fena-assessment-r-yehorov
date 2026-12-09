-- Queue of the messages module (ADR 0006). Independent of orders: content is rendered by the calling module.

CREATE TABLE message_status (
  id   SMALLINT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

INSERT INTO message_status (id, name) VALUES
  (1, 'pending'),
  (2, 'sent'), -- accepted by the email provider, not confirmed as delivered to the mailbox
  (3, 'failed');

CREATE TABLE messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(100) NOT NULL UNIQUE, -- deterministic, for example order:{id}:paid
  recipient       VARCHAR(255) NOT NULL,
  subject         TEXT NOT NULL,
  body            TEXT NOT NULL, -- rendered HTML
  status          SMALLINT NOT NULL REFERENCES message_status(id),
  attempts        INT NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at         TIMESTAMPTZ
);

CREATE INDEX messages_due ON messages (next_attempt_at) WHERE status = 1;
