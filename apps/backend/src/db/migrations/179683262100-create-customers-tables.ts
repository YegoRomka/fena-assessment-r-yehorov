import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCustomersTables1796832621000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE customers (
        id               TEXT         PRIMARY KEY,
        name             TEXT         NOT NULL,
        email            VARCHAR(255) NOT NULL UNIQUE,
        delivery_country VARCHAR(10)  NOT NULL, -- "GB" | "IE"
        order_currency   VARCHAR(10)  NOT NULL  -- "GBP" | "EUR"
      )
    `);
    await queryRunner.query(`
      CREATE TABLE coupons (
        customer_id         TEXT     NOT NULL REFERENCES customers(id),
        code                CHAR(10) NOT NULL,
        expired             BOOLEAN  NOT NULL DEFAULT false,
        discount_percentage INT      NOT NULL,
        category            VARCHAR(20), -- "furniture" | "electronics" | "other" | NULL means "all products"

        PRIMARY KEY (customer_id, code)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE coupons`);
    await queryRunner.query(`DROP TABLE customers`);
  }
}
