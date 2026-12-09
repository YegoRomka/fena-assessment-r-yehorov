import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InsertVatRatesTable1796832621010 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO vat_rates (country, rate_percentage, valid_from) VALUES
        ('GB', 20, '2000-01-01T00:00:00Z'),
        ('IE', 23, '2000-01-01T00:00:00Z')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM vat_rates WHERE (country, valid_from) IN (('GB', '2000-01-01T00:00:00Z'), ('IE', '2000-01-01T00:00:00Z'))`,
    );
  }
}
