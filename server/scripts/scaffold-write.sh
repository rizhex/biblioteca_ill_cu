#!/usr/bin/env bash
set -euo pipefail

echo "================================================================"
echo "  F4 (escritura) + F5 (export XDXF)"
echo "================================================================"

AUTH="src/modules/auth"
LEX="src/modules/lexicon"

# ------------------------------------------------------------------
echo "[1/6] Actualizando AssignedTo decorator + guard (resolver sourceId por tipo)"
# ------------------------------------------------------------------
cat > "$AUTH/infrastructure/decorators/assigned-to.decorator.ts" <<'EOF'
import { SetMetadata } from '@nestjs/common';

export type AssignedResource =
  | 'source'
  | 'entry'
  | 'sense'
  | 'headword'
  | 'crossReference';

export interface AssignedToMetadata {
  paramName: string;
  kind: AssignedResource;
}

export const ASSIGNED_TO_KEY = 'assignedTo';

/**
 * Marca un endpoint como accesible por admin o por el editor asignado
 * al diccionario al que pertenece el recurso identificado por `paramName`.
 *
 *   @AssignedTo('id')                          → el propio source
 *   @AssignedTo('entryId', 'entry')            → source vía lexical_entries
 *   @AssignedTo('senseId', 'sense')            → source vía senses→entries
 *   @AssignedTo('headwordId', 'headword')      → source vía headwords→entries
 *   @AssignedTo('refId', 'crossReference')     → source vía xrefs→senses→entries
 */
export const AssignedTo = (
  paramName: string,
  kind: AssignedResource = 'source',
) => SetMetadata(ASSIGNED_TO_KEY, { paramName, kind } satisfies AssignedToMetadata);
EOF

cat > "$AUTH/infrastructure/guards/assigned-to.guard.ts" <<'EOF'
import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  ASSIGNED_TO_KEY, AssignedToMetadata,
} from '../decorators/assigned-to.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { DictionarySourceEntity } from '../../../lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity';

@Injectable()
export class AssignedToGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = this.reflector.get<AssignedToMetadata | undefined>(
      ASSIGNED_TO_KEY,
      context.getHandler(),
    );
    if (!meta) return true;

    const req = context.switchToHttp().getRequest();
    const user: JwtPayload | undefined = req.user;
    if (!user) throw new ForbiddenException('No autenticado');
    if (user.role === UserRole.Admin) return true;

    const id = req.params?.[meta.paramName];
    if (!id) throw new ForbiddenException(`Falta el parámetro "${meta.paramName}" en la ruta`);

    const sourceId = await this.resolveSourceId(meta.kind, id);
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (source.assignedEditorId !== user.sub) {
      throw new ForbiddenException('No tienes acceso a este diccionario');
    }
    return true;
  }

  private async resolveSourceId(kind: string, id: string): Promise<string> {
    if (kind === 'source') return id;

    const query = {
      entry: `SELECT source_id FROM lexical_entries WHERE id = $1`,
      sense: `SELECT e.source_id FROM senses s
              JOIN lexical_entries e ON e.id = s.entry_id WHERE s.id = $1`,
      headword: `SELECT e.source_id FROM headwords h
                 JOIN lexical_entries e ON e.id = h.entry_id WHERE h.id = $1`,
      crossReference: `SELECT e.source_id FROM cross_references c
                       JOIN senses s ON s.id = c.sense_id
                       JOIN lexical_entries e ON e.id = s.entry_id
                       WHERE c.id = $1`,
    }[kind];

    if (!query) {
      throw new ForbiddenException(`Tipo de recurso desconocido: ${kind}`);
    }
    const rows: { source_id: string }[] = await this.dataSource.query(query, [id]);
    if (!rows[0]?.source_id) {
      throw new NotFoundException(`Recurso ${kind}/${id} no encontrado`);
    }
    return rows[0].source_id;
  }
}
EOF

