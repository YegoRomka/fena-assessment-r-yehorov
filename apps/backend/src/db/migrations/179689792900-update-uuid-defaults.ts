import type { MigrationInterface, QueryRunner } from 'typeorm';

const TABLES_WITH_V4_DEFAULT = ['orders', 'messages', 'payment_provider_events'];
const TABLES_WITHOUT_DEFAULT = ['payments', 'refunds'];

export class UpdateUuidDefaults1796897929000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of [...TABLES_WITH_V4_DEFAULT, ...TABLES_WITHOUT_DEFAULT]) {
      await queryRunner.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT uuidv7()`);
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of TABLES_WITHOUT_DEFAULT) {
      await queryRunner.query(`ALTER TABLE ${table} ALTER COLUMN id DROP DEFAULT`);
    }

    for (const table of TABLES_WITH_V4_DEFAULT) {
      await queryRunner.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT gen_random_uuid()`);
    }
  }
}
