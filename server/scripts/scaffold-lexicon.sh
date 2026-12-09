#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# Guard: aborta si ya hay migraciones aplicadas
# ============================================================
APPLIED=$(node -e '
require("dotenv").config();
const { Client } = require("pg");
(async () => {
  const c = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  try {
    await c.connect();
    const r = await c.query(
      "SELECT COUNT(*) FROM typeorm_migrations WHERE name LIKE $1",
      ["%CreateLexiconSchema%"],
    );
    console.log(r.rows[0].count);
  } catch { console.log("0"); }
  finally { try { await c.end(); } catch {} }
})();
' 2>/dev/null || echo "0")

if [ "$APPLIED" != "0" ]; then
  echo "⚠️  Ya hay migraciones aplicadas (CreateLexiconSchema está en typeorm_migrations)."
  echo "   Este script asume BD limpia. Para continuar, revierte primero:"
  echo "     npm run migration:revert    # x2 (EnablePgTrgm y CreateLexiconSchema)"
  echo "   O si prefieres empezar de cero:"
  echo "     psql -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'"
  exit 1
fi

echo "================================================================"
echo "  1/5  Limpiando migraciones previas"
echo "================================================================"
find src/database/migrations -maxdepth 1 \( -name '*-CreateLexiconSchema.ts' -o -name '*-EnablePgTrgm.ts' -o -name '*-AddUsersAndEditorAssignments.ts' \) -delete 2>/dev/null || true
echo "OK"

echo
echo "================================================================"
echo "  2/5  Recreando src/modules/lexicon (F2 lectura + preparación F1/F3/F4)"
echo "================================================================"

ROOT="src/modules/lexicon"
rm -rf "$ROOT"
mkdir -p \
  "$ROOT/domain/models" \
  "$ROOT/domain/repositories" \
  "$ROOT/application/dto" \
  "$ROOT/application/services" \
  "$ROOT/infrastructure/parsing" \
  "$ROOT/infrastructure/persistence/typeorm/entities"

AUTH="src/modules/auth"
mkdir -p "$AUTH/infrastructure/persistence/typeorm/entities"

# ------------------------------------------------------------------
# DOMAIN · MODELS
# ------------------------------------------------------------------
cat > "$ROOT/domain/models/dictionary-source.model.ts" <<'EOF'
export interface DictionarySource {
  id: string;
  title: string | null;
  fullTitle: string | null;
  originalDateCent: string | null;
  publishingPlace: string | null;
  publisher: string | null;
  publishingDate: string | null;
  dictEdition: string | null;
  dictSrcUrl: string | null;
  geoIso: string | null;
  remarks: string | null;
  projectName: string | null;
  transcriptionAuthor: string | null;
  transcriptionDate: string | null;
  revisionAuthor: string | null;
  revisionDate: string | null;
  description: string | null;
  fileName: string | null;
  assignedEditorId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
EOF

cat > "$ROOT/domain/models/lexical-entry.model.ts" <<'EOF'
export interface LexicalEntry {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  sortOrder: number;
  infoText: string | null;
  rawXml: string | null;
  manuallyEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}
EOF

cat > "$ROOT/domain/models/headword.model.ts" <<'EOF'
export interface Headword {
  id: string;
  entryId: string;
  regForm: string | null;
  displayForm: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}
EOF

cat > "$ROOT/domain/models/sense.model.ts" <<'EOF'
export interface Sense {
  id: string;
  entryId: string;
  externalId: string | null;
  senseNumber: number;
  grammaticalCategoryId: string | null;
  semanticCategoryId: string | null;
  geographicUsageId: string | null;
  definitionText: string | null;
  etymology: string | null;
  createdAt: Date;
  updatedAt: Date;
}
EOF

cat > "$ROOT/domain/models/catalog.model.ts" <<'EOF'
export interface GrammaticalCategory { id: string; code: string; label: string; }
export interface SemanticCategory { id: string; code: string; label: string; }
export interface GeographicUsage { id: string; code: string; label: string; }
EOF

cat > "$ROOT/domain/models/cross-reference.model.ts" <<'EOF'
export interface CrossReference {
  id: string;
  senseId: string;
  targetText: string;
  targetHeadwordId: string | null;
  createdAt: Date;
}
EOF

cat > "$AUTH/infrastructure/persistence/typeorm/entities/user.model.ts" <<'EOF'
export enum UserRole {
  Admin = 'admin',
  Editor = 'editor',
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
EOF

# ------------------------------------------------------------------
# DOMAIN · REPOSITORIES
# ------------------------------------------------------------------
cat > "$ROOT/domain/repositories/lexical-entry.repository.ts" <<'EOF'
import { LexicalEntry } from '../models/lexical-entry.model';

export interface LexicalEntryRepository {
  createMany(entries: Omit<LexicalEntry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<LexicalEntry[]>;
  findBySource(sourceId: string): Promise<LexicalEntry[]>;
}
EOF

cat > "$ROOT/domain/repositories/dictionary-source.repository.ts" <<'EOF'
import { DictionarySource } from '../models/dictionary-source.model';

export interface DictionarySourceRepository {
  create(data: Omit<DictionarySource, 'id' | 'createdAt' | 'updatedAt'>): Promise<DictionarySource>;
  findById(id: string): Promise<DictionarySource | null>;
}
EOF

# ------------------------------------------------------------------
# APPLICATION · DTOs
# ------------------------------------------------------------------
cat > "$ROOT/application/dto/parsed-entry.dto.ts" <<'EOF'
export interface ParsedHeadword { regForm: string | null; displayForm: string; }

export interface ParsedSense {
  externalId: string | null;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  etymology: string | null;
  crossReferences: string[];
}

export interface ParsedEntry {
  externalId: string;
  parentExternalId: string | null;
  sortOrder: number;
  infoText: string | null;
  rawXml: string;
  headwords: ParsedHeadword[];
  senses: ParsedSense[];
}

export interface ParsedSource {
  title: string | null; fullTitle: string | null; originalDateCent: string | null;
  publishingPlace: string | null; publisher: string | null; publishingDate: string | null;
  dictEdition: string | null; dictSrcUrl: string | null; geoIso: string | null;
  remarks: string | null; projectName: string | null;
  transcriptionAuthor: string | null; transcriptionDate: string | null;
  revisionAuthor: string | null; revisionDate: string | null;
  description: string | null; fileName: string;
}

export interface ParsedDocument { source: ParsedSource; entries: ParsedEntry[]; }
EOF

cat > "$ROOT/application/dto/lexicon-response.dto.ts" <<'EOF'
export interface SourceListItemDto {
  id: string;
  title: string | null;
  fullTitle: string | null;
  fileName: string | null;
  assignedEditorId: string | null;
  entryCount: number;
  headwordCount: number;
  senseCount: number;
  createdAt: string;
}

export interface SourceDetailDto extends SourceListItemDto {
  publisher: string | null;
  publishingPlace: string | null;
  publishingDate: string | null;
  dictEdition: string | null;
  dictSrcUrl: string | null;
  geoIso: string | null;
  remarks: string | null;
  description: string | null;
}

export interface EntryListItemDto {
  id: string;
  externalId: string | null;
  headwords: string[];
  infoText: string | null;
  senseCount: number;
  manuallyEdited: boolean;
  hasChildren: boolean;
}

export interface PaginatedEntriesDto {
  data: EntryListItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CrossReferenceDto { text: string; targetHeadwordId: string | null; }

export interface SenseDto {
  id: string;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  etymology: string | null;
  crossReferences: CrossReferenceDto[];
}

export interface HeadwordDto { id: string; displayForm: string; regForm: string | null; }

export interface ChildEntryDto { id: string; displayForm: string; }

export interface EntryDetailDto {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  headwords: HeadwordDto[];
  infoText: string | null;
  senses: SenseDto[];
  children: ChildEntryDto[];
  manuallyEdited: boolean;
}

export interface SearchResultDto {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
}
EOF

cat > "$ROOT/application/dto/query.dto.ts" <<'EOF'
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 200 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200)
  limit?: number = 50;

  @ApiPropertyOptional({ description: 'Búsqueda por subcadena en el lema' })
  @IsOptional() @IsString()
  q?: string;
}

export class SearchQueryDto {
  @ApiPropertyOptional({ description: 'Término a buscar (fuzzy)' })
  @IsString()
  q!: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit?: number = 20;
}
EOF

# ------------------------------------------------------------------
# INFRASTRUCTURE · ENTIDADES TypeORM
# ------------------------------------------------------------------
cat > "$AUTH/infrastructure/persistence/typeorm/entities/user.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { User, UserRole } from './user.model';

@Entity('users')
@Index('uq_users_email', ['email'], { unique: true })
export class UserEntity implements User {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ type: 'varchar', length: 255 }) email: string;
  @Column({ name: 'password_hash', type: 'varchar', length: 255 }) passwordHash: string;
  @Column({ type: 'enum', enum: UserRole, default: UserRole.Editor }) role: UserRole;
  @Column({ name: 'is_active', type: 'boolean', default: true }) isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/dictionary-source.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { DictionarySource } from '../../../../domain/models/dictionary-source.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { UserEntity } from '../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity';

@Entity('dictionary_sources')
@Index('idx_dictionary_sources_assigned', ['assignedEditorId'])
export class DictionarySourceEntity implements DictionarySource {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) title: string | null;
  @Column({ type: 'text', nullable: true }) fullTitle: string | null;
  @Column({ name: 'original_date_cent', type: 'varchar', length: 20, nullable: true }) originalDateCent: string | null;
  @Column({ name: 'publishing_place', type: 'varchar', length: 255, nullable: true }) publishingPlace: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) publisher: string | null;
  @Column({ name: 'publishing_date', type: 'varchar', length: 50, nullable: true }) publishingDate: string | null;
  @Column({ name: 'dict_edition', type: 'varchar', length: 100, nullable: true }) dictEdition: string | null;
  @Column({ name: 'dict_src_url', type: 'varchar', length: 500, nullable: true }) dictSrcUrl: string | null;
  @Column({ name: 'geo_iso', type: 'varchar', length: 10, nullable: true }) geoIso: string | null;
  @Column({ type: 'text', nullable: true }) remarks: string | null;
  @Column({ name: 'project_name', type: 'varchar', length: 255, nullable: true }) projectName: string | null;
  @Column({ name: 'transcription_author', type: 'varchar', length: 255, nullable: true }) transcriptionAuthor: string | null;
  @Column({ name: 'transcription_date', type: 'varchar', length: 50, nullable: true }) transcriptionDate: string | null;
  @Column({ name: 'revision_author', type: 'varchar', length: 255, nullable: true }) revisionAuthor: string | null;
  @Column({ name: 'revision_date', type: 'varchar', length: 50, nullable: true }) revisionDate: string | null;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true }) fileName: string | null;

  @Column({ name: 'assigned_editor_id', type: 'uuid', nullable: true }) assignedEditorId: string | null;
  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_editor_id' }) assignedEditor: UserEntity | null;

  @OneToMany(() => LexicalEntryEntity, (e) => e.source) entries: LexicalEntryEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/lexical-entry.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LexicalEntry } from '../../../../domain/models/lexical-entry.model';
