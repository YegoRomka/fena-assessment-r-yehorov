import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InsertMessageStatusTable1796832621008 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO message_status (id, name) VALUES
        (1, 'pending'),
        (2, 'sent'), -- accepted by the email provider, not confirmed as delivered to the mailbox
        (3, 'failed')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM message_status WHERE id IN (1, 2, 3)`);
  }
}