# ------------------------------------------------------------------
echo "[2/6] Catálogo upsert compartido"
# ------------------------------------------------------------------
cat > "$LEX/application/services/catalog.service.ts" <<'EOF'
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(GrammaticalCategoryEntity)
    private readonly gramRepo: Repository<GrammaticalCategoryEntity>,
    @InjectRepository(SemanticCategoryEntity)
    private readonly semRepo: Repository<SemanticCategoryEntity>,
    @InjectRepository(GeographicUsageEntity)
    private readonly geoRepo: Repository<GeographicUsageEntity>,
  ) {}

  async upsertGrammatical(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.gramRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.gramRepo.save(
      this.gramRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }

  async upsertSemantic(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.semRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.semRepo.save(
      this.semRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }

  async upsertGeographic(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.geoRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.geoRepo.save(
      this.geoRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }
}
EOF

# ------------------------------------------------------------------
echo "[3/6] DTOs de escritura"
# ------------------------------------------------------------------
mkdir -p "$LEX/application/dto/write"

cat > "$LEX/application/dto/write/create-entry.dto.ts" <<'EOF'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray, IsOptional, IsString, IsUUID, MinLength, ValidateNested,
} from 'class-validator';
import { CreateSenseDto } from './create-sense.dto';

export class CreateEntryDto {
  @ApiProperty({ example: 'guarapo' })
  @IsString() @MinLength(1)
  headword!: string;

  @ApiPropertyOptional({ example: 'guarapo' })
  @IsOptional() @IsString()
  regForm?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  infoText?: string;

  @ApiPropertyOptional({ description: 'UUID de la entrada padre (sub-entrada)' })
  @IsOptional() @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({ type: [CreateSenseDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateSenseDto)
  senses?: CreateSenseDto[];
}
EOF

cat > "$LEX/application/dto/write/update-entry.dto.ts" <<'EOF'
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateEntryDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  infoText?: string | null;
}
EOF

cat > "$LEX/application/dto/write/create-headword.dto.ts" <<'EOF'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateHeadwordDto {
  @ApiProperty({ example: 'guarapo' })
  @IsString() @MinLength(1)
  displayForm!: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  regForm?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  position?: number;
}
EOF

cat > "$LEX/application/dto/write/update-headword.dto.ts" <<'EOF'
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateHeadwordDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString() @MinLength(1)
  displayForm?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  regForm?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  position?: number;
}
EOF

cat > "$LEX/application/dto/write/create-sense.dto.ts" <<'EOF'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray, IsInt, IsOptional, IsString, Min,
} from 'class-validator';

export class CreateSenseDto {
  @ApiProperty({ example: 1 })
  @IsInt() @Min(1)
  senseNumber!: number;

  @ApiPropertyOptional({ example: 'sustantivo' })
  @IsOptional() @IsString()
  grammaticalCategory?: string;

  @ApiPropertyOptional({ example: 'alimentos elaborados o cocinados' })
  @IsOptional() @IsString()
  semanticCategory?: string;

  @ApiPropertyOptional({ example: 'Cuba' })
  @IsOptional() @IsString()
  geographicUsage?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  definitionText?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  etymology?: string;

  @ApiPropertyOptional({ type: [String], description: 'Textos de referencias cruzadas' })
  @IsOptional() @IsArray() @IsString({ each: true })
  crossReferences?: string[];
}
EOF

cat > "$LEX/application/dto/write/update-sense.dto.ts" <<'EOF'
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSenseDto {
  @ApiPropertyOptional()
  @IsOptional() @IsInt() @Min(1)
  senseNumber?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  grammaticalCategory?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  semanticCategory?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  geographicUsage?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  definitionText?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  etymology?: string | null;
}
EOF

cat > "$LEX/application/dto/write/create-cross-reference.dto.ts" <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateCrossReferenceDto {
  @ApiProperty({ example: 'aguacero' })
  @IsString() @MinLength(1)
  targetText!: string;
}
EOF

cat > "$LEX/application/dto/write/update-source.dto.ts" <<'EOF'
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateSourceDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  title?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  fullTitle?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publisher?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publishingPlace?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publishingDate?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  remarks?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string | null;
}
EOF

# ------------------------------------------------------------------
echo "[4/6] Servicios de escritura y export"
# ------------------------------------------------------------------
cat > "$LEX/application/services/lexicon-write.service.ts" <<'EOF'
import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LexicalEntryEntity } from '../../infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from '../../infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from '../../infrastructure/persistence/typeorm/entities/sense.entity';
import { CrossReferenceEntity } from '../../infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { CatalogService } from './catalog.service';
import { CreateEntryDto } from '../dto/write/create-entry.dto';
import { UpdateEntryDto } from '../dto/write/update-entry.dto';
import { CreateHeadwordDto } from '../dto/write/create-headword.dto';
import { UpdateHeadwordDto } from '../dto/write/update-headword.dto';
import { CreateSenseDto } from '../dto/write/create-sense.dto';
import { UpdateSenseDto } from '../dto/write/update-sense.dto';
import { CreateCrossReferenceDto } from '../dto/write/create-cross-reference.dto';
import { UpdateSourceDto } from '../dto/write/update-source.dto';

@Injectable()
export class LexiconWriteService {
  constructor(
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
    @InjectRepository(LexicalEntryEntity)
    private readonly entriesRepo: Repository<LexicalEntryEntity>,
    @InjectRepository(HeadwordEntity)
    private readonly headwordsRepo: Repository<HeadwordEntity>,
    @InjectRepository(SenseEntity)
    private readonly sensesRepo: Repository<SenseEntity>,
    @InjectRepository(CrossReferenceEntity)
    private readonly refsRepo: Repository<CrossReferenceEntity>,
    private readonly catalogs: CatalogService,
  ) {}

