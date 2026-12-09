import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsTable1796832621001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE products (
        id                              TEXT        PRIMARY KEY,
        name                            TEXT        NOT NULL,
        short_description               TEXT        NOT NULL,
        in_stock                        INT         NOT NULL,
        allow_selling_when_out_of_stock BOOLEAN     NOT NULL,
        category                        VARCHAR(20) NOT NULL, -- "furniture" | "electronics" | "other"
        gbp_minor                       BIGINT,
        eur_minor                       BIGINT
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE products`);
  }
}
