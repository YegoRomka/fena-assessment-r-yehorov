import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateRefundsDueIndex1796913861001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX refunds_due_for_sending`);
    await queryRunner.query(`CREATE INDEX refunds_due_for_check ON refunds (next_attempt_at) WHERE status = 1`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX refunds_due_for_check`);
    await queryRunner.query(
      `CREATE INDEX refunds_due_for_sending ON refunds (next_attempt_at) WHERE status = 1 AND provider_refund_id IS NULL`,
    );
  }
}
