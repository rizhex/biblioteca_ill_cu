#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP=".backup-fase2-$STAMP"
mkdir -p "$BACKUP"
echo "▶ Backups en $BACKUP/"
echo ""

backup() {
  local f="$1"
  if [[ -f "$f" ]]; then
    mkdir -p "$BACKUP/$(dirname "$f")"
    cp "$f" "$BACKUP/$f"
  fi
}
new_file() {
  local f="$1"
  backup "$f"
  mkdir -p "$(dirname "$f")"
  cat > "$f"
  echo "  ✔ creado: $f"
}

# ============================================================================
# BACKEND — nuevos archivos
# ============================================================================

new_file server/src/modules/lexicon/domain/models/volume.model.ts <<'TS'
export interface Volume {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  methodology: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}
TS

new_file server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/volume.entity.ts <<'TS'
import {
  Column, CreateDateColumn, Entity, Index, OneToMany,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Volume } from '../../../../domain/models/volume.model';
import { DictionarySourceEntity } from './dictionary-source.entity';

@Entity('volumes')
@Index('uq_volumes_slug', ['slug'], { unique: true })
export class VolumeEntity implements Volume {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ type: 'varchar', length: 255 }) title: string;
  @Column({ type: 'varchar', length: 50 }) slug: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'text', nullable: true }) methodology: string | null;
  @Column({ name: 'sort_order', type: 'int', default: 0 }) sortOrder: number;

  @OneToMany(() => DictionarySourceEntity, (s) => s.volume) sources: DictionarySourceEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
TS

new_file server/src/database/migrations/1797300000000-CreateVolumes.ts <<'TS'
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
TS

new_file server/src/modules/lexicon/application/dto/write/volume.dto.ts <<'TS'
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';

export class CreateVolumeDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty({ description: 'slug URL-safe, ej. "volumen-1"' })
  @IsString() @Matches(/^[a-z0-9-]+$/) slug!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() methodology?: string | null;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

export class UpdateVolumeDto extends PartialType(CreateVolumeDto) {}
TS

new_file server/src/modules/lexicon/application/services/volume.service.ts <<'TS'
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VolumeEntity } from '../../infrastructure/persistence/typeorm/entities/volume.entity';

export interface VolumeDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  methodology: string | null;
  sortOrder: number;
  sourceCount: number;
  entryCount: number;
  senseCount: number;
}

@Injectable()
export class VolumeService {
  constructor(
    @InjectRepository(VolumeEntity)
    private readonly volumesRepo: Repository<VolumeEntity>,
  ) {}

  async list(): Promise<VolumeDto[]> {
    const rows: any[] = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       GROUP BY v.id
       ORDER BY v.sort_order ASC, v.title ASC
    `);
    return rows.map((r) => this.mapRow(r));
  }

  async getByIdOrSlug(idOrSlug: string): Promise<VolumeDto> {
    const rows: any[] = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       WHERE v.id::text = $1 OR v.slug = $1
       GROUP BY v.id
    `, [idOrSlug]);
    if (!rows[0]) throw new NotFoundException(`Volume ${idOrSlug} no encontrado`);
    return this.mapRow(rows[0]);
  }

  async create(dto: {
    title: string; slug: string;
    description?: string | null; methodology?: string | null; sortOrder?: number;
  }): Promise<VolumeEntity> {
    const exists = await this.volumesRepo.findOne({ where: { slug: dto.slug } });
    if (exists) throw new BadRequestException(`Ya existe un volumen con slug "${dto.slug}"`);
    return this.volumesRepo.save(this.volumesRepo.create({
      title: dto.title.trim(),
      slug: dto.slug.trim(),
      description: dto.description ?? null,
      methodology: dto.methodology ?? null,
      sortOrder: dto.sortOrder ?? 0,
    }));
  }

  async update(id: string, dto: Partial<{
    title: string; slug: string;
    description: string | null; methodology: string | null; sortOrder: number;
  }>): Promise<VolumeEntity> {
    const v = await this.volumesRepo.findOne({ where: { id } });
    if (!v) throw new NotFoundException(`Volume ${id} no encontrado`);
    if (dto.title !== undefined) v.title = dto.title.trim();
    if (dto.slug !== undefined) v.slug = dto.slug.trim();
    if (dto.description !== undefined) v.description = dto.description;
    if (dto.methodology !== undefined) v.methodology = dto.methodology;
    if (dto.sortOrder !== undefined) v.sortOrder = dto.sortOrder;
    return this.volumesRepo.save(v);
  }

  async delete(id: string): Promise<void> {
    const v = await this.volumesRepo.findOne({ where: { id } });
    if (!v) throw new NotFoundException(`Volume ${id} no encontrado`);
    await this.volumesRepo.remove(v);
  }

  private mapRow(r: any): VolumeDto {
    return {
      id: r.id, title: r.title, slug: r.slug,
      description: r.description, methodology: r.methodology,
      sortOrder: r.sortOrder,
      sourceCount: Number(r.sourceCount),
      entryCount: Number(r.entryCount),
      senseCount: Number(r.senseCount),
    };
  }
}
TS

new_file server/src/modules/lexicon/lexicon-volume.controller.ts <<'TS'
import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VolumeService } from './application/services/volume.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { Public } from '../auth/infrastructure/decorators/public.decorator';

@ApiTags('lexicon (volumes, public)')
@Controller('lexicon/volumes')
export class LexiconVolumeController {
  constructor(
    private readonly volumes: VolumeService,
    private readonly query: LexiconQueryService,
  ) {}

  @Public() @Get()
  list() { return this.volumes.list(); }

  @Public() @Get(':idOrSlug')
  get(@Param('idOrSlug') idOrSlug: string) {
    return this.volumes.getByIdOrSlug(idOrSlug);
  }

  @Public() @Get(':idOrSlug/sources')
  async listSources(@Param('idOrSlug') idOrSlug: string) {
    const v = await this.volumes.getByIdOrSlug(idOrSlug);
    return this.query.listSources(v.id);
  }
}
TS

# ============================================================================
# BACKEND — parches
# ============================================================================

python3 <<'PYEOF'
import sys, os

def patch(path, replaces, label=None):
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()
    for old, new in replaces:
        if new in c:
            continue
        if old not in c:
            sys.exit(f"  ✘ FALLO: {path}\n     patrón no encontrado: {old[:140]!r}")
        c = c.replace(old, new, 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"  ✔ parcheado: {path}" + (f" ({label})" if label else ""))