import { DictionarySourceEntity } from './dictionary-source.entity';
import { HeadwordEntity } from './headword.entity';
import { SenseEntity } from './sense.entity';

@Entity('lexical_entries')
@Index('uq_lexical_entries_source_external', ['sourceId', 'externalId'], { unique: true })
@Index('idx_lexical_entries_parent', ['parentId'])
export class LexicalEntryEntity implements LexicalEntry {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'source_id', type: 'uuid' }) sourceId: string;
  @ManyToOne(() => DictionarySourceEntity, (s) => s.entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'source_id' }) source: DictionarySourceEntity;

  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;

  @Column({ name: 'parent_id', type: 'uuid', nullable: true }) parentId: string | null;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.children, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_id' }) parent: LexicalEntryEntity | null;
  @OneToMany(() => LexicalEntryEntity, (e) => e.parent) children: LexicalEntryEntity[];

  @Column({ name: 'sort_order', type: 'int' }) sortOrder: number;
  @Column({ name: 'info_text', type: 'text', nullable: true }) infoText: string | null;
  @Column({ name: 'raw_xml', type: 'text', nullable: true }) rawXml: string | null;
  @Column({ name: 'manually_edited', type: 'boolean', default: false }) manuallyEdited: boolean;

  @OneToMany(() => HeadwordEntity, (h) => h.entry) headwords: HeadwordEntity[];
  @OneToMany(() => SenseEntity, (s) => s.entry) senses: SenseEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/headword.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Headword } from '../../../../domain/models/headword.model';
