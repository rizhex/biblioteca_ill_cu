import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvitadoRole1797345883355 implements MigrationInterface {
  name = 'AddInvitadoRole1797345883355';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Detectar el nombre real del enum type (TypeORM suele llamarlo users_role_enum)
    const cols: { udt_name: string }[] = await queryRunner.query(
      `SELECT udt_name FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'role'`,
    );
    if (!cols[0]?.udt_name) {
      throw new Error("No se encontró la columna 'users.role'");
    }
    await queryRunner.query(
      `ALTER TYPE "${cols[0].udt_name}" ADD VALUE IF NOT EXISTS 'invitado'`,
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL no permite eliminar valores de un enum fácilmente. No-op.
  }
}