# ---- dictionary-source.entity.ts ----
patch("server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity.ts", [
    (
        "import { UserEntity } from '../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity';",
        "import { UserEntity } from '../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity';\nimport { VolumeEntity } from './volume.entity';",
    ),
    (
        "@Index('idx_dictionary_sources_assigned', ['assignedEditorId'])",
        "@Index('idx_dictionary_sources_assigned', ['assignedEditorId'])\n@Index('idx_dictionary_sources_volume', ['volumeId'])",
    ),
    (
        "  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })\n  @JoinColumn({ name: 'assigned_editor_id' }) assignedEditor: UserEntity | null;",
        "  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })\n  @JoinColumn({ name: 'assigned_editor_id' }) assignedEditor: UserEntity | null;\n\n  @Column({ name: 'volume_id', type: 'uuid', nullable: true }) volumeId: string | null;\n  @ManyToOne(() => VolumeEntity, (v) => v.sources, { nullable: true, onDelete: 'SET NULL' })\n  @JoinColumn({ name: 'volume_id' }) volume: VolumeEntity | null;",
    ),
])

# ---- dictionary-source.model.ts ----
patch("server/src/modules/lexicon/domain/models/dictionary-source.model.ts", [
    (
        "  assignedEditorId: string | null;\n  createdAt: Date;",
        "  assignedEditorId: string | null;\n  volumeId: string | null;\n  createdAt: Date;",
    ),
])

# ---- lexicon.module.ts ----
patch("server/src/modules/lexicon/lexicon.module.ts", [
    (
        "import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';",
        "import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';\nimport { VolumeEntity } from './infrastructure/persistence/typeorm/entities/volume.entity';",
    ),
    (
        "import { LexiconAdminController } from './lexicon-admin.controller';",
        "import { LexiconAdminController } from './lexicon-admin.controller';\nimport { LexiconVolumeController } from './lexicon-volume.controller';\nimport { VolumeService } from './application/services/volume.service';",
    ),
    (
        "      UserEntity,\n    ]),\n  ],",
        "      UserEntity,\n      VolumeEntity,\n    ]),\n  ],",
    ),
    (
        "  controllers: [LexiconController, LexiconEditorController, LexiconAdminController],",
        "  controllers: [LexiconController, LexiconEditorController, LexiconAdminController, LexiconVolumeController],",
    ),
    (
        "    CatalogService,\n    AssignedToGuard,",
        "    CatalogService,\n    VolumeService,\n    AssignedToGuard,",
    ),
    (
        "    LexiconExportService,\n  ],\n})",
        "    LexiconExportService,\n    VolumeService,\n  ],\n})",
    ),
])

# ---- update-source.dto.ts ----
patch("server/src/modules/lexicon/application/dto/write/update-source.dto.ts", [
    (
        "import { IsOptional, IsString } from 'class-validator';",
        "import { IsOptional, IsString, IsUUID } from 'class-validator';",
    ),
    (
        "  @ApiPropertyOptional()\n  @IsOptional() @IsString()\n  description?: string | null;\n}",
        "  @ApiPropertyOptional()\n  @IsOptional() @IsString()\n  description?: string | null;\n\n  @ApiPropertyOptional({ description: 'UUID del volumen destino (o null)' })\n  @IsOptional() @IsUUID()\n  volumeId?: string | null;\n}",
    ),
])

# ---- lexicon-response.dto.ts ----
patch("server/src/modules/lexicon/application/dto/lexicon-response.dto.ts", [
    (
        "export interface SourceListItemDto {\n  id: string;\n  title: string | null;\n  fullTitle: string | null;\n  fileName: string | null;\n  assignedEditorId: string | null;\n  entryCount: number;\n  headwordCount: number;\n  senseCount: number;\n  createdAt: string;\n}",
        "export interface SourceListItemDto {\n  id: string;\n  title: string | null;\n  fullTitle: string | null;\n  fileName: string | null;\n  assignedEditorId: string | null;\n  volumeId: string | null;\n  volumeSlug: string | null;\n  volumeTitle: string | null;\n  entryCount: number;\n  headwordCount: number;\n  senseCount: number;\n  createdAt: string;\n}",
    ),
])

# Añadir VolumeListItemDto y VolumeDetailDto al final del archivo de DTOs
p = "server/src/modules/lexicon/application/dto/lexicon-response.dto.ts"
with open(p, 'r', encoding='utf-8') as f:
    c = f.read()
if "export interface VolumeListItemDto" not in c:
    c += (
        "\nexport interface VolumeListItemDto {\n"
        "  id: string;\n"
        "  title: string;\n"
        "  slug: string;\n"
        "  description: string | null;\n"
        "  methodology: string | null;\n"
        "  sortOrder: number;\n"
        "  sourceCount: number;\n"
        "  entryCount: number;\n"
        "  senseCount: number;\n"
        "}\n\n"
        "export type VolumeDetailDto = VolumeListItemDto;\n"
    )
    with open(p, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"  ✔ parcheado: {p} (+Volume DTOs)")

# ---- lexicon.controller.ts (listSources acepta volumeId) ----
patch("server/src/modules/lexicon/lexicon.controller.ts", [
    (
        "  @Public() @Get('sources')\n  @ApiOperation({ summary: 'Lista de diccionarios' })\n  listSources(): Promise<SourceListItemDto[]> {\n    return this.queryService.listSources();\n  }",
        "  @Public() @Get('sources')\n  @ApiOperation({ summary: 'Lista de diccionarios (opcionalmente filtrada por volumen)' })\n  listSources(@Query('volumeId') volumeId?: string): Promise<SourceListItemDto[]> {\n    return this.queryService.listSources(volumeId || undefined);\n  }",
    ),
])

