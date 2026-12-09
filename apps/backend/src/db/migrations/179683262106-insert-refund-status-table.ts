import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InsertRefundStatusTable1796832621006 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO refund_status (id, name) VALUES
        (1, 'pending'),
        (2, 'succeeded'),
        (3, 'failed')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM refund_status WHERE id IN (1, 2, 3)`);
  }
}