import { LexicalEntryEntity } from './lexical-entry.entity';

@Entity('headwords')
@Index('idx_headwords_entry', ['entryId'])
@Index('idx_headwords_display', ['displayForm'])
@Index('idx_headwords_display_trgm', { synchronize: false })
export class HeadwordEntity implements Headword {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'entry_id', type: 'uuid' }) entryId: string;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.headwords, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' }) entry: LexicalEntryEntity;

  @Column({ name: 'reg_form', type: 'varchar', length: 255, nullable: true }) regForm: string | null;
  @Column({ name: 'display_form', type: 'varchar', length: 500 }) displayForm: string;
  @Column({ type: 'int' }) position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/sense.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Sense } from '../../../../domain/models/sense.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { GrammaticalCategoryEntity } from './grammatical-category.entity';
import { SemanticCategoryEntity } from './semantic-category.entity';
import { GeographicUsageEntity } from './geographic-usage.entity';
import { CrossReferenceEntity } from './cross-reference.entity';

@Entity('senses')
@Index('idx_senses_entry', ['entryId'])
export class SenseEntity implements Sense {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'entry_id', type: 'uuid' }) entryId: string;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.senses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' }) entry: LexicalEntryEntity;

  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;
  @Column({ name: 'sense_number', type: 'int' }) senseNumber: number;

  @Column({ name: 'grammatical_category_id', type: 'uuid', nullable: true }) grammaticalCategoryId: string | null;
  @ManyToOne(() => GrammaticalCategoryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'grammatical_category_id' }) grammaticalCategory: GrammaticalCategoryEntity | null;

  @Column({ name: 'semantic_category_id', type: 'uuid', nullable: true }) semanticCategoryId: string | null;
  @ManyToOne(() => SemanticCategoryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'semantic_category_id' }) semanticCategory: SemanticCategoryEntity | null;

  @Column({ name: 'geographic_usage_id', type: 'uuid', nullable: true }) geographicUsageId: string | null;
  @ManyToOne(() => GeographicUsageEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'geographic_usage_id' }) geographicUsage: GeographicUsageEntity | null;

  @Column({ name: 'definition_text', type: 'text', nullable: true }) definitionText: string | null;
  @Column({ type: 'text', nullable: true }) etymology: string | null;

  @OneToMany(() => CrossReferenceEntity, (c) => c.sense) crossReferences: CrossReferenceEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/grammatical-category.entity.ts" <<'EOF'
import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { GrammaticalCategory } from '../../../../domain/models/catalog.model';

@Entity('grammatical_categories')
@Index('uq_grammatical_categories_code', ['code'], { unique: true })
export class GrammaticalCategoryEntity implements GrammaticalCategory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 100 }) code: string;
  @Column({ type: 'varchar', length: 150 }) label: string;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/semantic-category.entity.ts" <<'EOF'
import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { SemanticCategory } from '../../../../domain/models/catalog.model';

@Entity('semantic_categories')
@Index('uq_semantic_categories_code', ['code'], { unique: true })
export class SemanticCategoryEntity implements SemanticCategory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 150 }) code: string;
  @Column({ type: 'varchar', length: 200 }) label: string;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/geographic-usage.entity.ts" <<'EOF'
import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { GeographicUsage } from '../../../../domain/models/catalog.model';

@Entity('geographic_usages')
@Index('uq_geographic_usages_code', ['code'], { unique: true })
export class GeographicUsageEntity implements GeographicUsage {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 100 }) code: string;
  @Column({ type: 'varchar', length: 150 }) label: string;
}
EOF

cat > "$ROOT/infrastructure/persistence/typeorm/entities/cross-reference.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn,
} from 'typeorm';
import { CrossReference } from '../../../../domain/models/cross-reference.model';
import { SenseEntity } from './sense.entity';
import { HeadwordEntity } from './headword.entity';

@Entity('cross_references')
@Index('idx_cross_references_sense', ['senseId'])
@Index('idx_cross_references_target', ['targetHeadwordId'])
export class CrossReferenceEntity implements CrossReference {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'sense_id', type: 'uuid' }) senseId: string;
  @ManyToOne(() => SenseEntity, (s) => s.crossReferences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sense_id' }) sense: SenseEntity;

  @Column({ name: 'target_text', type: 'varchar', length: 255 }) targetText: string;

  @Column({ name: 'target_headword_id', type: 'uuid', nullable: true }) targetHeadwordId: string | null;
  @ManyToOne(() => HeadwordEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'target_headword_id' }) targetHeadword: HeadwordEntity | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}
EOF

# ------------------------------------------------------------------
# INFRASTRUCTURE · PARSER XDXF
# ------------------------------------------------------------------
cat > "$ROOT/infrastructure/parsing/xdxf-parser.service.ts" <<'EOF'
import { Injectable } from '@nestjs/common';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import type { Element as XmlElement, Node as XmlNode } from '@xmldom/xmldom';
import {
  ParsedDocument, ParsedEntry, ParsedHeadword, ParsedSense, ParsedSource,
} from '../../application/dto/parsed-entry.dto';

@Injectable()
export class XdxfParserService {
  parse(xmlContent: string, fileName: string): ParsedDocument {
    const doc = new DOMParser().parseFromString(xmlContent, 'text/xml');
    if (!doc?.documentElement || doc.documentElement.nodeName === 'parsererror') {
      throw new Error(`XML inválido: no se pudo parsear "${fileName}"`);
    }
    const source = this.parseMeta(doc.documentElement);
    source.fileName = fileName;
    const entries: ParsedEntry[] = [];
    const lexicon = this.firstChildByTag(doc.documentElement, 'lexicon');
    if (lexicon) {
      let order = 0;
      for (const ar of this.childrenByTag(lexicon, 'ar')) {
        this.parseEntry(ar, null, entries, () => order++);
      }
    }
    return { source, entries };
  }

