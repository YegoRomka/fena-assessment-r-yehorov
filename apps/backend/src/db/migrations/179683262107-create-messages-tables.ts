import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMessagesTables1796832621007 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE message_status (
        id   SMALLINT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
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
      )
    `);
    await queryRunner.query(`CREATE INDEX messages_due ON messages (next_attempt_at) WHERE status = 1`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE messages`);
    await queryRunner.query(`DROP TABLE message_status`);
  }
}
