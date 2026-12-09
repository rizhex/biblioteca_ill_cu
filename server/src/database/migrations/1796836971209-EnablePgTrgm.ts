import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnablePgTrgm1796836971209 implements MigrationInterface {
  name = 'EnablePgTrgm1796836971209';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_headwords_display_trgm
         ON headwords USING gin (display_form gin_trgm_ops)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_headwords_display_trgm`);
  }
}