  // ------------- SOURCES -------------

  async updateSource(sourceId: string, dto: UpdateSourceDto): Promise<DictionarySourceEntity> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (dto.title !== undefined) source.title = dto.title;
    if (dto.fullTitle !== undefined) source.fullTitle = dto.fullTitle;
    if (dto.publisher !== undefined) source.publisher = dto.publisher;
    if (dto.publishingPlace !== undefined) source.publishingPlace = dto.publishingPlace;
    if (dto.publishingDate !== undefined) source.publishingDate = dto.publishingDate;
    if (dto.remarks !== undefined) source.remarks = dto.remarks;
    if (dto.description !== undefined) source.description = dto.description;
    return this.sourcesRepo.save(source);
  }

  async deleteSource(sourceId: string): Promise<void> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    await this.sourcesRepo.remove(source); // CASCADE limpia entries → headwords/senses → refs
  }

  // ------------- ENTRIES -------------

  async createEntry(sourceId: string, dto: CreateEntryDto): Promise<LexicalEntryEntity> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);

    if (dto.parentId) {
      const parent = await this.entriesRepo.findOne({ where: { id: dto.parentId } });
      if (!parent) throw new BadRequestException(`Parent ${dto.parentId} no existe`);
      if (parent.sourceId !== sourceId) {
        throw new BadRequestException('El parent pertenece a otro diccionario');
      }
    }

    const nextOrder = await this.nextSortOrder(sourceId);

    const entry = await this.entriesRepo.save(
      this.entriesRepo.create({
        sourceId,
        externalId: null,
        parentId: dto.parentId ?? null,
        sortOrder: nextOrder,
        infoText: dto.infoText ?? null,
        rawXml: null,
        manuallyEdited: true,
      }),
    );

    await this.headwordsRepo.save(
      this.headwordsRepo.create({
        entryId: entry.id,
        displayForm: dto.headword.trim(),
        regForm: dto.regForm?.trim() || null,
        position: 0,
      }),
    );

    if (dto.senses?.length) {
      for (const s of dto.senses) {
        await this.createSenseInternal(entry.id, s);
      }
    }

    return entry;
  }

  async updateEntry(entryId: string, dto: UpdateEntryDto): Promise<LexicalEntryEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    if (dto.infoText !== undefined) entry.infoText = dto.infoText;
    entry.manuallyEdited = true;
    return this.entriesRepo.save(entry);
  }

  async deleteEntry(entryId: string): Promise<void> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    await this.deleteEntryRecursive(entryId);
  }

  private async deleteEntryRecursive(entryId: string): Promise<void> {
    const children = await this.entriesRepo.find({ where: { parentId: entryId } });
    for (const child of children) {
      await this.deleteEntryRecursive(child.id);
    }
    await this.entriesRepo.delete(entryId); // CASCADE en senses/headwords
  }

  // ------------- HEADWORDS -------------

  async createHeadword(entryId: string, dto: CreateHeadwordDto): Promise<HeadwordEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);

    const position =
      dto.position ??
      ((await this.headwordsRepo.maximum('position', { entryId })) ?? -1) + 1;

    const hw = await this.headwordsRepo.save(
      this.headwordsRepo.create({
        entryId,
        displayForm: dto.displayForm.trim(),
        regForm: dto.regForm?.trim() || null,
        position,
      }),
    );
    await this.markEdited(entryId);
    return hw;
  }

  async updateHeadword(headwordId: string, dto: UpdateHeadwordDto): Promise<HeadwordEntity> {
    const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
    if (!hw) throw new NotFoundException(`Headword ${headwordId} no encontrado`);
    if (dto.displayForm !== undefined) hw.displayForm = dto.displayForm.trim();
    if (dto.regForm !== undefined) hw.regForm = dto.regForm?.trim() || null;
    if (dto.position !== undefined) hw.position = dto.position;
    const saved = await this.headwordsRepo.save(hw);
    await this.markEdited(hw.entryId);
    return saved;
  }

  async deleteHeadword(headwordId: string): Promise<void> {
    const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
    if (!hw) throw new NotFoundException(`Headword ${headwordId} no encontrado`);
    await this.headwordsRepo.delete(headwordId);
    await this.markEdited(hw.entryId);
  }

  // ------------- SENSES -------------

  async createSense(entryId: string, dto: CreateSenseDto): Promise<SenseEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    const sense = await this.createSenseInternal(entryId, dto);
    await this.markEdited(entryId);
    return sense;
  }

  private async createSenseInternal(entryId: string, dto: CreateSenseDto): Promise<SenseEntity> {
    const gram = await this.catalogs.upsertGrammatical(dto.grammaticalCategory ?? null);
    const sem = await this.catalogs.upsertSemantic(dto.semanticCategory ?? null);
    const geo = await this.catalogs.upsertGeographic(dto.geographicUsage ?? null);

    const sense = await this.sensesRepo.save(
      this.sensesRepo.create({
        entryId,
        externalId: null,
        senseNumber: dto.senseNumber,
        grammaticalCategoryId: gram,
        semanticCategoryId: sem,
        geographicUsageId: geo,
        definitionText: dto.definitionText ?? null,
        etymology: dto.etymology ?? null,
      }),
    );

    if (dto.crossReferences?.length) {
      for (const target of dto.crossReferences) {
        await this.refsRepo.save(
          this.refsRepo.create({
            senseId: sense.id,
            targetText: target.trim(),
            targetHeadwordId: null,
          }),
        );
      }
    }
    return sense;
  }

  async updateSense(senseId: string, dto: UpdateSenseDto): Promise<SenseEntity> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);

    if (dto.senseNumber !== undefined) sense.senseNumber = dto.senseNumber;
    if (dto.grammaticalCategory !== undefined) {
      sense.grammaticalCategoryId = dto.grammaticalCategory
        ? await this.catalogs.upsertGrammatical(dto.grammaticalCategory)
        : null;
    }
    if (dto.semanticCategory !== undefined) {
      sense.semanticCategoryId = dto.semanticCategory
        ? await this.catalogs.upsertSemantic(dto.semanticCategory)
        : null;
    }
    if (dto.geographicUsage !== undefined) {
      sense.geographicUsageId = dto.geographicUsage
        ? await this.catalogs.upsertGeographic(dto.geographicUsage)
        : null;
    }
    if (dto.definitionText !== undefined) sense.definitionText = dto.definitionText;
    if (dto.etymology !== undefined) sense.etymology = dto.etymology;

    const saved = await this.sensesRepo.save(sense);
    await this.markEdited(sense.entryId);
    return saved;
  }

  async deleteSense(senseId: string): Promise<void> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);
    await this.sensesRepo.delete(senseId);
    await this.markEdited(sense.entryId);
  }

  // ------------- CROSS-REFERENCES -------------

  async createCrossReference(
    senseId: string,
    dto: CreateCrossReferenceDto,
  ): Promise<CrossReferenceEntity> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);

    const ref = await this.refsRepo.save(
      this.refsRepo.create({
        senseId,
        targetText: dto.targetText.trim(),
        targetHeadwordId: null,
      }),
    );
    await this.markEdited(sense.entryId);
    return ref;
  }

  async deleteCrossReference(refId: string): Promise<void> {
    const ref = await this.refsRepo.findOne({ where: { id: refId } });
    if (!ref) throw new NotFoundException(`CrossReference ${refId} no encontrada`);
    const sense = await this.sensesRepo.findOne({ where: { id: ref.senseId } });
    await this.refsRepo.delete(refId);
    if (sense) await this.markEdited(sense.entryId);
  }

  // ------------- helpers -------------

  private async markEdited(entryId: string): Promise<void> {
    await this.entriesRepo.update(entryId, { manuallyEdited: true });
  }

  private async nextSortOrder(sourceId: string): Promise<number> {
    const max = await this.entriesRepo.maximum('sortOrder', { sourceId });
    return (max ?? -1) + 1;
  }
}
EOF

