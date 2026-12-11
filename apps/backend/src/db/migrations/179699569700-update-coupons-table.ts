import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateCouponsTable1796995697000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE coupons ALTER COLUMN code TYPE VARCHAR(10) USING rtrim(code)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE coupons ALTER COLUMN code TYPE CHAR(10)`);
  }
}
