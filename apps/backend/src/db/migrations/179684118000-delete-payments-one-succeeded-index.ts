import type { MigrationInterface, QueryRunner } from 'typeorm';

export class DeletePaymentsOneSucceededIndex1796841180000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX payments_one_succeeded`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE UNIQUE INDEX payments_one_succeeded ON payments (order_id) WHERE status = 2`);
  }
}