cat > "$LEX/application/services/lexicon-export.service.ts" <<'EOF'
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from '../../infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from '../../infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from '../../infrastructure/persistence/typeorm/entities/sense.entity';
import { CrossReferenceEntity } from '../../infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';

@Injectable()
export class LexiconExportService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
    @InjectRepository(LexicalEntryEntity)
    private readonly entriesRepo: Repository<LexicalEntryEntity>,
    @InjectRepository(HeadwordEntity)
    private readonly headwordsRepo: Repository<HeadwordEntity>,
    @InjectRepository(SenseEntity)
    private readonly sensesRepo: Repository<SenseEntity>,
    @InjectRepository(CrossReferenceEntity)
    private readonly refsRepo: Repository<CrossReferenceEntity>,
    @InjectRepository(GrammaticalCategoryEntity)
    private readonly gramRepo: Repository<GrammaticalCategoryEntity>,
    @InjectRepository(SemanticCategoryEntity)
    private readonly semRepo: Repository<SemanticCategoryEntity>,
    @InjectRepository(GeographicUsageEntity)
    private readonly geoRepo: Repository<GeographicUsageEntity>,
  ) {}

  async exportSource(sourceId: string): Promise<{ filename: string; xml: string }> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);

    const topLevel = await this.entriesRepo.find({
      where: { sourceId, parentId: IsNull() },
      order: { sortOrder: 'ASC' },
    });

    const entriesXml: string[] = [];
    for (const entry of topLevel) {
      if (await this.needsRegeneration(entry.id)) {
        entriesXml.push(await this.regenerateTree(entry.id));
      } else if (entry.rawXml) {
        entriesXml.push(entry.rawXml);
      } else {
        entriesXml.push(await this.regenerateTree(entry.id));
      }
    }

    const metaXml = this.buildMetaXml(source);
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<xdxf>\n` +
      `${metaXml}\n` +
      `<lexicon>\n` +
      entriesXml.join('\n') +
      `\n</lexicon>\n</xdxf>\n`;

    const baseName =
      source.fileName?.replace(/\.xml$/i, '') ||
      (source.title ?? `source-${source.id}`).slice(0, 60).replace(/\s+/g, '_') ||
      `source-${source.id}`;

    return { filename: `${baseName}.xml`, xml };
  }

  // ¿Alguien del árbol (raíz + descendientes) fue editado a mano?
  private async needsRegeneration(topLevelId: string): Promise<boolean> {
    const rows: { count: string }[] = await this.dataSource.query(
      `WITH RECURSIVE tree AS (
         SELECT id, manually_edited FROM lexical_entries WHERE id = $1
         UNION ALL
         SELECT e.id, e.manually_edited
           FROM lexical_entries e
           JOIN tree t ON e.parent_id = t.id
       )
       SELECT COUNT(*)::text AS count FROM tree WHERE manually_edited = true`,
      [topLevelId],
    );
    return Number(rows[0]?.count ?? '0') > 0;
  }

  private async regenerateTree(entryId: string): Promise<string> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada durante export`);

    const headwords = await this.headwordsRepo.find({
      where: { entryId },
      order: { position: 'ASC' },
    });
    const senses = await this.sensesRepo.find({
      where: { entryId },
      order: { senseNumber: 'ASC' },
    });
    const children = await this.entriesRepo.find({
      where: { parentId: entryId },
      order: { sortOrder: 'ASC' },
    });

    const parts: string[] = [];
    const extId = entry.externalId ?? `local-${entry.id.slice(0, 8)}`;
    parts.push(`<ar id="${this.escAttr(extId)}">`);

    for (const hw of headwords) {
      const regAttr = hw.regForm ? ` reg="${this.escAttr(hw.regForm)}"` : '';
      parts.push(`<k${regAttr}>${this.escText(hw.displayForm)}</k>`);
    }
    if (entry.infoText) {
      parts.push(`<info>${this.escText(entry.infoText)}</info>`);
    }

    for (const sense of senses) {
      parts.push(await this.buildSenseXml(sense));
    }

    for (const child of children) {
      parts.push(await this.regenerateTree(child.id));
    }

    parts.push(`</ar>`);
    return parts.join('');
  }

  private async buildSenseXml(sense: SenseEntity): Promise<string> {
    const gram = sense.grammaticalCategoryId
      ? await this.gramRepo.findOne({ where: { id: sense.grammaticalCategoryId } })
      : null;
    const sem = sense.semanticCategoryId
      ? await this.semRepo.findOne({ where: { id: sense.semanticCategoryId } })
      : null;
    const geo = sense.geographicUsageId
      ? await this.geoRepo.findOne({ where: { id: sense.geographicUsageId } })
      : null;

    const defId = sense.externalId ? ` id="${this.escAttr(sense.externalId)}"` : '';
    const parts: string[] = [];
    parts.push(`<def${defId} n="${sense.senseNumber}">`);
    if (gram) parts.push(`<gr val="${this.escAttr(gram.code)}"/>`);
    if (sem) parts.push(`<categ val="${this.escAttr(sem.code)}"/>`);
    if (geo) parts.push(`<geo val="${this.escAttr(geo.code)}"/>`);
    if (sense.definitionText) {
      const refs = await this.refsRepo.find({ where: { senseId: sense.id } });
      const text = this.wrapKrefs(sense.definitionText, refs.map((r) => r.targetText));
      parts.push(`<deftext>${text}</deftext>`);
    }
    parts.push(`</def>`);
    return parts.join('');
  }

  private wrapKrefs(text: string, targets: string[]): string {
    let result = this.escText(text);
    for (const t of targets) {
      const escaped = this.escText(t);
      const idx = result.indexOf(escaped);
      if (idx >= 0) {
        result =
          result.slice(0, idx) +
          `<kref>${escaped}</kref>` +
          result.slice(idx + escaped.length);
      } else {
        result += ` <kref>${escaped}</kref>`;
      }
    }
    return result;
  }

  private buildMetaXml(source: DictionarySourceEntity): string {
    const lines: string[] = ['<meta_info>'];
    const push = (tag: string, value: string | null | undefined) => {
      if (value) lines.push(`  <${tag}>${this.escText(value)}</${tag}>`);
    };
    push('title', source.title);
    push('full_title', source.fullTitle);
    if (source.originalDateCent) {
      lines.push(`  <original_date cent="${this.escAttr(source.originalDateCent)}"/>`);
    }
    push('publishing_place', source.publishingPlace);
    push('publisher', source.publisher);
    push('publishing_date', source.publishingDate);
    push('dict_edition', source.dictEdition);
    push('dict_src_url', source.dictSrcUrl);
    if (source.geoIso) lines.push(`  <geo iso="${this.escAttr(source.geoIso)}"/>`);
    push('remarks', source.remarks);
    push('project_name', source.projectName);
    push('transcription_author', source.transcriptionAuthor);
    push('transcription_date', source.transcriptionDate);
    push('revision_author', source.revisionAuthor);
    push('revision_date', source.revisionDate);
    push('description', source.description);
    lines.push('</meta_info>');
    return lines.join('\n');
  }

  private escText(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  private escAttr(s: string): string {
    return this.escText(s)
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
EOF

# ------------------------------------------------------------------
echo "[5/6] Controllers: editor + admin + limpieza del público"
# ------------------------------------------------------------------

# --- Reemplazamos el controller público (solo lectura) ---
cat > "$LEX/lexicon.controller.ts" <<'EOF'
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import {
  EntryDetailDto, PaginatedEntriesDto, SearchResultDto,
  SourceDetailDto, SourceListItemDto,
} from './application/dto/lexicon-response.dto';
import { Public } from '../auth/infrastructure/decorators/public.decorator';

@ApiTags('lexicon (public)')
@Controller('lexicon')
export class LexiconController {
  constructor(private readonly queryService: LexiconQueryService) {}

  @Public() @Get('sources')
  @ApiOperation({ summary: 'Lista de diccionarios' })
  listSources(): Promise<SourceListItemDto[]> {
    return this.queryService.listSources();
  }

  @Public() @Get('sources/:id')
  @ApiOperation({ summary: 'Detalle de un diccionario' })
  getSource(@Param('id', ParseUUIDPipe) id: string): Promise<SourceDetailDto> {
    return this.queryService.getSource(id);
  }

  @Public() @Get('sources/:id/entries')
  @ApiOperation({ summary: 'Entradas paginadas de un diccionario' })
  listEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: PaginationQueryDto,
  ): Promise<PaginatedEntriesDto> {
    return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q);
  }

  @Public() @Get('entries/:id')
  @ApiOperation({ summary: 'Detalle de una entrada' })
  getEntry(@Param('id', ParseUUIDPipe) id: string): Promise<EntryDetailDto> {
    return this.queryService.getEntry(id);
  }

  @Public() @Get('search')
  @ApiOperation({ summary: 'Búsqueda fuzzy sobre lemas' })
  search(@Query() q: SearchQueryDto): Promise<SearchResultDto[]> {
    return this.queryService.search(q.q, q.limit ?? 20);
  }

  @Public() @Get('autocomplete')
  @ApiOperation({ summary: 'Autocompletado de lemas' })
  autocomplete(@Query('q') q: string, @Query('limit') limit?: string) {
    const n = limit ? Math.min(50, Math.max(1, Number(limit))) : 10;
    return this.queryService.autocomplete(q ?? '', n);
  }
}
EOF