  private parseMeta(root: XmlElement): ParsedSource {
    const meta = this.firstChildByTag(root, 'meta_info');
    if (!meta) {
      return {
        title: null, fullTitle: null, originalDateCent: null, publishingPlace: null,
        publisher: null, publishingDate: null, dictEdition: null, dictSrcUrl: null,
        geoIso: null, remarks: null, projectName: null, transcriptionAuthor: null,
        transcriptionDate: null, revisionAuthor: null, revisionDate: null,
        description: null, fileName: '',
      };
    }
    return {
      title: this.text(meta, 'title'),
      fullTitle: this.text(meta, 'full_title'),
      originalDateCent: this.attr(this.firstChildByTag(meta, 'original_date'), 'cent'),
      publishingPlace: this.text(meta, 'publishing_place'),
      publisher: this.text(meta, 'publisher'),
      publishingDate: this.text(meta, 'publishing_date'),
      dictEdition: this.text(meta, 'dict_edition'),
      dictSrcUrl: this.nestedTextOrHref(meta, 'dict_src_url', 'a'),
      geoIso: this.attr(this.firstChildByTag(meta, 'geo'), 'iso'),
      remarks: this.text(meta, 'remarks'),
      projectName: this.text(meta, 'project_name'),
      transcriptionAuthor: this.text(meta, 'transcription_author'),
      transcriptionDate: this.text(meta, 'transcription_date'),
      revisionAuthor: this.text(meta, 'revision_author'),
      revisionDate: this.text(meta, 'revision_date'),
      description: this.nestedTextOrHref(meta, 'description', 'a'),
      fileName: '',
    };
  }

  private parseEntry(
    node: XmlElement, parentExternalId: string | null,
    out: ParsedEntry[], nextOrder: () => number,
  ): void {
    const externalId = node.getAttribute('id')?.trim();
    if (!externalId) return;
    const headwords: ParsedHeadword[] = [];
    for (const k of this.childrenByTag(node, 'k')) {
      headwords.push({
        regForm: k.getAttribute('reg')?.trim() || null,
        displayForm: (k.textContent ?? '').trim(),
      });
    }
    const senses: ParsedSense[] = [];
    for (const def of this.childrenByTag(node, 'def')) {
      const deftextEl = this.firstChildByTag(def, 'deftext');
      senses.push({
        externalId: def.getAttribute('id')?.trim() || null,
        senseNumber: this.parseInt(def.getAttribute('n'), 1),
        grammaticalCategory: this.attr(this.firstChildByTag(def, 'gr'), 'val'),
        semanticCategory: this.attr(this.firstChildByTag(def, 'categ'), 'val'),
        geographicUsage: this.attr(this.firstChildByTag(def, 'geo'), 'val'),
        definitionText: deftextEl ? this.cleanText(deftextEl.textContent) : null,
        etymology: this.attr(this.firstChildByTag(def, 'etym'), 'val'),
        crossReferences: this.collectKrefs(def),
      });
    }
    out.push({
      externalId, parentExternalId, sortOrder: nextOrder(),
      infoText: this.directText(node, 'info'),
      rawXml: this.serialize(node), headwords, senses,
    });
    for (const childAr of this.childrenByTag(node, 'ar')) {
      this.parseEntry(childAr, externalId, out, nextOrder);
    }
  }

  private firstChildByTag(parent: XmlNode | null, tag: string): XmlElement | null {
    if (!parent?.childNodes) return null;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const n = parent.childNodes.item(i);
      if (n?.nodeType === 1 && (n as XmlElement).tagName === tag) return n as XmlElement;
    }
    return null;
  }
  private childrenByTag(parent: XmlNode | null, tag: string): XmlElement[] {
    const out: XmlElement[] = [];
    if (!parent?.childNodes) return out;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const n = parent.childNodes.item(i);
      if (n?.nodeType === 1 && (n as XmlElement).tagName === tag) out.push(n as XmlElement);
    }
    return out;
  }
  private text(parent: XmlElement, tag: string): string | null {
    return this.cleanText(this.firstChildByTag(parent, tag)?.textContent);
  }
  private directText(parent: XmlElement, tag: string): string | null { return this.text(parent, tag); }
  private nestedTextOrHref(parent: XmlElement, tag: string, inner: string): string | null {
    const outer = this.firstChildByTag(parent, tag);
    if (!outer) return null;
    const innerEl = this.firstChildByTag(outer, inner);
    if (innerEl) {
      const href = innerEl.getAttribute('href');
      if (href && href.trim()) return href.trim();
      return this.cleanText(innerEl.textContent);
    }
    return this.cleanText(outer.textContent);
  }
  private attr(node: XmlElement | null, name: string): string | null {
    const v = node?.getAttribute(name)?.trim();
    return v || null;
  }
  private cleanText(text: string | null | undefined): string | null {
    if (!text) return null;
    const cleaned = text.replace(/\s+/g, ' ').trim();
    return cleaned || null;
  }
  private parseInt(v: string | null, fallback: number): number {
    const n = parseInt(v ?? '', 10);
    return Number.isFinite(n) ? n : fallback;
  }
  private collectKrefs(def: XmlElement): string[] {
    const out: string[] = [];
    for (const kref of this.descendantsByTag(def, 'kref')) {
      const t = this.cleanText(kref.textContent);
      if (t) out.push(t);
    }
    return out;
  }
  private descendantsByTag(parent: XmlNode, tag: string): XmlElement[] {
    const out: XmlElement[] = [];
    const walk = (n: XmlNode) => {
      if (!n.childNodes) return;
      for (let i = 0; i < n.childNodes.length; i++) {
        const c = n.childNodes.item(i);
        if (!c || c.nodeType !== 1) continue;
        const el = c as XmlElement;
        if (el.tagName === tag) out.push(el);
        walk(el);
      }
    };
    walk(parent);
    return out;
  }
  private serialize(node: XmlElement): string {
    return new XMLSerializer().serializeToString(node);
  }
}
EOF

