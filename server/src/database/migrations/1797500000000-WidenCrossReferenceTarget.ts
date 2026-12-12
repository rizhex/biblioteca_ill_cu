import { MigrationInterface, QueryRunner } from 'typeorm';

export class WidenCrossReferenceTarget1797500000000 implements MigrationInterface {
  name = 'WidenCrossReferenceTarget1797500000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE text`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE varchar(255)
       USING LEFT("target_text", 255)`,
    );
  }
}