# --- Controller del editor (escritura) ---
cat > "$LEX/lexicon-editor.controller.ts" <<'EOF'
import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconExportService } from './application/services/lexicon-export.service';
import { CreateEntryDto } from './application/dto/write/create-entry.dto';
import { UpdateEntryDto } from './application/dto/write/update-entry.dto';
import { CreateHeadwordDto } from './application/dto/write/create-headword.dto';
import { UpdateHeadwordDto } from './application/dto/write/update-headword.dto';
import { CreateSenseDto } from './application/dto/write/create-sense.dto';
import { UpdateSenseDto } from './application/dto/write/update-sense.dto';
import { CreateCrossReferenceDto } from './application/dto/write/create-cross-reference.dto';
import { UpdateSourceDto } from './application/dto/write/update-source.dto';
import { AssignedTo } from '../auth/infrastructure/decorators/assigned-to.decorator';
import { CurrentUser } from '../auth/infrastructure/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import { Res } from '@nestjs/common';
import type { Response } from 'express';

@ApiTags('lexicon (editor)')
@ApiBearerAuth()
@Controller('lexicon')
export class LexiconEditorController {
  constructor(
    private readonly write: LexiconWriteService,
    private readonly admin: LexiconAdminService,
    private readonly exporter: LexiconExportService,
  ) {}