# ---- lexicon-query.service.ts ----
patch("server/src/modules/lexicon/application/services/lexicon-query.service.ts", [
    (
        "  async listSources(): Promise<SourceListItemDto[]> {\n    const rows: any[] = await this.dataSource.query(\n      `SELECT\n         ds.id, ds.title, ds.\"fullTitle\" AS \"fullTitle\", ds.file_name AS \"fileName\",\n         ds.assigned_editor_id AS \"assignedEditorId\", ds.created_at AS \"createdAt\",\n         COUNT(DISTINCT le.id) AS \"entryCount\",\n         COUNT(DISTINCT h.id)  AS \"headwordCount\",\n         COUNT(DISTINCT s.id)  AS \"senseCount\"\n       FROM dictionary_sources ds\n       LEFT JOIN lexical_entries le ON le.source_id = ds.id\n       LEFT JOIN headwords h ON h.entry_id = le.id\n       LEFT JOIN senses s ON s.entry_id = le.id\n       GROUP BY ds.id\n       ORDER BY COALESCE(ds.title, ds.file_name) ASC`,\n    );\n    return rows.map((r) => ({\n      id: r.id,\n      title: r.title,\n      fullTitle: r.fullTitle,\n      fileName: r.fileName,\n      assignedEditorId: r.assignedEditorId,\n      entryCount: Number(r.entryCount),\n      headwordCount: Number(r.headwordCount),\n      senseCount: Number(r.senseCount),\n      createdAt: r.createdAt?.toISOString?.() ?? r.createdAt,\n    }));\n  }",
        "  async listSources(volumeId?: string): Promise<SourceListItemDto[]> {\n    const params: any[] = [];\n    const whereVolume = volumeId ? `WHERE ds.volume_id = $${params.push(volumeId)}` : '';\n    const rows: any[] = await this.dataSource.query(\n      `SELECT\n         ds.id, ds.title, ds.\"fullTitle\" AS \"fullTitle\", ds.file_name AS \"fileName\",\n         ds.assigned_editor_id AS \"assignedEditorId\",\n         ds.volume_id AS \"volumeId\",\n         v.slug AS \"volumeSlug\", v.title AS \"volumeTitle\",\n         ds.created_at AS \"createdAt\",\n         COUNT(DISTINCT le.id) AS \"entryCount\",\n         COUNT(DISTINCT h.id)  AS \"headwordCount\",\n         COUNT(DISTINCT s.id)  AS \"senseCount\"\n       FROM dictionary_sources ds\n       LEFT JOIN volumes v ON v.id = ds.volume_id\n       LEFT JOIN lexical_entries le ON le.source_id = ds.id\n       LEFT JOIN headwords h ON h.entry_id = le.id\n       LEFT JOIN senses s ON s.entry_id = le.id\n       ${whereVolume}\n       GROUP BY ds.id, v.id\n       ORDER BY COALESCE(ds.title, ds.file_name) ASC`,\n      params,\n    );\n    return rows.map((r) => ({\n      id: r.id,\n      title: r.title,\n      fullTitle: r.fullTitle,\n      fileName: r.fileName,\n      assignedEditorId: r.assignedEditorId,\n      volumeId: r.volumeId ?? null,\n      volumeSlug: r.volumeSlug ?? null,\n      volumeTitle: r.volumeTitle ?? null,\n      entryCount: Number(r.entryCount),\n      headwordCount: Number(r.headwordCount),\n      senseCount: Number(r.senseCount),\n      createdAt: r.createdAt?.toISOString?.() ?? r.createdAt,\n    }));\n  }",
    ),
    (
        "      `SELECT\n         ds.*, ds.file_name AS \"fileName\",\n         ds.\"fullTitle\" AS \"fullTitle\",\n         ds.assigned_editor_id AS \"assignedEditorId\",\n         COUNT(DISTINCT le.id) AS \"entryCount\",\n         COUNT(DISTINCT h.id)  AS \"headwordCount\",\n         COUNT(DISTINCT s.id)  AS \"senseCount\"\n       FROM dictionary_sources ds\n       LEFT JOIN lexical_entries le ON le.source_id = ds.id\n       LEFT JOIN headwords h ON h.entry_id = le.id\n       LEFT JOIN senses s ON s.entry_id = le.id\n       WHERE ds.id = $1\n       GROUP BY ds.id`,",
        "      `SELECT\n         ds.*, ds.file_name AS \"fileName\",\n         ds.\"fullTitle\" AS \"fullTitle\",\n         ds.assigned_editor_id AS \"assignedEditorId\",\n         ds.volume_id AS \"volumeId\",\n         v.slug AS \"volumeSlug\", v.title AS \"volumeTitle\",\n         COUNT(DISTINCT le.id) AS \"entryCount\",\n         COUNT(DISTINCT h.id)  AS \"headwordCount\",\n         COUNT(DISTINCT s.id)  AS \"senseCount\"\n       FROM dictionary_sources ds\n       LEFT JOIN volumes v ON v.id = ds.volume_id\n       LEFT JOIN lexical_entries le ON le.source_id = ds.id\n       LEFT JOIN headwords h ON h.entry_id = le.id\n       LEFT JOIN senses s ON s.entry_id = le.id\n       WHERE ds.id = $1\n       GROUP BY ds.id, v.id`,",
    ),
    (
        "      id: row.id, title: row.title, fullTitle: row.fullTitle, fileName: row.fileName,\n      assignedEditorId: row.assignedEditorId,",
        "      id: row.id, title: row.title, fullTitle: row.fullTitle, fileName: row.fileName,\n      assignedEditorId: row.assignedEditorId,\n      volumeId: row.volumeId ?? null,\n      volumeSlug: row.volumeSlug ?? null,\n      volumeTitle: row.volumeTitle ?? null,",
    ),
])

# ---- lexicon-write.service.ts (updateSource acepta volumeId) ----
patch("server/src/modules/lexicon/application/services/lexicon-write.service.ts", [
    (
        "    if (dto.remarks !== undefined) source.remarks = dto.remarks;\n    if (dto.description !== undefined) source.description = dto.description;\n    return this.sourcesRepo.save(source);",
        "    if (dto.remarks !== undefined) source.remarks = dto.remarks;\n    if (dto.description !== undefined) source.description = dto.description;\n    if (dto.volumeId !== undefined) source.volumeId = dto.volumeId;\n    return this.sourcesRepo.save(source);",
    ),
])

