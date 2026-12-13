"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddLegacyImportSupport1797400000000 = void 0;
const node_crypto_1 = require("node:crypto");
class AddLegacyImportSupport1797400000000 {
    name = 'AddLegacyImportSupport1797400000000';
    async up(q) {
        await q.query(`ALTER TABLE "dictionary_sources" ADD "external_id" varchar(50)`);
        await q.query(`ALTER TABLE "dictionary_sources" ADD "author_name" varchar(255)`);
        await q.query(`CREATE UNIQUE INDEX "uq_dictionary_sources_external" ON "dictionary_sources" ("external_id")`);
        await q.query(`ALTER TABLE "lexical_entries" ADD "legacy_id" bigint`);
        await q.query(`CREATE INDEX "idx_lexical_entries_legacy" ON "lexical_entries" ("legacy_id") WHERE "legacy_id" IS NOT NULL`);
        await q.query(`ALTER TABLE "senses" ADD "legacy_id" bigint`);
        await q.query(`ALTER TABLE "senses" ADD "definition_html" text`);
        await q.query(`ALTER TABLE "senses" ADD "usage_notes" text`);
        await q.query(`CREATE INDEX "idx_senses_legacy" ON "senses" ("legacy_id") WHERE "legacy_id" IS NOT NULL`);
        await q.query(`
      CREATE TABLE "volume_contents" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "volume_id" uuid NOT NULL,
        "type" varchar(50) NOT NULL,
        "title" varchar(1024),
        "content" text,
        "position" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_volume_contents" PRIMARY KEY ("id"),
        CONSTRAINT "FK_volume_contents_volume" FOREIGN KEY ("volume_id")
          REFERENCES "volumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
        await q.query(`CREATE INDEX "idx_volume_contents_volume" ON "volume_contents" ("volume_id", "type", "position")`);
        await q.query(`
      CREATE TABLE "marks" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "css_class" varchar(50) NOT NULL,
        "name" varchar(255) NOT NULL,
        "styles" text,
        "inner_tag" varchar(50),
        "group_kind" varchar(20) NOT NULL,
        "sort_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_marks" PRIMARY KEY ("id")
      )
    `);
        await q.query(`CREATE UNIQUE INDEX "uq_marks_css_class" ON "marks" ("css_class")`);
        const marks = [
            ['m', 'Masculino', null, 'grammatical'], ['f', 'Femenino', null, 'grammatical'],
            ['m.y f', 'Sustantivo con distinción de masculino y femenino', null, 'grammatical'],
            ['m.f', 'Sustantivo masculino y femenino según referente', null, 'grammatical'],
            ['m.o f', 'Sustantivo masculino o femenino indistintamente', null, 'grammatical'],
            ['adj', 'Adjetivo', null, 'grammatical'],
            ['adj.sust', 'Sustantivo en función adjetiva', null, 'grammatical'],
            ['sust./adj', 'Adjetivo en función sustantiva', null, 'grammatical'],
            ['adv', 'Adverbio', null, 'grammatical'],
            ['interj', 'Interjección', null, 'grammatical'],
            ['loc', 'Locución', null, 'grammatical'],
            ['tr', 'Transitivo', null, 'grammatical'],
            ['tr. y prnl', 'Transitivo y pronominal', null, 'grammatical'],
            ['prnl', 'Pronominal', null, 'grammatical'],
            ['intr', 'Intransitivo', null, 'grammatical'],
            ['intr. y prnl', 'Intransitivo y pronominal', null, 'grammatical'],
            ['fpl', 'Sustantivo femenino plural', null, 'grammatical'],
            ['mpl', 'Sustantivo masculino plural', null, 'grammatical'],
            ['prep.', 'Preposición', null, 'grammatical'],
            ['pron.', 'Pronombre', null, 'grammatical'],
            ['coloc', 'Colocación', null, 'grammatical'],
            ['parem', 'Paremia', null, 'grammatical'],
            ['fórm', 'Fórmula', null, 'grammatical'],
            ['Cu', 'Cuba', 'font-style:italic;color:rgb(0,0,0)', 'geographic'],
            ['Occ', 'Occidente', 'font-style:italic;color:rgb(0,0,0)', 'geographic'],
            ['Orient', 'Oriente', 'font-style:italic;color:rgb(0,0,0)', 'geographic'],
            ['Am', 'Americanismo', 'font-style:italic;color:rgb(0,0,0)', 'geographic'],
            ['fam', 'Familiar', null, 'usage'],
            ['fam_a', 'Familiar del autor', 'font-weight:bold', 'usage'],
            ['vulg', 'Vulgar', null, 'usage'],
            ['vulg_a', 'Vulgar del autor', 'font-weight:bold', 'usage'],
            ['rem', 'Remisión', null, 'reference'],
            ['sin', 'Sinónimo', null, 'reference'],
            ['ant', 'Antónimo', null, 'reference'],
            ['voz', 'Voz relacionada', null, 'reference'],
            ['fras', 'Unidad fraseológica', null, 'structural'],
            ['ejemplo_creado', 'Ejemplo creado', 'color:rgb(255,0,0)', 'inline'],
            ['ejemplo_citado', 'Ejemplo citado', 'color:rgb(0,55,255)', 'inline'],
            ['variante', 'Variante', 'font-weight:bold;color:rgb(143,78,8)', 'inline'],
            ['var', 'Variante (corta)', null, 'inline'],
            ['cursiva', 'Cursiva', 'font-style:italic', 'inline'],
            ['error', 'Erratas', 'color:rgb(56,135,10)', 'inline'],
            ['contorno_subrayado', 'Contorno subrayado', 'text-decoration:underline', 'inline'],
            ['inadec.', 'Inadecuación lema/definición', null, 'inline'],
            ['met', 'Metáfora del autor', 'font-weight:bold', 'inline'],
            ['met1', 'Metáfora', null, 'inline'],
            ['meton', 'Metonimia', null, 'inline'],
        ];
        for (let i = 0; i < marks.length; i++) {
            const [cssClass, name, styles, groupKind] = marks[i];
            await q.query(`INSERT INTO "marks" ("id","css_class","name","styles","group_kind","sort_order")
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT ("css_class") DO NOTHING`, [(0, node_crypto_1.randomUUID)(), cssClass, name, styles, groupKind, i]);
        }
        for (const code of ['colocación', 'paremia', 'fórmula']) {
            await q.query(`INSERT INTO "grammatical_categories" ("id","code","label") VALUES ($1,$2,$2)
         ON CONFLICT ("code") DO NOTHING`, [(0, node_crypto_1.randomUUID)(), code]);
        }
        const geo = [
            ['Occidente', 'Occidente (Cuba)'],
            ['Oriente', 'Oriente (Cuba)'],
            ['Americanismo', 'Americanismo'],
        ];
        for (const [code, label] of geo) {
            await q.query(`INSERT INTO "geographic_usages" ("id","code","label") VALUES ($1,$2,$3)
         ON CONFLICT ("code") DO NOTHING`, [(0, node_crypto_1.randomUUID)(), code, label]);
        }
    }
    async down(q) {
        await q.query(`DROP INDEX IF EXISTS "public"."uq_marks_css_class"`);
        await q.query(`DROP TABLE IF EXISTS "marks"`);
        await q.query(`DROP INDEX IF EXISTS "public"."idx_volume_contents_volume"`);
        await q.query(`DROP TABLE IF EXISTS "volume_contents"`);
        await q.query(`DROP INDEX IF EXISTS "public"."idx_senses_legacy"`);
        await q.query(`ALTER TABLE "senses" DROP COLUMN IF EXISTS "usage_notes"`);
        await q.query(`ALTER TABLE "senses" DROP COLUMN IF EXISTS "definition_html"`);
        await q.query(`ALTER TABLE "senses" DROP COLUMN IF EXISTS "legacy_id"`);
        await q.query(`DROP INDEX IF EXISTS "public"."idx_lexical_entries_legacy"`);
        await q.query(`ALTER TABLE "lexical_entries" DROP COLUMN IF EXISTS "legacy_id"`);
        await q.query(`DROP INDEX IF EXISTS "public"."uq_dictionary_sources_external"`);
        await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN IF EXISTS "author_name"`);
        await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN IF EXISTS "external_id"`);
    }
}
exports.AddLegacyImportSupport1797400000000 = AddLegacyImportSupport1797400000000;
//# sourceMappingURL=1797400000000-AddLegacyImportSupport.js.map