  // ---- mis asignaciones ----
  @Get('me/assignments')
  @ApiOperation({ summary: 'Diccionarios asignados a mí' })
  async myAssignments(@CurrentUser() user: JwtPayload) {
    const rows = await this.admin.myAssignments(user.sub);
    return rows.map((s) => ({
      id: s.id, title: s.title, fullTitle: s.fullTitle,
      fileName: s.fileName, assignedEditorId: s.assignedEditorId,
      createdAt: s.createdAt,
    }));
  }

  // ---- source metadata ----
  @Patch('sources/:id')
  @AssignedTo('id', 'source')
  @ApiOperation({ summary: 'Editar metadatos del diccionario (admin o editor asignado)' })
  updateSource(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSourceDto,
  ) {
    return this.write.updateSource(id, dto);
  }

  // ---- export ----
  @Get('sources/:id/export')
  @AssignedTo('id', 'source')
  @ApiOperation({ summary: 'Exportar diccionario a XDXF' })
  async exportSource(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, xml } = await this.exporter.exportSource(id);
    res
      .status(200)
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      .send(xml);
  }

  // ---- entries ----
  @Post('sources/:sourceId/entries')
  @AssignedTo('sourceId', 'source')
  @ApiOperation({ summary: 'Crear entrada en un diccionario' })
  createEntry(
    @Param('sourceId', ParseUUIDPipe) sourceId: string,
    @Body() dto: CreateEntryDto,
  ) {
    return this.write.createEntry(sourceId, dto);
  }

  @Patch('entries/:entryId')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Editar entrada' })
  updateEntry(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateEntryDto,
  ) {
    return this.write.updateEntry(entryId, dto);
  }

  @Delete('entries/:entryId')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Borrar entrada (y sub-entradas)' })
  async deleteEntry(@Param('entryId', ParseUUIDPipe) entryId: string) {
    await this.write.deleteEntry(entryId);
    return { deleted: true, entryId };
  }

  // ---- headwords ----
  @Post('entries/:entryId/headwords')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Añadir lema a una entrada' })
  createHeadword(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: CreateHeadwordDto,
  ) {
    return this.write.createHeadword(entryId, dto);
  }

  @Patch('headwords/:headwordId')
  @AssignedTo('headwordId', 'headword')
  @ApiOperation({ summary: 'Editar lema' })
  updateHeadword(
    @Param('headwordId', ParseUUIDPipe) headwordId: string,
    @Body() dto: UpdateHeadwordDto,
  ) {
    return this.write.updateHeadword(headwordId, dto);
  }

  @Delete('headwords/:headwordId')
  @AssignedTo('headwordId', 'headword')
  @ApiOperation({ summary: 'Borrar lema' })
  async deleteHeadword(@Param('headwordId', ParseUUIDPipe) headwordId: string) {
    await this.write.deleteHeadword(headwordId);
    return { deleted: true, headwordId };
  }

  // ---- senses ----
  @Post('entries/:entryId/senses')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Añadir acepción' })
  createSense(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: CreateSenseDto,
  ) {
    return this.write.createSense(entryId, dto);
  }

  @Patch('senses/:senseId')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Editar acepción' })
  updateSense(
    @Param('senseId', ParseUUIDPipe) senseId: string,
    @Body() dto: UpdateSenseDto,
  ) {
    return this.write.updateSense(senseId, dto);
  }

  @Delete('senses/:senseId')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Borrar acepción' })
  async deleteSense(@Param('senseId', ParseUUIDPipe) senseId: string) {
    await this.write.deleteSense(senseId);
    return { deleted: true, senseId };
  }

  // ---- cross-references ----
  @Post('senses/:senseId/cross-references')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Añadir referencia cruzada' })
  createRef(
    @Param('senseId', ParseUUIDPipe) senseId: string,
    @Body() dto: CreateCrossReferenceDto,
  ) {
    return this.write.createCrossReference(senseId, dto);
  }

  @Delete('cross-references/:refId')
  @AssignedTo('refId', 'crossReference')
  @ApiOperation({ summary: 'Borrar referencia cruzada' })
  async deleteRef(@Param('refId', ParseUUIDPipe) refId: string) {
    await this.write.deleteCrossReference(refId);
    return { deleted: true, refId };
  }
}
EOF

