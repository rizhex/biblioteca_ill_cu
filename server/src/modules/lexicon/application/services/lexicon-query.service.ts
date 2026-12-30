import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  ChildEntryDto, EntryDetailDto, EntryListItemDto, HeadwordDto,
  PaginatedEntriesDto, SearchResultDto, SenseDto, SourceDetailDto, SourceListItemDto,
} from '../dto/lexicon-response.dto';

@Injectable()
export class LexiconQueryService {
  constructor(private readonly dataSource: DataSource) {}

  async listSources(volumeId?: string, includeUnpublished = false): Promise<SourceListItemDto[]> {
    const params: any[] = [];
    const clauses: string[] = [];
    if (volumeId) clauses.push(`ds.volume_id = $${params.push(volumeId)}`);
    if (!includeUnpublished) clauses.push(`ds.is_published = true`);
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    const rows: any[] = await this.dataSource.query(
      `SELECT
         ds.id, ds.title, ds."fullTitle" AS "fullTitle", ds.file_name AS "fileName",
         ds.assigned_editor_id AS "assignedEditorId",
         ds.volume_id AS "volumeId",
         ds.is_published AS "isPublished",
         v.slug AS "volumeSlug", v.title AS "volumeTitle",
         ds.created_at AS "createdAt",
         ds.author_name AS "authorName",
         ds.publishing_date AS "publishingDate",
         ds.publishing_place AS "publishingPlace",
         ds.publisher AS "publisher",
         ds.dict_edition AS "dictEdition",
         ds.original_date_cent AS "originalDateCent",
         ds.cover_filename AS "coverFilename",
         ds.author_photo_filename AS "authorPhotoFilename",
         COUNT(DISTINCT le.id) AS "entryCount",
         COUNT(DISTINCT h.id)  AS "headwordCount",
         COUNT(DISTINCT s.id)  AS "senseCount"
       FROM dictionary_sources ds
       LEFT JOIN volumes v ON v.id = ds.volume_id
       LEFT JOIN lexical_entries le ON le.source_id = ds.id
       LEFT JOIN headwords h ON h.entry_id = le.id
       LEFT JOIN senses s ON s.entry_id = le.id
       ${where}
       GROUP BY ds.id, v.id
       ORDER BY COALESCE(ds.title, ds.file_name) ASC`,
      params,
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      fullTitle: r.fullTitle,
      fileName: r.fileName,
      assignedEditorId: r.assignedEditorId,
      volumeId: r.volumeId ?? null,
      volumeSlug: r.volumeSlug ?? null,
      volumeTitle: r.volumeTitle ?? null,
      isPublished: !!r.isPublished,
      entryCount: Number(r.entryCount),
      headwordCount: Number(r.headwordCount),
      senseCount: Number(r.senseCount),
      createdAt: r.createdAt?.toISOString?.() ?? r.createdAt,
      authorName: r.authorName ?? null,
      publishingDate: r.publishingDate ?? null,
      publishingPlace: r.publishingPlace ?? null,
      publisher: r.publisher ?? null,
      dictEdition: r.dictEdition ?? null,
      originalDateCent: r.originalDateCent ?? null,
      coverFilename: r.coverFilename ?? null,
      authorPhotoFilename: r.authorPhotoFilename ?? null,
    }));
  }

  async getSource(id: string, includeUnpublished = false): Promise<SourceDetailDto> {
    const publishedFilter = includeUnpublished ? '' : 'AND ds.is_published = true';
    const [row] = (await this.dataSource.query(
      `SELECT
         ds.*, ds.file_name AS "fileName",
         ds."fullTitle" AS "fullTitle",
         ds.assigned_editor_id AS "assignedEditorId",
         ds.volume_id AS "volumeId",
         ds.is_published AS "isPublished",
         v.slug AS "volumeSlug", v.title AS "volumeTitle",
         COUNT(DISTINCT le.id) AS "entryCount",
         COUNT(DISTINCT h.id)  AS "headwordCount",
         COUNT(DISTINCT s.id)  AS "senseCount"
       FROM dictionary_sources ds
       LEFT JOIN volumes v ON v.id = ds.volume_id
       LEFT JOIN lexical_entries le ON le.source_id = ds.id
       LEFT JOIN headwords h ON h.entry_id = le.id
       LEFT JOIN senses s ON s.entry_id = le.id
       WHERE ds.id = $1 ${publishedFilter}
       GROUP BY ds.id, v.id`,
      [id],
    )) as any[];
    if (!row) throw new NotFoundException(`Source ${id} no encontrado`);

    return {
      id: row.id, title: row.title, fullTitle: row.fullTitle, fileName: row.fileName,
      assignedEditorId: row.assignedEditorId,
      volumeId: row.volumeId ?? null,
      volumeSlug: row.volumeSlug ?? null,
      volumeTitle: row.volumeTitle ?? null,
      isPublished: !!row.isPublished,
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
      authorName: row.author_name ?? null,
      originalDateCent: row.original_date_cent ?? null,
      projectName: row.project_name ?? null,
      transcriptionAuthor: row.transcription_author ?? null,
      transcriptionDate: row.transcription_date ?? null,
      revisionAuthor: row.revision_author ?? null,
      revisionDate: row.revision_date ?? null,
      externalId: row.external_id ?? null,
      coverFilename: row.cover_filename ?? null,
      authorPhotoFilename: row.author_photo_filename ?? null,
    };
  }

  async listEntries(
    sourceId: string,
    page: number,
    limit: number,
    q?: string,
    includeUnpublished = false,
  ): Promise<PaginatedEntriesDto> {
    await this.getSource(sourceId, includeUnpublished);
    const offset = (page - 1) * limit;
    const params: any[] = [sourceId];
    const qActive = q && q.trim();

    let filter: string;
    if (qActive) {
      params.push(`%${q.trim()}%`);
      filter = `AND EXISTS (
        SELECT 1 FROM headwords h2
        WHERE h2.entry_id = e.id AND h2.display_form ILIKE $${params.length}
      )`;
    } else {
      filter = `AND e.parent_id IS NULL`;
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
              e.parent_id AS "parentId",
              COALESCE(array_agg(DISTINCT h.display_form) FILTER (WHERE h.id IS NOT NULL), '{}') AS headwords,
              COUNT(DISTINCT s.id) AS "senseCount",
              (SELECT COUNT(*) FROM lexical_entries c WHERE c.parent_id = e.id)::int AS "childrenCount",
              (SELECT s2.definition_text FROM senses s2
                WHERE s2.entry_id = e.id
                ORDER BY s2.sense_number LIMIT 1) AS "definitionPreview"
         FROM lexical_entries e
         LEFT JOIN headwords h ON h.entry_id = e.id
         LEFT JOIN senses s ON s.entry_id = e.id
        WHERE e.source_id = $1 ${filter}
        GROUP BY e.id
        ORDER BY MIN(h.display_form) FILTER (WHERE h.position = 0) NULLS LAST,
                 e.sort_order, e.created_at, e.id
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      data: rows.map((r) => ({
        id: r.id,
        externalId: r.externalId,
        parentId: r.parentId,
        headwords: r.headwords ?? [],
        infoText: r.infoText,
        senseCount: Number(r.senseCount),
        manuallyEdited: !!r.manuallyEdited,
        childrenCount: Number(r.childrenCount ?? 0),
        definitionPreview: r.definitionPreview ?? null,
      })) satisfies EntryListItemDto[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getEntry(entryId: string, includeUnpublished = false): Promise<EntryDetailDto> {
    const [entry] = (await this.dataSource.query(
      `SELECT e.id, e.source_id AS "sourceId", e.external_id AS "externalId",
              e.parent_id AS "parentId", e.info_text AS "infoText",
              e.manually_edited AS "manuallyEdited",
              ds.is_published AS "sourceIsPublished",
              (SELECT string_agg(h.display_form, ', ' ORDER BY h.position)
                 FROM headwords h WHERE h.entry_id = e.parent_id) AS "parentHeadword"
         FROM lexical_entries e
         JOIN dictionary_sources ds ON ds.id = e.source_id
         WHERE e.id = $1`,
      [entryId],
    )) as any[];
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    if (!includeUnpublished && !entry.sourceIsPublished) {
      throw new NotFoundException(`Entry ${entryId} no encontrada`);
    }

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
              s.definition_html AS "definitionHtml",
              s.usage_notes AS "usageNotes",
              s.etymology
         FROM senses s
         LEFT JOIN grammatical_categories gc ON gc.id = s.grammatical_category_id
         LEFT JOIN semantic_categories sc ON sc.id = s.semantic_category_id
         LEFT JOIN geographic_usages gu ON gu.id = s.geographic_usage_id
        WHERE s.entry_id = $1
        ORDER BY s.sense_number`,
      [entryId],
    );

    const refsBySense = new Map<string, { id: string; text: string; targetHeadwordId: string | null; targetEntryId: string | null }[]>();
    const senseIds = sensesRows.map((s) => s.id);
    if (senseIds.length > 0) {
      const refRows: any[] = await this.dataSource.query(
        `SELECT cr.id, cr.sense_id AS "senseId", cr.target_text AS "text",
                cr.target_headword_id AS "targetHeadwordId",
                h.entry_id AS "targetEntryId"
           FROM cross_references cr
           LEFT JOIN headwords h ON h.id = cr.target_headword_id
          WHERE cr.sense_id = ANY($1)`,
        [senseIds],
      );
      for (const r of refRows) {
        const list = refsBySense.get(r.senseId) ?? [];
        list.push({
          id: r.id,
          text: r.text,
          targetHeadwordId: r.targetHeadwordId,
          targetEntryId: r.targetEntryId ?? null,
        });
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
      definitionHtml: s.definitionHtml ?? null,
      usageNotes: s.usageNotes ?? null,
      etymology: s.etymology,
      crossReferences: refsBySense.get(s.id) ?? [],
    }));

    const childrenRows: any[] = await this.dataSource.query(
      `SELECT e.id,
              COALESCE(array_agg(h.display_form ORDER BY h.position) FILTER (WHERE h.id IS NOT NULL), '{}') AS headwords,
              (SELECT COUNT(*) FROM senses s WHERE s.entry_id = e.id)::int AS "senseCount"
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
      id: c.id,
      displayForm: (c.headwords as string[]).join(', ') || '—',
      senseCount: Number(c.senseCount ?? 0),
    }));

    return {
      id: entry.id,
      sourceId: entry.sourceId,
      externalId: entry.externalId,
      parentId: entry.parentId,
      parentHeadword: entry.parentHeadword ?? null,
      headwords, infoText: entry.infoText, senses, children,
      manuallyEdited: !!entry.manuallyEdited,
    };
  }

  async search(q: string, limit = 20, includeUnpublished = false, siglo?: string): Promise<SearchResultDto[]> {
    if (!q || !q.trim()) return [];
    const trimmed = q.trim();
    const publishedClause = includeUnpublished ? '' : 'AND ds.is_published = true';
    const params: any[] = [trimmed, limit];
    let sigloClause = '';
    if (siglo) {
      if (siglo === 'sin-fecha') {
        sigloClause = "AND (ds.publishing_date IS NULL OR ds.publishing_date = '' OR NOT (ds.publishing_date ~ '^[0-9]{4}'))";
      } else {
        const ranges: Record<string, [number, number]> = {
          xviii: [1701, 1800],
          xix: [1801, 1900],
          xx: [1901, 2000],
          xxi: [2001, 2100],
        };
        const r = ranges[siglo];
        if (r) {
          params.push(r[0], r[1]);
          sigloClause = `AND (ds.publishing_date ~ '^[0-9]{4}' AND substring(ds.publishing_date FROM 1 FOR 4)::int BETWEEN $${params.length - 1} AND $${params.length})`;
        }
      }
    }
    const rows: any[] = await this.dataSource.query(
      `SELECT h.id AS "headwordId", h.entry_id AS "entryId",
              h.display_form AS "displayForm",
              similarity(h.display_form, $1)::float AS similarity,
              le.parent_id AS "parentId",
              (SELECT string_agg(h2.display_form, ', ' ORDER BY h2.position)
                 FROM headwords h2 WHERE h2.entry_id = le.parent_id) AS "parentHeadword",
              ds.id AS "sourceId",
              ds.title AS "sourceTitle",
              ds.file_name AS "sourceFileName",
              ds.publishing_date AS "sourcePublishingDate",
              (SELECT s.definition_text FROM senses s
                WHERE s.entry_id = le.id
                ORDER BY s.sense_number LIMIT 1) AS "definitionPreview"
         FROM headwords h
         JOIN lexical_entries le ON le.id = h.entry_id
         JOIN dictionary_sources ds ON ds.id = le.source_id
        WHERE (h.display_form % $1 OR h.display_form ILIKE '%' || $1 || '%')
          ${publishedClause}
          ${sigloClause}
        ORDER BY similarity(h.display_form, $1) DESC, h.display_form ASC
        LIMIT $2`,
      params,
    );
    return rows.map((r) => ({
      headwordId: r.headwordId,
      entryId: r.entryId,
      displayForm: r.displayForm,
      similarity: Number(r.similarity),
      parentId: r.parentId,
      parentHeadword: r.parentHeadword,
      sourceId: r.sourceId,
      sourceTitle: r.sourceTitle,
      sourceFileName: r.sourceFileName,
      sourcePublishingDate: r.sourcePublishingDate ?? null,
      definitionPreview: r.definitionPreview,
    })) as SearchResultDto[];
  }

  async autocomplete(
    q: string,
    limit = 10,
    includeUnpublished = false,
  ): Promise<{ id: string; displayForm: string; entryId: string }[]> {
    if (!q || !q.trim()) return [];
    const trimmed = q.trim();
    const publishedClause = includeUnpublished ? '' : 'AND ds.is_published = true';
    const rows: any[] = await this.dataSource.query(
      `SELECT h.id, h.entry_id AS "entryId", h.display_form AS "displayForm"
         FROM headwords h
         JOIN lexical_entries le ON le.id = h.entry_id
         JOIN dictionary_sources ds ON ds.id = le.source_id
        WHERE (h.display_form ILIKE $1 || '%' OR h.display_form % $1)
          ${publishedClause}
        ORDER BY similarity(h.display_form, $1) DESC, h.display_form ASC
        LIMIT $2`,
      [trimmed, limit],
    );
    return rows.map((r) => ({ id: r.id, entryId: r.entryId, displayForm: r.displayForm }));
  }

  async listMarks(): Promise<Array<{
    cssClass: string;
    name: string;
    styles: string | null;
    groupKind: string;
  }>> {
    return this.dataSource.query(`
      SELECT css_class AS "cssClass", name, styles, group_kind AS "groupKind"
        FROM marks
       ORDER BY sort_order
    `);
  }
}
