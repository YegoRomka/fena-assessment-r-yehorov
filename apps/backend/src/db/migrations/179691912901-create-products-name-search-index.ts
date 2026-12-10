import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsNameSearchIndex1796919129001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE INDEX products_name_search ON products USING gin (name gin_trgm_ops)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX products_name_search`);
  }
}