# ---- lexicon-import.service.ts (volumeId) ----
patch("server/src/modules/lexicon/application/services/lexicon-import.service.ts", [
    (
        "import { Injectable, Logger } from '@nestjs/common';",
        "import { BadRequestException, Injectable, Logger } from '@nestjs/common';",
    ),
    (
        "import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';",
        "import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';\nimport { VolumeEntity } from '../../infrastructure/persistence/typeorm/entities/volume.entity';",
    ),
    (
        "  async importXml(xmlContent: string, fileName: string): Promise<ImportResult> {",
        "  async importXml(xmlContent: string, fileName: string, volumeId?: string | null): Promise<ImportResult> {",
    ),
    (
        "      const source = await this.upsertSource(manager, parsed.source);",
        "      if (volumeId) {\n        const v = await manager.findOne(VolumeEntity, { where: { id: volumeId } });\n        if (!v) throw new BadRequestException(`Volumen ${volumeId} no existe`);\n      }\n      const source = await this.upsertSource(manager, parsed.source, volumeId ?? null);",
    ),
    (
        "  private async upsertSource(manager: EntityManager, s: ParsedSource): Promise<DictionarySourceEntity> {\n    const existing = s.fileName\n      ? await manager.findOne(DictionarySourceEntity, { where: { fileName: s.fileName } })\n      : null;\n    if (existing) { Object.assign(existing, s); return manager.save(existing); }\n    return manager.save(manager.create(DictionarySourceEntity, s));\n  }",
        "  private async upsertSource(\n    manager: EntityManager,\n    s: ParsedSource,\n    volumeId: string | null,\n  ): Promise<DictionarySourceEntity> {\n    const existing = s.fileName\n      ? await manager.findOne(DictionarySourceEntity, { where: { fileName: s.fileName } })\n      : null;\n    if (existing) {\n      Object.assign(existing, s);\n      if (volumeId) existing.volumeId = volumeId;\n      return manager.save(existing);\n    }\n    return manager.save(manager.create(DictionarySourceEntity, { ...s, volumeId }));\n  }",
    ),
])

# ---- lexicon-admin.controller.ts ----
patch("server/src/modules/lexicon/lexicon-admin.controller.ts", [
    (
        "import {\n  BadRequestException, Body, Controller, Delete, Param, ParseUUIDPipe, Post,\n  UploadedFile, UseInterceptors,\n} from '@nestjs/common';",
        "import {\n  BadRequestException, Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post,\n  UploadedFile, UseInterceptors,\n} from '@nestjs/common';",
    ),
    (
        "import { AssignEditorDto } from './application/dto/assign-editor.dto';",
        "import { AssignEditorDto } from './application/dto/assign-editor.dto';\nimport { CreateVolumeDto, UpdateVolumeDto } from './application/dto/write/volume.dto';\nimport { VolumeService } from './application/services/volume.service';",
    ),
    (
        "  constructor(\n    private readonly importService: LexiconImportService,\n    private readonly adminService: LexiconAdminService,\n    private readonly writeService: LexiconWriteService,\n  ) {}",
        "  constructor(\n    private readonly importService: LexiconImportService,\n    private readonly adminService: LexiconAdminService,\n    private readonly writeService: LexiconWriteService,\n    private readonly volumes: VolumeService,\n  ) {}",
    ),
    (
        "  async import(@UploadedFile() file: UploadedXmlFile): Promise<ImportResult> {\n    if (!file) throw new BadRequestException('Falta el archivo \"file\"');\n    if (!/\\.xml$/i.test(file.originalname)) {\n      throw new BadRequestException('El archivo debe ser .xml');\n    }\n    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname);\n  }",
        "  async import(\n    @UploadedFile() file: UploadedXmlFile,\n    @Body('volumeId') volumeId?: string,\n  ): Promise<ImportResult> {\n    if (!file) throw new BadRequestException('Falta el archivo \"file\"');\n    if (!/\\.xml$/i.test(file.originalname)) {\n      throw new BadRequestException('El archivo debe ser .xml');\n    }\n    const vId = volumeId && volumeId.trim() ? volumeId.trim() : null;\n    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname, vId);\n  }",
    ),
    (
        "  @Delete('sources/:id')\n  @ApiOperation({ summary: 'Borrar diccionario completo (solo admin)' })\n  async deleteSource(@Param('id', ParseUUIDPipe) id: string) {\n    await this.writeService.deleteSource(id);\n    return { deleted: true, sourceId: id };\n  }\n}",
        "  @Delete('sources/:id')\n  @ApiOperation({ summary: 'Borrar diccionario completo (solo admin)' })\n  async deleteSource(@Param('id', ParseUUIDPipe) id: string) {\n    await this.writeService.deleteSource(id);\n    return { deleted: true, sourceId: id };\n  }\n\n  // ---- volúmenes ----\n\n  @Post('volumes')\n  @ApiOperation({ summary: 'Crear volumen (admin)' })\n  createVolume(@Body() dto: CreateVolumeDto) {\n    return this.volumes.create(dto);\n  }\n\n  @Patch('volumes/:id')\n  @ApiOperation({ summary: 'Actualizar volumen (admin)' })\n  updateVolume(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVolumeDto) {\n    return this.volumes.update(id, dto);\n  }\n\n  @Delete('volumes/:id')\n  @ApiOperation({ summary: 'Eliminar volumen (admin). Los sources quedan sin volumen.' })\n  async deleteVolume(@Param('id', ParseUUIDPipe) id: string) {\n    await this.volumes.delete(id);\n    return { deleted: true, volumeId: id };\n  }\n}",
    ),
])
PYEOF

# ============================================================================
# FRONTEND — nuevos archivos
# ============================================================================

new_file client/src/pages/volumes.tsx <<'TSX'
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useVolumes } from '@/features/lexicon/hooks';

