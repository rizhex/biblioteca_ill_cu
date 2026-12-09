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