# ------------------------------------------------------------------
# APPLICATION · IMPORT SERVICE (respetando manuallyEdited)
# ------------------------------------------------------------------
cat > "$ROOT/application/services/lexicon-import.service.ts" <<'EOF'
import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import { XdxfParserService } from '../../infrastructure/parsing/xdxf-parser.service';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from '../../infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from '../../infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from '../../infrastructure/persistence/typeorm/entities/sense.entity';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CrossReferenceEntity } from '../../infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { ParsedEntry, ParsedSource } from '../dto/parsed-entry.dto';

export interface ImportResult {
  sourceId: string;
  entriesCreated: number;
  entriesUpdated: number;
  entriesSkipped: number;
  headwords: number;
  senses: number;
  crossReferences: number;
  crossReferencesResolved: number;
  durationMs: number;
}

@Injectable()
export class LexiconImportService {
  private readonly logger = new Logger(LexiconImportService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly parser: XdxfParserService,
  ) {}

  async importXml(xmlContent: string, fileName: string): Promise<ImportResult> {
    const started = Date.now();
    const parsed = this.parser.parse(xmlContent, fileName);
    this.logger.log(`Parseadas ${parsed.entries.length} entradas de "${fileName}"`);

    return this.dataSource.transaction(async (manager) => {
      const source = await this.upsertSource(manager, parsed.source);

      const idByExternal = new Map<string, string>();
      let created = 0, updated = 0, skipped = 0;
      let headwords = 0, senses = 0, refs = 0;

      for (const pe of this.topologicalOrder(parsed.entries)) {
        const parentId = pe.parentExternalId
          ? idByExternal.get(pe.parentExternalId) ?? null
          : null;

        const existing = await manager.findOne(LexicalEntryEntity, {
          where: { sourceId: source.id, externalId: pe.externalId },
        });

        // Reimport respetuoso: si la entrada fue editada a mano, se skippea completa.
        if (existing?.manuallyEdited) {
          idByExternal.set(pe.externalId, existing.id);
          skipped++;
          continue;
        }

        let entry: LexicalEntryEntity;
        if (existing) {
          // Se borran hijos y se reinsertan. No se toca la entry en sí.
          await manager.delete(SenseEntity, { entryId: existing.id });
          await manager.delete(HeadwordEntity, { entryId: existing.id });
          existing.parentId = parentId;
          existing.sortOrder = pe.sortOrder;
          existing.infoText = pe.infoText;
          existing.rawXml = pe.rawXml;
          entry = await manager.save(existing);
          updated++;
        } else {
          entry = await manager.save(
            manager.create(LexicalEntryEntity, {
              sourceId: source.id,
              externalId: pe.externalId,
              parentId,
              sortOrder: pe.sortOrder,
              infoText: pe.infoText,
              rawXml: pe.rawXml,
              manuallyEdited: false,
            }),
          );
          created++;
        }
        idByExternal.set(pe.externalId, entry.id);

        for (let i = 0; i < pe.headwords.length; i++) {
          await manager.save(
            manager.create(HeadwordEntity, {
              entryId: entry.id,
              regForm: pe.headwords[i].regForm,
              displayForm: pe.headwords[i].displayForm,
              position: i,
            }),
          );
          headwords++;
        }

        for (const ps of pe.senses) {
          const gram = ps.grammaticalCategory
            ? await this.upsertCatalog(manager, GrammaticalCategoryEntity, ps.grammaticalCategory)
            : null;
          const sem = ps.semanticCategory
            ? await this.upsertCatalog(manager, SemanticCategoryEntity, ps.semanticCategory)
            : null;
          const geo = ps.geographicUsage
            ? await this.upsertCatalog(manager, GeographicUsageEntity, ps.geographicUsage)
            : null;

          const sense = await manager.save(
            manager.create(SenseEntity, {
              entryId: entry.id,
              externalId: ps.externalId,
              senseNumber: ps.senseNumber,
              grammaticalCategoryId: gram?.id ?? null,
              semanticCategoryId: sem?.id ?? null,
              geographicUsageId: geo?.id ?? null,
              definitionText: ps.definitionText,
              etymology: ps.etymology,
            }),
          );
          senses++;

          for (const target of ps.crossReferences) {
            await manager.save(
              manager.create(CrossReferenceEntity, {
                senseId: sense.id,
                targetText: target,
                targetHeadwordId: null,
              }),
            );
            refs++;
          }
        }
      }

      const resolved = await this.resolveCrossReferences(manager, source.id);

      const result: ImportResult = {
        sourceId: source.id,
        entriesCreated: created,
        entriesUpdated: updated,
        entriesSkipped: skipped,
        headwords, senses,
        crossReferences: refs,
        crossReferencesResolved: resolved,
        durationMs: Date.now() - started,
      };
      this.logger.log(`Import completado: ${JSON.stringify(result)}`);
      return result;
    });
  }

  private async upsertSource(manager: EntityManager, s: ParsedSource): Promise<DictionarySourceEntity> {
    const existing = s.fileName
      ? await manager.findOne(DictionarySourceEntity, { where: { fileName: s.fileName } })
      : null;
    if (existing) { Object.assign(existing, s); return manager.save(existing); }
    return manager.save(manager.create(DictionarySourceEntity, s));
  }

  private async upsertCatalog<T extends ObjectLiteral>(
    manager: EntityManager, entity: EntityTarget<T>, code: string,
  ): Promise<T> {
    const trimmed = code.trim();
    const existing = await manager.findOne(entity, { where: { code: trimmed } as any });
    if (existing) return existing;
    return manager.save(manager.create(entity, { code: trimmed, label: trimmed } as any));
  }

