import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectToUsers1798200000001 implements MigrationInterface {
  name = 'AddProjectToUsers1798200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS project VARCHAR(50)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_users_project ON users(project)`,
    );

    await queryRunner.query(`
      UPDATE users SET role = 'super_admin', project = NULL
      WHERE email = 'admin@ill.cu'
    `);
    await queryRunner.query(`
      UPDATE users SET project = 'tesoro-digecu'
      WHERE email IN ('auroracb25@gmail.com', 'yurelkys@gmail.com')
    `);
    await queryRunner.query(`
      UPDATE users SET project = 'atlas'
      WHERE email = 'elisagarciagonzalez82@gmail.com'
    `);
    await queryRunner.query(`
      UPDATE users SET project = 'tesoro-digecu'
      WHERE project IS NULL AND role <> 'super_admin'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS ix_users_project`);
    await queryRunner.query(`ALTER TABLE users DROP COLUMN IF EXISTS project`);
  }
}
