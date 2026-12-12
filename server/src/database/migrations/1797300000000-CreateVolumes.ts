import { MigrationInterface, QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';

export class CreateVolumes1797300000000 implements MigrationInterface {
  name = 'CreateVolumes1797300000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "volumes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(255) NOT NULL,
        "slug" character varying(50) NOT NULL,
        "description" text,
        "methodology" text,
        "sort_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_volumes" PRIMARY KEY ("id")
      )
    `);
    await q.query(`CREATE UNIQUE INDEX "uq_volumes_slug" ON "volumes" ("slug")`);

    await q.query(`ALTER TABLE "dictionary_sources" ADD "volume_id" uuid`);
    await q.query(`CREATE INDEX "idx_dictionary_sources_volume" ON "dictionary_sources" ("volume_id")`);
    await q.query(`
      ALTER TABLE "dictionary_sources"
      ADD CONSTRAINT "FK_dictionary_sources_volume"
      FOREIGN KEY ("volume_id") REFERENCES "volumes"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    const vol1Id = randomUUID();
    const vol2Id = randomUUID();

    await q.query(
      `INSERT INTO "volumes" ("id","title","slug","description","methodology","sort_order")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        vol1Id, 'Volumen I', 'volumen-1',
        'Diccionarios procedentes de la base de datos histórica. (Descripción editable por administradores).',
        null, 1,
      ],
    );
    await q.query(
      `INSERT INTO "volumes" ("id","title","slug","description","methodology","sort_order")
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        vol2Id, 'Volumen II', 'volumen-2',
        'Diccionarios importados desde la plataforma TLEAM.',
        'Metodología TLEAM: importación directa de XML con estructura XDXF.',
        2,
      ],
    );

    // Los diccionarios ya existentes son de TLEAM → Vol II
    await q.query(
      `UPDATE "dictionary_sources" SET "volume_id" = $1 WHERE "volume_id" IS NULL`,
      [vol2Id],
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "dictionary_sources" DROP CONSTRAINT "FK_dictionary_sources_volume"`);
    await q.query(`DROP INDEX "public"."idx_dictionary_sources_volume"`);
    await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "volume_id"`);
    await q.query(`DROP INDEX "public"."uq_volumes_slug"`);
    await q.query(`DROP TABLE "volumes"`);
  }
}
