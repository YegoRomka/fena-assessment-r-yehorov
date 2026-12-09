import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePaymentsTables1796832621004 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE payment_status (
        id   SMALLINT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE payments (
        id                  UUID PRIMARY KEY, -- generated before the provider call; used as Idempotency-Key towards the provider
        order_id            UUID NOT NULL REFERENCES orders(id),
        provider            VARCHAR(20) NOT NULL,
        provider_payment_id TEXT, -- NULL until the provider has answered
        status              SMALLINT NOT NULL REFERENCES payment_status(id),
        amount_minor        BIGINT NOT NULL,
        currency            VARCHAR(10) NOT NULL,
        failure_reason      TEXT,
        created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX payments_one_pending ON payments (order_id) WHERE status = 1`);
    await queryRunner.query(`CREATE UNIQUE INDEX payments_one_succeeded ON payments (order_id) WHERE status = 2`);
    await queryRunner.query(`CREATE UNIQUE INDEX payments_provider_id ON payments (provider, provider_payment_id)`);
    await queryRunner.query(`CREATE INDEX payments_order ON payments (order_id)`);
    await queryRunner.query(`
      CREATE TABLE refund_status (
        id   SMALLINT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE refunds (
        id                 UUID PRIMARY KEY, -- generated before the provider call; used as Idempotency-Key and merchant reference
        payment_id         UUID NOT NULL REFERENCES payments(id),
        provider_refund_id TEXT, -- NULL until the provider has answered
        status             SMALLINT NOT NULL REFERENCES refund_status(id),
        reason             VARCHAR(30) NOT NULL, -- customer_request | order_expired
        failure_reason     TEXT,
        created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX refunds_one_active ON refunds (payment_id) WHERE status IN (1, 2)`);
    await queryRunner.query(`CREATE INDEX refunds_payment ON refunds (payment_id)`);
    await queryRunner.query(`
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
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE payment_provider_events`);
    await queryRunner.query(`DROP TABLE refunds`);
    await queryRunner.query(`DROP TABLE refund_status`);
    await queryRunner.query(`DROP TABLE payments`);
    await queryRunner.query(`DROP TABLE payment_status`);
  }
}
