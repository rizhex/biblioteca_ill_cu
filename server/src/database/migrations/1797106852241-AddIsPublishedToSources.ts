import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsPublishedToSources1797106852241 implements MigrationInterface {
  name = 'AddIsPublishedToSources1797106852241';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "dictionary_sources" ADD COLUMN "is_published" boolean NOT NULL DEFAULT false`);
    // Estado actual: todos los diccionarios existentes están "live".
    await q.query(`UPDATE "dictionary_sources" SET "is_published" = true`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "is_published"`);
  }
}
