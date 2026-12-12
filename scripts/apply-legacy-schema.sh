#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP=".backup-legacy-$STAMP"
mkdir -p "$BACKUP"
echo "▶ Backups en $BACKUP/"

bk() { if [[ -f "$1" ]]; then mkdir -p "$BACKUP/$(dirname "$1")"; cp "$1" "$BACKUP/$1"; fi; }

new_file() {
  local f="$1"; bk "$f"; mkdir -p "$(dirname "$f")"
  cat > "$f"
  echo "  ✔ creado: $f"
}

# ═══════════════════════════════════════════════════════════════════
# 1. Migración
# ═══════════════════════════════════════════════════════════════════
new_file server/src/database/migrations/1797400000000-AddLegacyImportSupport.ts <<'TS'
import { MigrationInterface, QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';

export class AddLegacyImportSupport1797400000000 implements MigrationInterface {
  name = 'AddLegacyImportSupport1797400000000';

  public async up(q: QueryRunner): Promise<void> {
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

    const marks: Array<[string, string, string | null, string]> = [
      ['m','Masculino',null,'grammatical'],['f','Femenino',null,'grammatical'],
      ['m.y f','Sustantivo con distinción de masculino y femenino',null,'grammatical'],
      ['m.f','Sustantivo masculino y femenino según referente',null,'grammatical'],
      ['m.o f','Sustantivo masculino o femenino indistintamente',null,'grammatical'],
      ['adj','Adjetivo',null,'grammatical'],
      ['adj.sust','Sustantivo en función adjetiva',null,'grammatical'],
      ['sust./adj','Adjetivo en función sustantiva',null,'grammatical'],
      ['adv','Adverbio',null,'grammatical'],
      ['interj','Interjección',null,'grammatical'],
      ['loc','Locución',null,'grammatical'],
      ['tr','Transitivo',null,'grammatical'],
      ['tr. y prnl','Transitivo y pronominal',null,'grammatical'],
      ['prnl','Pronominal',null,'grammatical'],
      ['intr','Intransitivo',null,'grammatical'],
      ['intr. y prnl','Intransitivo y pronominal',null,'grammatical'],
      ['fpl','Sustantivo femenino plural',null,'grammatical'],
      ['mpl','Sustantivo masculino plural',null,'grammatical'],
      ['prep.','Preposición',null,'grammatical'],
      ['pron.','Pronombre',null,'grammatical'],
      ['coloc','Colocación',null,'grammatical'],
      ['parem','Paremia',null,'grammatical'],
      ['fórm','Fórmula',null,'grammatical'],
      ['Cu','Cuba','font-style:italic;color:rgb(0,0,0)','geographic'],
      ['Occ','Occidente','font-style:italic;color:rgb(0,0,0)','geographic'],
      ['Orient','Oriente','font-style:italic;color:rgb(0,0,0)','geographic'],
      ['Am','Americanismo','font-style:italic;color:rgb(0,0,0)','geographic'],
      ['fam','Familiar',null,'usage'],
      ['fam_a','Familiar del autor','font-weight:bold','usage'],
      ['vulg','Vulgar',null,'usage'],
      ['vulg_a','Vulgar del autor','font-weight:bold','usage'],
      ['rem','Remisión',null,'reference'],
      ['sin','Sinónimo',null,'reference'],
      ['ant','Antónimo',null,'reference'],
      ['voz','Voz relacionada',null,'reference'],
      ['fras','Unidad fraseológica',null,'structural'],
      ['ejemplo_creado','Ejemplo creado','color:rgb(255,0,0)','inline'],
      ['ejemplo_citado','Ejemplo citado','color:rgb(0,55,255)','inline'],
      ['variante','Variante','font-weight:bold;color:rgb(143,78,8)','inline'],
      ['var','Variante (corta)',null,'inline'],
      ['cursiva','Cursiva','font-style:italic','inline'],
      ['error','Erratas','color:rgb(56,135,10)','inline'],
      ['contorno_subrayado','Contorno subrayado','text-decoration:underline','inline'],
      ['inadec.','Inadecuación lema/definición',null,'inline'],
      ['met','Metáfora del autor','font-weight:bold','inline'],
      ['met1','Metáfora',null,'inline'],
      ['meton','Metonimia',null,'inline'],
    ];
    for (let i = 0; i < marks.length; i++) {
      const [cssClass, name, styles, groupKind] = marks[i];
      await q.query(
        `INSERT INTO "marks" ("id","css_class","name","styles","group_kind","sort_order")
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT ("css_class") DO NOTHING`,
        [randomUUID(), cssClass, name, styles, groupKind, i],
      );
    }

    for (const code of ['colocación','paremia','fórmula']) {
      await q.query(
        `INSERT INTO "grammatical_categories" ("id","code","label") VALUES ($1,$2,$2)
         ON CONFLICT ("code") DO NOTHING`,
        [randomUUID(), code],
      );
    }
    const geo: Array<[string,string]> = [
      ['Occidente','Occidente (Cuba)'],
      ['Oriente','Oriente (Cuba)'],
      ['Americanismo','Americanismo'],
    ];
    for (const [code, label] of geo) {
      await q.query(
        `INSERT INTO "geographic_usages" ("id","code","label") VALUES ($1,$2,$3)
         ON CONFLICT ("code") DO NOTHING`,
        [randomUUID(), code, label],
      );
    }
  }

  public async down(q: QueryRunner): Promise<void> {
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
TS

# ═══════════════════════════════════════════════════════════════════
# 2. Entidades
# ═══════════════════════════════════════════════════════════════════
new_file server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/volume-content.entity.ts <<'TS'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn,
  ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { VolumeEntity } from './volume.entity';

@Entity('volume_contents')
@Index('idx_volume_contents_volume', ['volumeId', 'type', 'position'])
export class VolumeContentEntity {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'volume_id', type: 'uuid' }) volumeId: string;
  @ManyToOne(() => VolumeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'volume_id' }) volume: VolumeEntity;

  @Column({ type: 'varchar', length: 50 }) type: string;
  @Column({ type: 'varchar', length: 1024, nullable: true }) title: string | null;
  @Column({ type: 'text', nullable: true }) content: string | null;
  @Column({ type: 'int', default: 0 }) position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
TS

new_file server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/mark.entity.ts <<'TS'
import {
  Column, CreateDateColumn, Entity,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';

export type MarkGroupKind =
  | 'grammatical' | 'geographic' | 'usage'
  | 'reference' | 'structural' | 'inline';

@Entity('marks')
export class MarkEntity {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'css_class', type: 'varchar', length: 50 }) cssClass: string;
  @Column({ type: 'varchar', length: 255 }) name: string;
  @Column({ type: 'text', nullable: true }) styles: string | null;
  @Column({ name: 'inner_tag', type: 'varchar', length: 50, nullable: true }) innerTag: string | null;
  @Column({ name: 'group_kind', type: 'varchar', length: 20 }) groupKind: MarkGroupKind;
  @Column({ name: 'sort_order', type: 'int', default: 0 }) sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
TS

# ═══════════════════════════════════════════════════════════════════
# 3. Patches a entidades existentes
# ═══════════════════════════════════════════════════════════════════
bk server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity.ts
python3 <<'PY'
import sys

def patch(path, replaces):
    with open(path) as f: c = f.read()
    for old, new in replaces:
        if new in c: continue
        if old not in c: sys.exit(f"✘ {path}: no encontrado\n  {old[:120]!r}")
        c = c.replace(old, new, 1)
    with open(path, 'w') as f: f.write(c)
    print(f"  ✔ parcheado: {path}")

patch("server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity.ts", [
    ("@Index('idx_dictionary_sources_volume', ['volumeId'])",
     "@Index('idx_dictionary_sources_volume', ['volumeId'])\n@Index('uq_dictionary_sources_external', ['externalId'], { unique: true })"),
    ("  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true }) fileName: string | null;",
     "  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true }) fileName: string | null;\n  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;\n  @Column({ name: 'author_name', type: 'varchar', length: 255, nullable: true }) authorName: string | null;"),
])

patch("server/src/modules/lexicon/domain/models/dictionary-source.model.ts", [
    ("  volumeId: string | null;",
     "  volumeId: string | null;\n  externalId: string | null;\n  authorName: string | null;"),
])

patch("server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/lexical-entry.entity.ts", [
    ("  @Column({ name: 'manually_edited', type: 'boolean', default: false }) manuallyEdited: boolean;",
     "  @Column({ name: 'manually_edited', type: 'boolean', default: false }) manuallyEdited: boolean;\n\n  @Column({ name: 'legacy_id', type: 'bigint', nullable: true }) legacyId: string | null;"),
])

patch("server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/sense.entity.ts", [
    ("  @Column({ type: 'text', nullable: true }) etymology: string | null;",
     "  @Column({ type: 'text', nullable: true }) etymology: string | null;\n  @Column({ name: 'definition_html', type: 'text', nullable: true }) definitionHtml: string | null;\n  @Column({ name: 'usage_notes', type: 'text', nullable: true }) usageNotes: string | null;\n  @Column({ name: 'legacy_id', type: 'bigint', nullable: true }) legacyId: string | null;"),
])

patch("server/src/modules/lexicon/lexicon.module.ts", [
    ("import { LexiconVolumeController } from './lexicon-volume.controller';",
     "import { LexiconVolumeController } from './lexicon-volume.controller';\nimport { VolumeContentEntity } from './infrastructure/persistence/typeorm/entities/volume-content.entity';\nimport { MarkEntity } from './infrastructure/persistence/typeorm/entities/mark.entity';"),
    ("      VolumeEntity,\n    ]),",
     "      VolumeEntity,\n      VolumeContentEntity,\n      MarkEntity,\n    ]),"),
])
PY

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo " ✔ Archivos creados y parcheados"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Backups: $BACKUP/"
echo ""
echo "Siguiente:"
echo "  cd server && npx tsc -p tsconfig.json --noEmit"
