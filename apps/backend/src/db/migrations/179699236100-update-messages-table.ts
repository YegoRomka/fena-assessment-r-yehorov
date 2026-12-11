import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateMessagesTable1796992361000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE messages
        ADD COLUMN failure_reason VARCHAR(30), -- recipient_rejected | provider_unavailable | internal
        ADD COLUMN resend_count   INT NOT NULL DEFAULT 0
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE messages DROP COLUMN resend_count, DROP COLUMN failure_reason`);
  }
}