export function VolumesPage() {
  const { data: volumes = [], isLoading } = useVolumes();
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Tesoro Lexicográfico</h1>
        <p className="mt-1 text-muted-foreground">
          Explora los volúmenes que componen el tesoro.
        </p>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Cargando…</div>}

      {!isLoading && volumes.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Aún no hay volúmenes.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {volumes.map((v) => (
          <Link
            key={v.id}
            to={`/tesoro/volumes/${v.slug}`}
            className="group rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Layers size={14} /> {v.slug}
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold group-hover:text-primary">
              {v.title}
            </h2>
            {v.description && (
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{v.description}</p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="font-serif text-lg font-semibold">{v.sourceCount}</div>
                <div className="text-muted-foreground">diccionarios</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{v.entryCount}</div>
                <div className="text-muted-foreground">entradas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{v.senseCount}</div>
                <div className="text-muted-foreground">acepciones</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
TSX

new_file client/src/pages/volume-detail.tsx <<'TSX'
import { Link, useParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useVolume, useVolumeSources } from '@/features/lexicon/hooks';

export function VolumeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: volume, isLoading } = useVolume(slug);
  const { data: sources = [] } = useVolumeSources(slug);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!volume) return <p className="text-sm text-destructive">Volumen no encontrado.</p>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/tesoro" className="text-sm text-muted-foreground hover:text-foreground">
          ← Volúmenes
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">{volume.title}</h1>
        {volume.description && (
          <p className="mt-2 max-w-3xl text-muted-foreground">{volume.description}</p>
        )}
        {volume.methodology && (
          <details className="mt-3 rounded-lg border border-border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">Metodología</summary>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">{volume.methodology}</p>
          </details>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sources.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
            Este volumen aún no tiene diccionarios.
          </div>
        )}
        {sources.map((s) => (
          <Link
            key={s.id}
            to={`/tesoro/sources/${s.id}`}
            className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex items-start gap-3">
              <BookOpen size={18} className="mt-1 text-muted-foreground" />
              <div>
                <div className="font-serif text-lg font-semibold group-hover:text-primary">
                  {s.title ?? s.fileName ?? 'Diccionario sin título'}
                </div>
                {s.fullTitle && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.fullTitle}</p>
                )}
                <div className="mt-2 text-xs text-muted-foreground">
                  {s.entryCount} entradas · {s.senseCount} acepciones
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
TSX

new_file client/src/pages/admin/volumes-tab.tsx <<'TSX'
import { useState } from 'react';
import { Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import {
  useVolumes, useCreateVolume, useUpdateVolume, useDeleteVolume,
} from '@/features/lexicon/hooks';
import type { VolumeListItem } from '@/features/lexicon/types';

export function VolumesTab() {
  const { data: volumes = [], isLoading } = useVolumes();
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold">Volúmenes del Tesoro</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Agrupa los diccionarios por volumen y documenta su metodología.
            </p>
          </div>
          <Button onClick={() => setCreating((v) => !v)} disabled={creating}>
            <Plus size={14} /> Nuevo volumen
          </Button>
        </div>
      </Card>

      {creating && <NewVolumeCard onClose={() => setCreating(false)} />}

      {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}

      <div className="space-y-4">
        {volumes.map((v) => (
          <VolumeRow key={v.id} volume={v} />
        ))}
      </div>
    </div>
  );
}

function VolumeRow({ volume }: { volume: VolumeListItem }) {
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const del = useDeleteVolume();

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {volume.slug}
          </div>
          <h3 className="mt-1 font-serif text-xl font-semibold">{volume.title}</h3>
          <div className="mt-1 text-xs text-muted-foreground">
            {volume.sourceCount} diccionarios · {volume.entryCount} entradas · {volume.senseCount} acepciones
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
            {editing ? <X size={14} /> : 'Editar'}
          </Button>
          {confirmDel ? (
            <>
              <Button size="sm" variant="danger" onClick={() => del.mutate(volume.id)} disabled={del.isPending}>
                {del.isPending && <Loader2 size={14} className="animate-spin" />}
                Confirmar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDel(false)}>Cancelar</Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirmDel(true)} title="Eliminar">
              <Trash2 size={14} />
            </Button>
          )}
        </div>
      </div>

      {editing && <VolumeEditor volume={volume} onClose={() => setEditing(false)} />}
    </Card>
  );
}

function VolumeEditor({ volume, onClose }: { volume: VolumeListItem; onClose: () => void }) {
  const update = useUpdateVolume();
  const [form, setForm] = useState({
    title: volume.title,
    description: volume.description ?? '',
    methodology: volume.methodology ?? '',
    sortOrder: volume.sortOrder,
  });

  function save() {
    update.mutate({
      id: volume.id,
      dto: {
        title: form.title.trim(),
        description: form.description || null,
        methodology: form.methodology || null,
        sortOrder: Number(form.sortOrder),
      },
    }, { onSuccess: () => onClose() });
  }

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Título">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Orden">
          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Descripción" className="md:col-span-2">
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Metodología" className="md:col-span-2">
          <Textarea
            rows={4}
            value={form.methodology}
            onChange={(e) => setForm({ ...form, methodology: e.target.value })}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Guardar
        </Button>
      </div>
    </div>
  );
}

function NewVolumeCard({ onClose }: { onClose: () => void }) {
  const create = useCreateVolume();
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    methodology: '',
    sortOrder: 0,
  });

  function save() {
    if (!form.title.trim() || !form.slug.trim()) return;
    create.mutate({
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description || null,
      methodology: form.methodology || null,
      sortOrder: Number(form.sortOrder) || 0,
    }, { onSuccess: () => onClose() });
  }

  return (
    <Card className="border-primary/40 bg-primary/5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg font-semibold">Nuevo volumen</h3>
        <Button size="sm" variant="ghost" onClick={onClose}><X size={14} /></Button>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Título">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Slug (URL)">
          <Input
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="volumen-3"
          />
        </Field>
        <Field label="Orden">
          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Descripción" className="md:col-span-2">
          <Textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Metodología" className="md:col-span-2">
          <Textarea
            rows={3}
            value={form.methodology}
            onChange={(e) => setForm({ ...form, methodology: e.target.value })}
          />
        </Field>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button
          onClick={save}
          disabled={create.isPending || !form.title.trim() || !form.slug.trim()}
        >
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Crear
        </Button>
      </div>
    </Card>
  );
}
TSX

# ============================================================================
# FRONTEND — parches
# ============================================================================

python3 <<'PYEOF'
import sys

def patch(path, replaces, label=None):
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()
    for old, new in replaces:
        if new in c:
            continue
        if old not in c:
            sys.exit(f"  ✘ FALLO: {path}\n     patrón no encontrado: {old[:140]!r}")
        c = c.replace(old, new, 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"  ✔ parcheado: {path}" + (f" ({label})" if label else ""))

