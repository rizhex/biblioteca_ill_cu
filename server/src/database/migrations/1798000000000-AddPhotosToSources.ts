import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPhotosToSources1798000000000 implements MigrationInterface {
  name = 'AddPhotosToSources1798000000000';

  public async up(qr: QueryRunner): Promise<void> {
    await qr.query(`
      ALTER TABLE public.dictionary_sources
        ADD COLUMN IF NOT EXISTS cover_filename VARCHAR(255) NULL,
        ADD COLUMN IF NOT EXISTS author_photo_filename VARCHAR(255) NULL
    `);
  }

  public async down(qr: QueryRunner): Promise<void> {
    await qr.query(`
      ALTER TABLE public.dictionary_sources
        DROP COLUMN IF EXISTS cover_filename,
        DROP COLUMN IF EXISTS author_photo_filename
    `);
  }
}
