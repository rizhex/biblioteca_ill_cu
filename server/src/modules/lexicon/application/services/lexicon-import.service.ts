import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import { XdxfParserService } from '../../infrastructure/parsing/xdxf-parser.service';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { VolumeEntity } from '../../infrastructure/persistence/typeorm/entities/volume.entity';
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

  async importXml(xmlContent: string, fileName: string, volumeId?: string | null): Promise<ImportResult> {
    const started = Date.now();
    const parsed = this.parser.parse(xmlContent, fileName);
    this.logger.log(`Parseadas ${parsed.entries.length} entradas de "${fileName}"`);

    return this.dataSource.transaction(async (manager) => {
      if (volumeId) {
        const v = await manager.findOne(VolumeEntity, { where: { id: volumeId } });
        if (!v) throw new BadRequestException(`Volumen ${volumeId} no existe`);
      }
      const source = await this.upsertSource(manager, parsed.source, volumeId ?? null);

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

  private async upsertSource(
    manager: EntityManager,
    s: ParsedSource,
    volumeId: string | null,
  ): Promise<DictionarySourceEntity> {
    const existing = s.fileName
      ? await manager.findOne(DictionarySourceEntity, { where: { fileName: s.fileName } })
      : null;
    if (existing) {
      Object.assign(existing, s);
      if (volumeId) existing.volumeId = volumeId;
      return manager.save(existing);
    }
    return manager.save(manager.create(DictionarySourceEntity, { ...s, volumeId, isPublished: false }));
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
