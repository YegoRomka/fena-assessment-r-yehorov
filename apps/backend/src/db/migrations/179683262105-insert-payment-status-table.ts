import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InsertPaymentStatusTable1796832621005 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO payment_status (id, name) VALUES
        (1, 'pending'),
        (2, 'succeeded'),
        (3, 'failed'),
        (4, 'canceled')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM payment_status WHERE id IN (1, 2, 3, 4)`);
  }
}
