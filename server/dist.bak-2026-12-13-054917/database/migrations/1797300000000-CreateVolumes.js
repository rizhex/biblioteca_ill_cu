"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateVolumes1797300000000 = void 0;
const node_crypto_1 = require("node:crypto");
class CreateVolumes1797300000000 {
    name = 'CreateVolumes1797300000000';
    async up(q) {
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
        const vol1Id = (0, node_crypto_1.randomUUID)();
        const vol2Id = (0, node_crypto_1.randomUUID)();
        await q.query(`INSERT INTO "volumes" ("id","title","slug","description","methodology","sort_order")
       VALUES ($1, $2, $3, $4, $5, $6)`, [
            vol1Id, 'Volumen I', 'volumen-1',
            'Diccionarios procedentes de la base de datos histórica. (Descripción editable por administradores).',
            null, 1,
        ]);
        await q.query(`INSERT INTO "volumes" ("id","title","slug","description","methodology","sort_order")
       VALUES ($1, $2, $3, $4, $5, $6)`, [
            vol2Id, 'Volumen II', 'volumen-2',
            'Diccionarios importados desde la plataforma TLEAM.',
            'Metodología TLEAM: importación directa de XML con estructura XDXF.',
            2,
        ]);
        await q.query(`UPDATE "dictionary_sources" SET "volume_id" = $1 WHERE "volume_id" IS NULL`, [vol2Id]);
    }
    async down(q) {
        await q.query(`ALTER TABLE "dictionary_sources" DROP CONSTRAINT "FK_dictionary_sources_volume"`);
        await q.query(`DROP INDEX "public"."idx_dictionary_sources_volume"`);
        await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "volume_id"`);
        await q.query(`DROP INDEX "public"."uq_volumes_slug"`);
        await q.query(`DROP TABLE "volumes"`);
    }
}
exports.CreateVolumes1797300000000 = CreateVolumes1797300000000;
//# sourceMappingURL=1797300000000-CreateVolumes.js.map