# ---- types.ts ----
patch("client/src/features/lexicon/types.ts", [
    (
        "export interface SourceListItem {\n  id: string;\n  title: string | null;\n  fullTitle: string | null;\n  fileName: string | null;\n  assignedEditorId: string | null;\n  entryCount: number;\n  headwordCount: number;\n  senseCount: number;\n  createdAt: string;\n}",
        "export interface SourceListItem {\n  id: string;\n  title: string | null;\n  fullTitle: string | null;\n  fileName: string | null;\n  assignedEditorId: string | null;\n  volumeId: string | null;\n  volumeSlug: string | null;\n  volumeTitle: string | null;\n  entryCount: number;\n  headwordCount: number;\n  senseCount: number;\n  createdAt: string;\n}",
    ),
])

# Añadir VolumeListItem / VolumeDetail al final del archivo
p = "client/src/features/lexicon/types.ts"
with open(p, 'r', encoding='utf-8') as f:
    c = f.read()
if "export interface VolumeListItem" not in c:
    c += (
        "\nexport interface VolumeListItem {\n"
        "  id: string;\n"
        "  title: string;\n"
        "  slug: string;\n"
        "  description: string | null;\n"
        "  methodology: string | null;\n"
        "  sortOrder: number;\n"
        "  sourceCount: number;\n"
        "  entryCount: number;\n"
        "  senseCount: number;\n"
        "}\n\n"
        "export type VolumeDetail = VolumeListItem;\n"
    )
    with open(p, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"  ✔ parcheado: {p} (+Volume types)")

# ---- api.ts ----
patch("client/src/features/lexicon/api.ts", [
    (
        "import type {\n  EntryDetail,\n  PaginatedEntries,\n  SearchResult,\n  SourceDetail,\n  SourceListItem,\n} from './types';",
        "import type {\n  EntryDetail,\n  PaginatedEntries,\n  SearchResult,\n  SourceDetail,\n  SourceListItem,\n  VolumeListItem,\n  VolumeDetail,\n} from './types';",
    ),
    (
        "  listSources: () => api<SourceListItem[]>('/lexicon/sources'),",
        "  listSources: (volumeId?: string) => {\n    const suffix = volumeId ? `?volumeId=${encodeURIComponent(volumeId)}` : '';\n    return api<SourceListItem[]>(`/lexicon/sources${suffix}`);\n  },",
    ),
    (
        "  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),\n};",
        "  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),\n};\n\nexport const lexiconVolumesApi = {\n  list: () => api<VolumeListItem[]>('/lexicon/volumes'),\n  get: (idOrSlug: string) => api<VolumeDetail>(`/lexicon/volumes/${encodeURIComponent(idOrSlug)}`),\n  sources: (idOrSlug: string) =>\n    api<SourceListItem[]>(`/lexicon/volumes/${encodeURIComponent(idOrSlug)}/sources`),\n};",
    ),
    (
        "  importXml: (file: File) => {\n    const fd = new FormData();\n    fd.append('file', file);\n    return api<ImportResult>('/lexicon/import', { method: 'POST', body: fd });\n  },",
        "  importXml: (file: File, volumeId?: string | null) => {\n    const fd = new FormData();\n    fd.append('file', file);\n    if (volumeId) fd.append('volumeId', volumeId);\n    return api<ImportResult>('/lexicon/import', { method: 'POST', body: fd });\n  },",
    ),
    (
        "  deleteCrossReference: (refId: string) =>\n    api(`/lexicon/cross-references/${refId}`, { method: 'DELETE' }),\n};",
        "  deleteCrossReference: (refId: string) =>\n    api(`/lexicon/cross-references/${refId}`, { method: 'DELETE' }),\n\n  // ---- volúmenes ----\n  createVolume: (dto: {\n    title: string; slug: string;\n    description?: string | null; methodology?: string | null; sortOrder?: number;\n  }) =>\n    api<VolumeListItem>('/lexicon/volumes', { method: 'POST', body: JSON.stringify(dto) }),\n\n  updateVolume: (id: string, dto: {\n    title?: string; slug?: string;\n    description?: string | null; methodology?: string | null; sortOrder?: number;\n  }) =>\n    api(`/lexicon/volumes/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),\n\n  deleteVolume: (id: string) =>\n    api(`/lexicon/volumes/${id}`, { method: 'DELETE' }),\n};",
    ),
])

# ---- hooks.ts ----
patch("client/src/features/lexicon/hooks.ts", [
    (
        "import { keepPreviousData, useQuery } from '@tanstack/react-query';\nimport { lexiconApi } from './api';",
        "import { keepPreviousData, useQuery } from '@tanstack/react-query';\nimport { lexiconApi, lexiconVolumesApi, type CatalogsResponse } from './api';",
    ),
    (
        "export function useSources() {\n  return useQuery({\n    queryKey: ['lexicon', 'sources'],\n    queryFn: lexiconApi.listSources,\n  });\n}",
        "export function useSources(volumeId?: string) {\n  return useQuery({\n    queryKey: ['lexicon', 'sources', volumeId ?? 'all'],\n    queryFn: () => lexiconApi.listSources(volumeId),\n  });\n}\n\nexport function useVolumes() {\n  return useQuery({\n    queryKey: ['lexicon', 'volumes'],\n    queryFn: lexiconVolumesApi.list,\n  });\n}\n\nexport function useVolume(idOrSlug: string | undefined) {\n  return useQuery({\n    queryKey: ['lexicon', 'volume', idOrSlug],\n    queryFn: () => lexiconVolumesApi.get(idOrSlug!),\n    enabled: !!idOrSlug,\n  });\n}\n\nexport function useVolumeSources(idOrSlug: string | undefined) {\n  return useQuery({\n    queryKey: ['lexicon', 'volume', idOrSlug, 'sources'],\n    queryFn: () => lexiconVolumesApi.sources(idOrSlug!),\n    enabled: !!idOrSlug,\n  });\n}",
    ),
    (
        "export function useImportXml() {\n  const qc = useQueryClient();\n  return useMutation({\n    mutationFn: lexiconMutations.importXml,\n    onSuccess: (r) => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      toast.success(\n        `Importado: ${r.entriesCreated} nuevas, ${r.entriesUpdated} actualizadas, ${r.entriesSkipped} respetadas`,\n      );\n    },\n    onError: (e) => toast.error(errMsg(e, 'Error al importar XML')),\n  });\n}",
        "export function useImportXml() {\n  const qc = useQueryClient();\n  return useMutation({\n    mutationFn: ({ file, volumeId }: { file: File; volumeId?: string | null }) =>\n      lexiconMutations.importXml(file, volumeId),\n    onSuccess: (r) => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      toast.success(\n        `Importado: ${r.entriesCreated} nuevas, ${r.entriesUpdated} actualizadas, ${r.entriesSkipped} respetadas`,\n      );\n    },\n    onError: (e) => toast.error(errMsg(e, 'Error al importar XML')),\n  });\n}\n\nexport function useCreateVolume() {\n  const qc = useQueryClient();\n  return useMutation({\n    mutationFn: (dto: Parameters<typeof lexiconMutations.createVolume>[0]) =>\n      lexiconMutations.createVolume(dto),\n    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      toast.success('Volumen creado');\n    },\n    onError: (e) => toast.error(errMsg(e, 'Error al crear volumen')),\n  });\n}\n\nexport function useUpdateVolume() {\n  const qc = useQueryClient();\n  return useMutation({\n    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateVolume>[1] }) =>\n      lexiconMutations.updateVolume(id, dto),\n    onSuccess: (_, v) => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volume', v.id] });\n      toast.success('Volumen actualizado');\n    },\n    onError: (e) => toast.error(errMsg(e, 'Error al actualizar volumen')),\n  });\n}\n\nexport function useDeleteVolume() {\n  const qc = useQueryClient();\n  return useMutation({\n    mutationFn: (id: string) => lexiconMutations.deleteVolume(id),\n    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      toast.success('Volumen eliminado');\n    },\n    onError: (e) => toast.error(errMsg(e, 'Error al eliminar volumen')),\n  });\n}",
    ),
    (
        "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      toast.success('Diccionario actualizado');\n    },",
        "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      toast.success('Diccionario actualizado');\n    },",
    ),
    (
        "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      toast.success('Diccionario eliminado');\n      navigate('/tesoro/sources');\n    },",
        "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });\n      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });\n      toast.success('Diccionario eliminado');\n      navigate('/tesoro/sources');\n    },",
    ),
])

