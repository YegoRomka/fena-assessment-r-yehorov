import type { MigrationInterface, QueryRunner } from 'typeorm';

const FIRST_ORDER_NUMBER = 100_000_001;

export class UpdateOrdersNumber1796947922000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE orders ADD COLUMN number BIGINT`);
    await queryRunner.query(
      `UPDATE orders o
       SET number = $1 - 1 + n.position
       FROM (SELECT id, row_number() OVER (ORDER BY created_at, id) AS position FROM orders) n
       WHERE o.id = n.id`,
      [FIRST_ORDER_NUMBER],
    );
    await queryRunner.query(`ALTER TABLE orders ALTER COLUMN number SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE orders ALTER COLUMN number ADD GENERATED ALWAYS AS IDENTITY (START WITH ${FIRST_ORDER_NUMBER})`,
    );
    await queryRunner.query(
      `SELECT setval(pg_get_serial_sequence('orders', 'number'), COALESCE((SELECT max(number) FROM orders), $1 - 1))`,
      [FIRST_ORDER_NUMBER],
    );
    await queryRunner.query(`CREATE UNIQUE INDEX orders_number ON orders (number)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE orders DROP COLUMN number`);
  }
}
