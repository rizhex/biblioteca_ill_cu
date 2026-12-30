import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSourcePhotosBank1798100000000 implements MigrationInterface {
  name = 'CreateSourcePhotosBank1798100000000';

  public async up(qr: QueryRunner): Promise<void> {
    await qr.query(`
      CREATE TABLE IF NOT EXISTS public.source_photos_bank (
        filename      VARCHAR(255) PRIMARY KEY,
        content_type  VARCHAR(100) NOT NULL,
        size_bytes    INTEGER NOT NULL,
        data          BYTEA NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
  }

  public async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DROP TABLE IF EXISTS public.source_photos_bank`);
  }
}
