import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVatRatesTable1796832621009 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE vat_rates (
        country         VARCHAR(10) NOT NULL,
        rate_percentage INT NOT NULL,
        valid_from      TIMESTAMPTZ NOT NULL,

        PRIMARY KEY (country, valid_from)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE vat_rates`);
  }
}