# Quitar el import duplicado de CatalogEntry / CatalogsResponse al final del archivo
p = "client/src/features/lexicon/hooks.ts"
with open(p, 'r', encoding='utf-8') as f:
    c = f.read()
c = c.replace(
    "// ---- catálogos ----\nimport { lexiconCatalogsApi, type CatalogsResponse } from './api';\n",
    "// ---- catálogos ----\nimport { lexiconCatalogsApi } from './api';\n",
)
with open(p, 'w', encoding='utf-8') as f:
    f.write(c)

# ---- features/tesoro/routes.tsx (volúmenes como landing) ----
patch("client/src/features/tesoro/routes.tsx", [
    (
        "    // ---- públicas ----\n    { index: true, ...lazyPage(() => import('@/pages/home'), 'HomePage') },\n    { path: 'sources', ...lazyPage(() => import('@/pages/sources'), 'SourcesPage') },",
        "    // ---- públicas ----\n    { index: true, ...lazyPage(() => import('@/pages/volumes'), 'VolumesPage') },\n    { path: 'volumes/:slug', ...lazyPage(() => import('@/pages/volume-detail'), 'VolumeDetailPage') },\n    { path: 'sources', ...lazyPage(() => import('@/pages/sources'), 'SourcesPage') },",
    ),
])

# ---- pages/admin/index.tsx (nueva pestaña Volúmenes) ----
patch("client/src/pages/admin/index.tsx", [
    (
        "import { FileUp, Users, LibraryBig } from 'lucide-react';\nimport { ImportTab } from './import-tab';\nimport { UsersTab } from './users-tab';\nimport { SourcesTab } from './sources-tab';",
        "import { FileUp, Users, LibraryBig, Layers } from 'lucide-react';\nimport { ImportTab } from './import-tab';\nimport { UsersTab } from './users-tab';\nimport { SourcesTab } from './sources-tab';\nimport { VolumesTab } from './volumes-tab';",
    ),
    (
        "type Tab = 'import' | 'users' | 'sources';\n\nconst tabs: Array<{ id: Tab; label: string; icon: typeof FileUp }> = [\n  { id: 'import', label: 'Importar XML', icon: FileUp },\n  { id: 'users', label: 'Usuarios', icon: Users },\n  { id: 'sources', label: 'Diccionarios', icon: LibraryBig },\n];",
        "type Tab = 'import' | 'users' | 'sources' | 'volumes';\n\nconst tabs: Array<{ id: Tab; label: string; icon: typeof FileUp }> = [\n  { id: 'import', label: 'Importar XML', icon: FileUp },\n  { id: 'users', label: 'Usuarios', icon: Users },\n  { id: 'sources', label: 'Diccionarios', icon: LibraryBig },\n  { id: 'volumes', label: 'Volúmenes', icon: Layers },\n];",
    ),
    (
        "        {tab === 'sources' && <SourcesTab />}\n      </div>",
        "        {tab === 'sources' && <SourcesTab />}\n        {tab === 'volumes' && <VolumesTab />}\n      </div>",
    ),
])

# ---- pages/source-detail.tsx (breadcrumb de volumen) ----
patch("client/src/pages/source-detail.tsx", [
    (
        "      <div>\n        <Link to=\"/tesoro/sources\" className=\"text-sm text-muted-foreground hover:text-foreground\">\n          ← Diccionarios\n        </Link>",
        "      <div>\n        {source.volumeSlug && source.volumeTitle ? (\n          <Link\n            to={`/tesoro/volumes/${source.volumeSlug}`}\n            className=\"text-sm text-muted-foreground hover:text-foreground\"\n          >\n            ← {source.volumeTitle}\n          </Link>\n        ) : (\n          <Link to=\"/tesoro/sources\" className=\"text-sm text-muted-foreground hover:text-foreground\">\n            ← Diccionarios\n          </Link>\n        )}",
    ),
])
PYEOF

# ============================================================================
# FRONTEND — import-tab.tsx (reescritura con selector de volumen)
# ============================================================================

backup client/src/pages/admin/import-tab.tsx
cat > client/src/pages/admin/import-tab.tsx <<'TSX'
import { useState, type ChangeEvent, type DragEvent } from 'react';
import { FileUp, Loader2, UploadCloud } from 'lucide-react';
import { Card, Button, Field, Select } from '@/components/ui/primitives';
import { useImportXml, useVolumes } from '@/features/lexicon/hooks';
import { cn } from '@/lib/utils';

