import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateRefundsTable1796913256000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE refunds ADD COLUMN next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now()`);
    await queryRunner.query(
      `CREATE INDEX refunds_due_for_sending ON refunds (next_attempt_at) WHERE status = 1 AND provider_refund_id IS NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX refunds_due_for_sending`);
    await queryRunner.query(`ALTER TABLE refunds DROP COLUMN next_attempt_at`);
  }
}
