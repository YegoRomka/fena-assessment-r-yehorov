-- Payments at external providers (ADR 0004).

CREATE TABLE payment_status (
  id   SMALLINT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

INSERT INTO payment_status (id, name) VALUES
  (1, 'pending'),
  (2, 'succeeded'),
  (3, 'failed'),
  (4, 'canceled');

CREATE TABLE payments (
  id                  UUID PRIMARY KEY, -- generated before the provider call; used as Idempotency-Key towards the provider
  order_id            UUID NOT NULL REFERENCES orders(id),
  provider            VARCHAR(20) NOT NULL,
  provider_payment_id TEXT, -- NULL until the provider has answered
  status              SMALLINT NOT NULL REFERENCES payment_status(id),
  amount_minor        INT NOT NULL,
  currency            VARCHAR(10) NOT NULL,
  failure_reason      TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX payments_one_pending   ON payments (order_id) WHERE status = 1;
CREATE UNIQUE INDEX payments_one_succeeded ON payments (order_id) WHERE status = 2;
CREATE UNIQUE INDEX payments_provider_id   ON payments (provider, provider_payment_id);
CREATE INDEX        payments_order         ON payments (order_id);

CREATE TABLE refund_status (
  id   SMALLINT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

INSERT INTO refund_status (id, name) VALUES
  (1, 'pending'),
  (2, 'succeeded'),
  (3, 'failed');

CREATE TABLE refunds (
  id                 UUID PRIMARY KEY, -- generated before the provider call; used as Idempotency-Key and merchant reference
  payment_id         UUID NOT NULL REFERENCES payments(id),
  provider_refund_id TEXT, -- NULL until the provider has answered
  status             SMALLINT NOT NULL REFERENCES refund_status(id),
  reason             VARCHAR(30) NOT NULL, -- customer_request | order_expired
  failure_reason     TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX refunds_one_active ON refunds (payment_id) WHERE status IN (1, 2);
CREATE INDEX        refunds_payment    ON refunds (payment_id);

-- Log of received payment provider webhooks, payment and refund events; deduplication by provider event id (ADR 0004).
CREATE TABLE payment_provider_events (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider          VARCHAR(20) NOT NULL,
  provider_event_id TEXT NOT NULL,
  payment_id        UUID NOT NULL REFERENCES payments(id),
  refund_id         UUID REFERENCES refunds(id), -- set for refund events only
  type              VARCHAR(50) NOT NULL, -- normalized: payment.succeeded | payment.failed | payment.canceled | refund.succeeded | refund.failed
  payload           JSONB NOT NULL, -- raw webhook body
  received_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (provider, provider_event_id)
);
