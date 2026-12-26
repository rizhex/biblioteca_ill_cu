import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVisibleToVolumeContents1797800000000 implements MigrationInterface {
  name = 'AddVisibleToVolumeContents1797800000000';

  public async up(qr: QueryRunner): Promise<void> {
    await qr.query(
      `ALTER TABLE volume_contents ADD COLUMN IF NOT EXISTS visible boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(qr: QueryRunner): Promise<void> {
    await qr.query(`ALTER TABLE volume_contents DROP COLUMN IF EXISTS visible`);
  }
}