# --- Controller del admin ---
cat > "$LEX/lexicon-admin.controller.ts" <<'EOF'
import {
  BadRequestException, Body, Controller, Delete, Param, ParseUUIDPipe, Post,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';

interface UploadedXmlFile {
  fieldname: string; originalname: string; mimetype: string; size: number; buffer: Buffer;
}

@ApiTags('lexicon (admin)')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('lexicon')
export class LexiconAdminController {
  constructor(
    private readonly importService: LexiconImportService,
    private readonly adminService: LexiconAdminService,
    private readonly writeService: LexiconWriteService,
  ) {}

  @Post('import')
  @ApiOperation({ summary: 'Importar XDXF (admin)' })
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

  @Post('sources/:id/assign')
  @ApiOperation({ summary: 'Asignar editor a un diccionario' })
  assignEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignEditorDto,
  ) {
    return this.adminService.assignEditor(id, dto.userId);
  }

  @Delete('sources/:id/assign')
  @ApiOperation({ summary: 'Quitar editor asignado' })
  unassignEditor(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.unassignEditor(id);
  }

  @Delete('sources/:id')
  @ApiOperation({ summary: 'Borrar diccionario completo (solo admin)' })
  async deleteSource(@Param('id', ParseUUIDPipe) id: string) {
    await this.writeService.deleteSource(id);
    return { deleted: true, sourceId: id };
  }
}
EOF

