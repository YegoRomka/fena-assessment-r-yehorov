import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateOrdersTables1796916376000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE orders ALTER COLUMN coupon_category TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE order_items ALTER COLUMN category TYPE TEXT`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE order_items ALTER COLUMN category TYPE VARCHAR(20)`);
    await queryRunner.query(`ALTER TABLE orders ALTER COLUMN coupon_category TYPE VARCHAR(20)`);
  }
}