  private topologicalOrder(entries: ParsedEntry[]): ParsedEntry[] {
    const result: ParsedEntry[] = [];
    const pending = [...entries];
    const emitted = new Set<string>();
    while (pending.length > 0) {
      const before = pending.length;
      for (let i = pending.length - 1; i >= 0; i--) {
        const e = pending[i];
        if (e.parentExternalId === null || emitted.has(e.parentExternalId)) {
          result.push(e); emitted.add(e.externalId); pending.splice(i, 1);
        }
      }
      if (pending.length === before) { result.push(...pending); break; }
    }
    return result;
  }

  private async resolveCrossReferences(manager: EntityManager, sourceId: string): Promise<number> {
    const unresolved: { id: string; target_text: string }[] = await manager.query(
      `SELECT cr.id, cr.target_text
         FROM cross_references cr
         JOIN senses s ON s.id = cr.sense_id
         JOIN lexical_entries e ON e.id = s.entry_id
        WHERE e.source_id = $1 AND cr.target_headword_id IS NULL`,
      [sourceId],
    );
    if (unresolved.length === 0) return 0;
    const headwords: { id: string; display_form: string }[] = await manager.query(
      `SELECT h.id, h.display_form
         FROM headwords h JOIN lexical_entries e ON e.id = h.entry_id
        WHERE e.source_id = $1`, [sourceId],
    );
    const byLower = new Map<string, string>();
    for (const h of headwords) {
      const key = h.display_form.toLowerCase();
      if (!byLower.has(key)) byLower.set(key, h.id);
    }
    let resolved = 0;
    for (const cr of unresolved) {
      const targetId = byLower.get(cr.target_text.toLowerCase());
      if (targetId) {
        await manager.update(CrossReferenceEntity, cr.id, { targetHeadwordId: targetId });
        resolved++;
      }
    }
    return resolved;
  }
}
EOF

# ------------------------------------------------------------------
# APPLICATION · QUERY SERVICE (F2 lectura)
# ------------------------------------------------------------------
cat > "$ROOT/application/services/lexicon-query.service.ts" <<'EOF'
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import {
  ChildEntryDto, EntryDetailDto, EntryListItemDto, HeadwordDto,
  PaginatedEntriesDto, SearchResultDto, SenseDto, SourceDetailDto, SourceListItemDto,
} from '../dto/lexicon-response.dto';

@Injectable()
export class LexiconQueryService {
  constructor(private readonly dataSource: DataSource) {}