# ------------------------------------------------------------------
echo "[6/6] Actualizando lexicon.module.ts"
# ------------------------------------------------------------------
cat > "$LEX/lexicon.module.ts" <<'EOF'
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
import { UserEntity } from '../auth/infrastructure/persistence/typeorm/entities/user.entity';
import { XdxfParserService } from './infrastructure/parsing/xdxf-parser.service';
import { LexiconImportService } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { LexiconExportService } from './application/services/lexicon-export.service';
import { CatalogService } from './application/services/catalog.service';
import { AssignedToGuard } from '../auth/infrastructure/guards/assigned-to.guard';
import { LexiconController } from './lexicon.controller';
import { LexiconEditorController } from './lexicon-editor.controller';
import { LexiconAdminController } from './lexicon-admin.controller';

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
      UserEntity,
    ]),
  ],
  controllers: [LexiconController, LexiconEditorController, LexiconAdminController],
  providers: [
    XdxfParserService,
    LexiconImportService,
    LexiconQueryService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
    CatalogService,
    AssignedToGuard,
  ],
  exports: [
    LexiconImportService,
    LexiconQueryService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
  ],
})
export class LexiconModule {}
EOF

echo
echo "================================================================"
echo "  LISTO"
echo "================================================================"
cat <<'EOF'

Reinicia el server (Ctrl+C + npm run start:dev).
Sin migraciones, sin nuevas dependencias.

Nuevos endpoints (Swagger en /docs):

  EDITOR / ADMIN (requiere Bearer):
    PATCH  /api/lexicon/sources/:id                       editar metadatos
    GET    /api/lexicon/sources/:id/export                descargar XDXF
    POST   /api/lexicon/sources/:sourceId/entries         crear entrada
    PATCH  /api/lexicon/entries/:entryId                  editar entrada
    DELETE /api/lexicon/entries/:entryId                  borrar entrada (+ hijos)
    POST   /api/lexicon/entries/:entryId/headwords        añadir lema
    PATCH  /api/lexicon/headwords/:headwordId             editar lema
    DELETE /api/lexicon/headwords/:headwordId             borrar lema
    POST   /api/lexicon/entries/:entryId/senses           añadir acepción
    PATCH  /api/lexicon/senses/:senseId                   editar acepción
    DELETE /api/lexicon/senses/:senseId                   borrar acepción
    POST   /api/lexicon/senses/:senseId/cross-references  añadir ref
    DELETE /api/lexicon/cross-references/:refId           borrar ref
    GET    /api/lexicon/me/assignments                    mis diccionarios

  ADMIN:
    POST   /api/lexicon/import                            importar XDXF
    POST   /api/lexicon/sources/:id/assign                asignar editor
    DELETE /api/lexicon/sources/:id/assign                quitar editor
    DELETE /api/lexicon/sources/:id                       borrar diccionario

Prueba rápida:

  1) Login admin → TOKEN
  2) Crear editor y asignarlo a un source
  3) Login editor → EDITOR_TOKEN
  4) Crear entrada:
       curl -X POST http://localhost:3000/api/lexicon/sources/$SOURCE_ID/entries \
         -H "Authorization: Bearer $EDITOR_TOKEN" \
         -H "Content-Type: application/json" \
         -d '{
           "headword": "guarapo",
           "senses": [{
             "senseNumber": 1,
             "grammaticalCategory": "sustantivo",
             "definitionText": "Jugo de la caña.",
             "crossReferences": ["cachaza"]
           }]
         }'
  5) Export:
       curl -H "Authorization: Bearer $EDITOR_TOKEN" \
         http://localhost:3000/api/lexicon/sources/$SOURCE_ID/export \
         -o export.xml
  6) Verificar que el export es reimportable:
       curl -F "file=@export.xml" \
         -H "Authorization: Bearer $TOKEN" \
         http://localhost:3000/api/lexicon/import

Seguridad a verificar:
  - Editor de otro source → 403 en PATCH /entries/:id
  - Editor intentando DELETE /sources/:id → 403 (solo admin)
  - Sin token → 401

EOF