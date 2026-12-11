import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateOrdersCouponCode1796995697001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE orders ALTER COLUMN coupon_code TYPE VARCHAR(10) USING rtrim(coupon_code)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE orders ALTER COLUMN coupon_code TYPE CHAR(10)`);
  }
}