export function ImportTab() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [volumeId, setVolumeId] = useState<string>('');
  const { data: volumes = [] } = useVolumes();
  const importMut = useImportXml();

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!/\.xml$/i.test(f.name)) return;
    setFile(f);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
  }

  async function doImport() {
    if (!file) return;
    await importMut.mutateAsync({ file, volumeId: volumeId || null });
    setFile(null);
    // conservamos volumeId: suele importarse varios archivos del mismo volumen
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-serif text-xl font-semibold">Importar diccionario XDXF</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Si el archivo ya existe (mismo nombre), las entradas no editadas se
          actualizan y las editadas se respetan. Las nuevas se añaden.
        </p>

        <div className="mt-4 max-w-md">
          <Field label="Volumen destino">
            <Select value={volumeId} onChange={(e) => setVolumeId(e.target.value)}>
              <option value="">— Volumen por defecto (Vol. II) —</option>
              {volumes.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} ({v.slug})
                </option>
              ))}
            </Select>
          </Field>
          <p className="mt-1 text-xs text-muted-foreground">
            Por defecto los diccionarios TLEAM se asignan al Volumen II. Para el
            Volumen I (base de datos histórica) selecciónalo explícitamente.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'mt-6 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-12 transition',
            dragging ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
          )}
        >
          <UploadCloud size={32} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Arrastra un archivo <code className="rounded bg-card px-1">.xml</code> aquí
          </p>
          <label className="cursor-pointer text-sm font-medium text-primary hover:underline">
            o selecciona un archivo
            <input type="file" accept=".xml" className="hidden" onChange={onPick} />
          </label>
          {file && (
            <div className="mt-3 flex items-center gap-2 rounded-md bg-card px-3 py-1.5 text-sm">
              <FileUp size={14} />
              <span>{file.name}</span>
              <span className="text-xs text-muted-foreground">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <Button onClick={doImport} disabled={!file || importMut.isPending}>
            {importMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Importar
          </Button>
        </div>
      </Card>
    </div>
  );
}
TSX
echo "  ✔ reescrito: client/src/pages/admin/import-tab.tsx"

# ============================================================================
# FRONTEND — source-edit.tsx (selector de volumen)
# ============================================================================

python3 <<'PYEOF'
import sys

def patch(path, replaces, label=None):
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()
    for old, new in replaces:
        if new in c:
            continue
        if old not in c:
            sys.exit(f"  ✘ FALLO: {path}\n     patrón no encontrado: {old[:140]!r}")
        c = c.replace(old, new, 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"  ✔ parcheado: {path}" + (f" ({label})" if label else ""))

p = "client/src/pages/source-edit.tsx"

patch(p, [
    # 1. Importar Select y useVolumes
    (
        "import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';",
        "import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';",
    ),
    (
        "import { useSource, useExportSource, useUpdateSource } from '@/features/lexicon/hooks';",
        "import { useSource, useExportSource, useUpdateSource, useVolumes } from '@/features/lexicon/hooks';",
    ),
    # 2. Añadir useVolumes y volumeId al form
    (
        "  const update = useUpdateSource(id!);\n  const exp = useExportSource();",
        "  const update = useUpdateSource(id!);\n  const exp = useExportSource();\n  const { data: volumes = [] } = useVolumes();",
    ),
    (
        "  const [form, setForm] = useState({\n    title: '',\n    fullTitle: '',\n    publisher: '',\n    publishingPlace: '',\n    publishingDate: '',\n    remarks: '',\n    description: '',\n  });",
        "  const [form, setForm] = useState({\n    title: '',\n    fullTitle: '',\n    publisher: '',\n    publishingPlace: '',\n    publishingDate: '',\n    remarks: '',\n    description: '',\n    volumeId: '',\n  });",
    ),
    (
        "      setForm({\n        title: source.title ?? '',\n        fullTitle: source.fullTitle ?? '',\n        publisher: source.publisher ?? '',\n        publishingPlace: source.publishingPlace ?? '',\n        publishingDate: source.publishingDate ?? '',\n        remarks: source.remarks ?? '',\n        description: source.description ?? '',\n      });",
        "      setForm({\n        title: source.title ?? '',\n        fullTitle: source.fullTitle ?? '',\n        publisher: source.publisher ?? '',\n        publishingPlace: source.publishingPlace ?? '',\n        publishingDate: source.publishingDate ?? '',\n        remarks: source.remarks ?? '',\n        description: source.description ?? '',\n        volumeId: source.volumeId ?? '',\n      });",
    ),
    # 3. Enviar volumeId al guardar
    (
        "      remarks: form.remarks || null,\n      description: form.description || null,\n    });\n  }",
        "      remarks: form.remarks || null,\n      description: form.description || null,\n      volumeId: form.volumeId || null,\n    });\n  }",
    ),
    # 4. Selector de volumen en el grid del formulario
    (
        "          <Field label=\"Título\" className=\"md:col-span-2\">",
        "          <Field label=\"Volumen\" className=\"md:col-span-2\">\n            <Select\n              value={form.volumeId}\n              onChange={(e) => setForm({ ...form, volumeId: e.target.value })}\n            >\n              <option value=\"\">— Sin volumen —</option>\n              {volumes.map((v) => (\n                <option key={v.id} value={v.id}>{v.title} ({v.slug})</option>\n              ))}\n            </Select>\n          </Field>\n          <Field label=\"Título\" className=\"md:col-span-2\">",
    ),
])
PYEOF

# ============================================================================
# FIN
# ============================================================================
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo " ✔ Fase 2 (Volúmenes) aplicada"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Backups:      $BACKUP/"
echo ""
echo "Siguiente paso:"
echo ""
echo "  1) Verificar tipos:"
echo "     (cd server && npx tsc -p tsconfig.json --noEmit)"
echo "     (cd client && npx tsc -b --noEmit)"
echo ""
echo "  2) Ejecutar migración:"
echo "     (cd server && npm run migration:run)"
echo ""
echo "  3) Verificación post-migración:"
echo "     psql \"\$DATABASE_URL\" -c 'SELECT v.slug, COUNT(ds.id) FROM volumes v LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id GROUP BY v.slug ORDER BY v.slug;'"
echo ""
echo "  4) Levantar y probar /tesoro (debe mostrar Volumen I y Volumen II)"
echo ""
echo "Para revertir todo:  cp -r $BACKUP/* ."
echo ""