  async listSources(): Promise<SourceListItemDto[]> {
    const rows: any[] = await this.dataSource.query(
      `SELECT
         ds.id, ds.title, ds.full_title AS "fullTitle", ds.file_name AS "fileName",
         ds.assigned_editor_id AS "assignedEditorId", ds.created_at AS "createdAt",
         COUNT(DISTINCT le.id) AS "entryCount",
         COUNT(DISTINCT h.id)  AS "headwordCount",
         COUNT(DISTINCT s.id)  AS "senseCount"
       FROM dictionary_sources ds
       LEFT JOIN lexical_entries le ON le.source_id = ds.id
       LEFT JOIN headwords h ON h.entry_id = le.id
       LEFT JOIN senses s ON s.entry_id = le.id
       GROUP BY ds.id
       ORDER BY ds.created_at DESC`,
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      fullTitle: r.fullTitle,
      fileName: r.fileName,
      assignedEditorId: r.assignedEditorId,
      entryCount: Number(r.entryCount),
      headwordCount: Number(r.headwordCount),
      senseCount: Number(r.senseCount),
      createdAt: r.createdAt?.toISOString?.() ?? r.createdAt,
    }));
  }

  async getSource(id: string): Promise<SourceDetailDto> {
    const [row] = (await this.dataSource.query(
      `SELECT
         ds.*, ds.file_name AS "fileName",
         ds.assigned_editor_id AS "assignedEditorId",
         COUNT(DISTINCT le.id) AS "entryCount",
         COUNT(DISTINCT h.id)  AS "headwordCount",
         COUNT(DISTINCT s.id)  AS "senseCount"
       FROM dictionary_sources ds
       LEFT JOIN lexical_entries le ON le.source_id = ds.id
       LEFT JOIN headwords h ON h.entry_id = le.id
       LEFT JOIN senses s ON s.entry_id = le.id
       WHERE ds.id = $1
       GROUP BY ds.id`,
      [id],
    )) as any[];
    if (!row) throw new NotFoundException(`Source ${id} no encontrado`);

    return {
      id: row.id, title: row.title, fullTitle: row.full_title, fileName: row.fileName,
      assignedEditorId: row.assignedEditorId,
      entryCount: Number(row.entryCount),
      headwordCount: Number(row.headwordCount),
      senseCount: Number(row.senseCount),
      createdAt: row.created_at?.toISOString?.() ?? row.created_at,
      publisher: row.publisher ?? null,
      publishingPlace: row.publishing_place ?? null,
      publishingDate: row.publishing_date ?? null,
      dictEdition: row.dict_edition ?? null,
      dictSrcUrl: row.dict_src_url ?? null,
      geoIso: row.geo_iso ?? null,
      remarks: row.remarks ?? null,
      description: row.description ?? null,
    };
  }

  async listEntries(
    sourceId: string,
    page: number,
    limit: number,
    q?: string,
  ): Promise<PaginatedEntriesDto> {
    await this.getSource(sourceId); // 404 si no existe
    const offset = (page - 1) * limit;
    const params: any[] = [sourceId];
    let filter = '';

    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      filter = `AND EXISTS (
        SELECT 1 FROM headwords h2
        WHERE h2.entry_id = e.id AND h2.display_form ILIKE $${params.length}
      )`;
    }

    const [{ total }] = (await this.dataSource.query(
      `SELECT COUNT(*)::int AS total FROM lexical_entries e
        WHERE e.source_id = $1 ${filter}`,
      params,
    )) as { total: number }[];

    params.push(limit, offset);
    const rows: any[] = await this.dataSource.query(
      `SELECT e.id, e.external_id AS "externalId", e.info_text AS "infoText",
              e.manually_edited AS "manuallyEdited",
              COALESCE(array_agg(DISTINCT h.display_form) FILTER (WHERE h.id IS NOT NULL), '{}') AS headwords,
              COUNT(DISTINCT s.id) AS "senseCount",
              EXISTS(SELECT 1 FROM lexical_entries c WHERE c.parent_id = e.id) AS "hasChildren"
         FROM lexical_entries e
         LEFT JOIN headwords h ON h.entry_id = e.id
         LEFT JOIN senses s ON s.entry_id = e.id
        WHERE e.source_id = $1 ${filter}
        GROUP BY e.id
        ORDER BY e.sort_order, e.created_at
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      data: rows.map((r) => ({
        id: r.id,
        externalId: r.externalId,
        headwords: r.headwords ?? [],
        infoText: r.infoText,
        senseCount: Number(r.senseCount),
        manuallyEdited: !!r.manuallyEdited,
        hasChildren: !!r.hasChildren,
      })) satisfies EntryListItemDto[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getEntry(entryId: string): Promise<EntryDetailDto> {
    const [entry] = (await this.dataSource.query(
      `SELECT id, source_id AS "sourceId", external_id AS "externalId",
              parent_id AS "parentId", info_text AS "infoText",
              manually_edited AS "manuallyEdited"
         FROM lexical_entries WHERE id = $1`,
      [entryId],
    )) as any[];
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);

    const headwordsRows: any[] = await this.dataSource.query(
      `SELECT id, display_form AS "displayForm", reg_form AS "regForm"
         FROM headwords WHERE entry_id = $1 ORDER BY position`,
      [entryId],
    );

    const sensesRows: any[] = await this.dataSource.query(
      `SELECT s.id, s.sense_number AS "senseNumber",
              gc.code AS "grammaticalCategory",
              sc.code AS "semanticCategory",
              gu.code AS "geographicUsage",
              s.definition_text AS "definitionText",
              s.etymology
         FROM senses s
         LEFT JOIN grammatical_categories gc ON gc.id = s.grammatical_category_id
         LEFT JOIN semantic_categories sc ON sc.id = s.semantic_category_id
         LEFT JOIN geographic_usages gu ON gu.id = s.geographic_usage_id
        WHERE s.entry_id = $1
        ORDER BY s.sense_number`,
      [entryId],
    );

    const refsBySense = new Map<string, { text: string; targetHeadwordId: string | null }[]>();
    const senseIds = sensesRows.map((s) => s.id);
    if (senseIds.length > 0) {
      const refRows: any[] = await this.dataSource.query(
        `SELECT sense_id AS "senseId", target_text AS "text", target_headword_id AS "targetHeadwordId"
           FROM cross_references WHERE sense_id = ANY($1)`,
        [senseIds],
      );
      for (const r of refRows) {
        const list = refsBySense.get(r.senseId) ?? [];
        list.push({ text: r.text, targetHeadwordId: r.targetHeadwordId });
        refsBySense.set(r.senseId, list);
      }
    }

    const senses: SenseDto[] = sensesRows.map((s) => ({
      id: s.id,
      senseNumber: s.senseNumber,
      grammaticalCategory: s.grammaticalCategory,
      semanticCategory: s.semanticCategory,
      geographicUsage: s.geographicUsage,
      definitionText: s.definitionText,
      etymology: s.etymology,
      crossReferences: refsBySense.get(s.id) ?? [],
    }));

    const childrenRows: any[] = await this.dataSource.query(
      `SELECT e.id, COALESCE(MIN(h.display_form), '') AS "displayForm"
         FROM lexical_entries e
         LEFT JOIN headwords h ON h.entry_id = e.id
        WHERE e.parent_id = $1
        GROUP BY e.id
        ORDER BY MIN(e.sort_order)`,
      [entryId],
    );

    const headwords: HeadwordDto[] = headwordsRows.map((h) => ({
      id: h.id, displayForm: h.displayForm, regForm: h.regForm,
    }));
    const children: ChildEntryDto[] = childrenRows.map((c) => ({
      id: c.id, displayForm: c.displayForm,
    }));

    return {
      id: entry.id,
      sourceId: entry.sourceId,
      externalId: entry.externalId,
      parentId: entry.parentId,
      headwords, infoText: entry.infoText, senses, children,
      manuallyEdited: !!entry.manuallyEdited,
    };
  }

  async search(q: string, limit = 20): Promise<SearchResultDto[]> {
    if (!q || !q.trim()) return [];
    const trimmed = q.trim();
    const rows: any[] = await this.dataSource.query(
      `SELECT h.id AS "headwordId", h.entry_id AS "entryId",
              h.display_form AS "displayForm",
              similarity(h.display_form, $1)::float AS similarity
         FROM headwords h
        WHERE h.display_form % $1 OR h.display_form ILIKE '%' || $1 || '%'
        ORDER BY similarity(h.display_form, $1) DESC, h.display_form ASC
        LIMIT $2`,
      [trimmed, limit],
    );
    return rows.map((r) => ({
      headwordId: r.headwordId,
      entryId: r.entryId,
      displayForm: r.displayForm,
      similarity: Number(r.similarity),
    }));
  }

  async autocomplete(q: string, limit = 10): Promise<{ id: string; displayForm: string; entryId: string }[]> {
    if (!q || !q.trim()) return [];
    const trimmed = q.trim();
    const rows: any[] = await this.dataSource.query(
      `SELECT h.id, h.entry_id AS "entryId", h.display_form AS "displayForm"
         FROM headwords h
        WHERE h.display_form ILIKE $1 || '%' OR h.display_form % $1
        ORDER BY similarity(h.display_form, $1) DESC, h.display_form ASC
        LIMIT $2`,
      [trimmed, limit],
    );
    return rows.map((r) => ({ id: r.id, entryId: r.entryId, displayForm: r.displayForm }));
  }
}
EOF

# ------------------------------------------------------------------
# CONTROLLER (lectura pública + import admin)
# ------------------------------------------------------------------
cat > "$ROOT/lexicon.controller.ts" <<'EOF'
import {
  BadRequestException, Controller, Get, Param, ParseUUIDPipe, Post,
  Query, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import {
  EntryDetailDto, PaginatedEntriesDto, SearchResultDto,
  SourceDetailDto, SourceListItemDto,
} from './application/dto/lexicon-response.dto';

interface UploadedXmlFile {
  fieldname: string; originalname: string; mimetype: string; size: number; buffer: Buffer;
}

@ApiTags('lexicon')
@Controller('lexicon')
export class LexiconController {
  constructor(
    private readonly importService: LexiconImportService,
    private readonly queryService: LexiconQueryService,
  ) {}

  // -------- LECTURA (pública, sin auth por ahora) --------
  @Get('sources')
  @ApiOperation({ summary: 'Lista de diccionarios importados' })
  listSources(): Promise<SourceListItemDto[]> {
    return this.queryService.listSources();
  }

  @Get('sources/:id')
  @ApiOperation({ summary: 'Detalle de un diccionario' })
  getSource(@Param('id', ParseUUIDPipe) id: string): Promise<SourceDetailDto> {
    return this.queryService.getSource(id);
  }

  @Get('sources/:id/entries')
  @ApiOperation({ summary: 'Lista paginada de entradas de un diccionario' })
  listEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: PaginationQueryDto,
  ): Promise<PaginatedEntriesDto> {
    return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q);
  }

  @Get('entries/:id')
  @ApiOperation({ summary: 'Detalle de una entrada con sus acepciones' })
  getEntry(@Param('id', ParseUUIDPipe) id: string): Promise<EntryDetailDto> {
    return this.queryService.getEntry(id);
  }

  @Get('search')
  @ApiOperation({ summary: 'Búsqueda fuzzy (trigram) sobre lemas' })
  search(@Query() q: SearchQueryDto): Promise<SearchResultDto[]> {
    return this.queryService.search(q.q, q.limit ?? 20);
  }

  @Get('autocomplete')
  @ApiOperation({ summary: 'Autocompletado de lemas' })
  autocomplete(
    @Query('q') q: string,
    @Query('limit') limit?: string,
  ) {
    const n = limit ? Math.min(50, Math.max(1, Number(limit))) : 10;
    return this.queryService.autocomplete(q ?? '', n);
  }

  // -------- ESCRITURA (admin — se protegerá en F1) --------
  @Post('import')
  @ApiOperation({ summary: 'Importa un archivo XDXF (XML) al tesoro lexicográfico' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  async import(@UploadedFile() file: UploadedXmlFile): Promise<ImportResult> {
    if (!file) throw new BadRequestException('Falta el archivo "file"');
    if (!/\.xml$/i.test(file.originalname)) {
      throw new BadRequestException('El archivo debe ser .xml');
    }
    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname);
  }
}
EOF

# ------------------------------------------------------------------
# MÓDULOS
# ------------------------------------------------------------------
cat > "$ROOT/lexicon.module.ts" <<'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from './infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from './infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from './infrastructure/persistence/typeorm/entities/sense.entity';
import { GrammaticalCategoryEntity } from './infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from './infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from './infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CrossReferenceEntity } from './infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { XdxfParserService } from './infrastructure/parsing/xdxf-parser.service';
import { LexiconImportService } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconController } from './lexicon.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DictionarySourceEntity,
      LexicalEntryEntity,
      HeadwordEntity,
      SenseEntity,
      GrammaticalCategoryEntity,
      SemanticCategoryEntity,
      GeographicUsageEntity,
      CrossReferenceEntity,
    ]),
  ],
  controllers: [LexiconController],
  providers: [XdxfParserService, LexiconImportService, LexiconQueryService],
  exports: [LexiconImportService, LexiconQueryService],
})
export class LexiconModule {}
EOF

cat > "$AUTH/auth.module.ts" <<'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from './infrastructure/persistence/typeorm/entities/user.entity';

// Módulo mínimo de F2: solo registra UserEntity para que TypeORM la cree.
// En F1 se le añadirán controllers, services y guards.
@Module({
  imports: [TypeOrmModule.forFeature([UserEntity])],
  exports: [TypeOrmModule],
})
export class AuthModule {}
EOF

echo "OK · archivos creados"

# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  3/5  Generando migración CreateLexiconSchema"
echo "================================================================"
npm run migration:generate -- src/database/migrations/CreateLexiconSchema

# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  4/5  Generando migración EnablePgTrgm (timestamp posterior)"
echo "================================================================"
TS=$(node -e "console.log(Date.now() + 1)")
MIG_FILE="src/database/migrations/${TS}-EnablePgTrgm.ts"
cat > "$MIG_FILE" <<EOF
import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnablePgTrgm${TS} implements MigrationInterface {
  name = 'EnablePgTrgm${TS}';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(\`CREATE EXTENSION IF NOT EXISTS pg_trgm\`);
    await queryRunner.query(
      \`CREATE INDEX IF NOT EXISTS idx_headwords_display_trgm
         ON headwords USING gin (display_form gin_trgm_ops)\`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(\`DROP INDEX IF EXISTS idx_headwords_display_trgm\`);
  }
}
EOF
echo "Creado: $MIG_FILE"

# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  5/5  LISTO"
echo "================================================================"
cat <<'EOF'

Pasos manuales antes de arrancar:

  1) Asegúrate de que tsconfig.json tiene "multer" en "types":
       "types": ["node", "jest", "multer"]

  2) En src/app.module.ts, añade los dos módulos:
       import { LexiconModule } from './modules/lexicon/lexicon.module';
       import { AuthModule }    from './modules/auth/auth.module';
     y agrégalos en imports:
       imports: [ ..., LexiconModule, AuthModule ],

  3) Aplicar migraciones:
       npm run migration:show     # 2 pendientes en orden
       npm run migration:run

  4) Arrancar:
       npm run start:dev

  5) Re-importar el XML (recomendado tras regenerar esquema):
       curl -F "file=@1852 García de Arboleya CU.xml" \
            http://localhost:3000/api/lexicon/import

  6) Probar los endpoints públicos:
       curl http://localhost:3000/api/lexicon/sources
       curl "http://localhost:3000/api/lexicon/search?q=abombar"
       curl "http://localhost:3000/api/lexicon/autocomplete?q=abom"

Para F1 (auth), F3 (asignaciones) y F4 (escritura) en el próximo turno.

EOF