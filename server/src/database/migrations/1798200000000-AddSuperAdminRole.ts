import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSuperAdminRole1798200000000 implements MigrationInterface {
  name = 'AddSuperAdminRole1798200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const cols: { udt_name: string }[] = await queryRunner.query(
      `SELECT udt_name FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'role'`,
    );
    if (!cols[0]?.udt_name) {
      throw new Error("No se encontró la columna 'users.role'");
    }
    await queryRunner.query(
      `ALTER TYPE "${cols[0].udt_name}" ADD VALUE IF NOT EXISTS 'super_admin'`,
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Postgres no permite DROP VALUE de un enum. No-op.
  }
}
