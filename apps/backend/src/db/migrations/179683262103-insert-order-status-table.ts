import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InsertOrderStatusTable1796832621003 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO order_status (id, name) VALUES
        (1, 'new'),
        (2, 'paid'),
        (3, 'canceled'),
        (4, 'expired'),
        (5, 'refunded')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM order_status WHERE id IN (1, 2, 3, 4, 5)`);
  }
}
