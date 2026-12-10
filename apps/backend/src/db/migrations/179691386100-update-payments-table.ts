import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatePaymentsTable1796913861000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE payments ADD COLUMN next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now()`);
    await queryRunner.query(`CREATE INDEX payments_due_for_check ON payments (next_attempt_at) WHERE status = 1`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX payments_due_for_check`);
    await queryRunner.query(`ALTER TABLE payments DROP COLUMN next_attempt_at`);
  }
}
