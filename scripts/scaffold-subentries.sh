#!/usr/bin/env bash
set -euo pipefail

if [ ! -d server ] || [ ! -d client ]; then
  echo "⚠️  Ejecuta desde la raíz del repo (donde están server/ y client/)."
  exit 1
fi

echo "================================================================"
echo "  Sub-entradas: listar jerárquico + crear hijos"
echo "================================================================"

# ================================================================
echo "[1/7] Backend: lexicon-query.service.ts"
# ================================================================
QUERY_SVC="server/src/modules/lexicon/application/services/lexicon-query.service.ts"

cat > "$QUERY_SVC" <<'EOF'
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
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
         ds.id, ds.title, ds."fullTitle" AS "fullTitle", ds.file_name AS "fileName",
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
         ds."fullTitle" AS "fullTitle",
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
      id: row.id, title: row.title, fullTitle: row.fullTitle, fileName: row.fileName,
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

  /**
   * Sin `q`: solo entradas de primer nivel (padres).
   * Con `q`: busca en TODAS las entradas (padres + sub-entradas), y cada
   * resultado indica con `parentId` si es una sub-entrada.
   */
  async listEntries(
    sourceId: string,
    page: number,
    limit: number,
    q?: string,
  ): Promise<PaginatedEntriesDto> {
    await this.getSource(sourceId);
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
              (SELECT COUNT(*) FROM lexical_entries c WHERE c.parent_id = e.id)::int AS "childrenCount"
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
        parentId: r.parentId,
        headwords: r.headwords ?? [],
        infoText: r.infoText,
        senseCount: Number(r.senseCount),
        manuallyEdited: !!r.manuallyEdited,
        childrenCount: Number(r.childrenCount ?? 0),
      })) satisfies EntryListItemDto[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getEntry(entryId: string): Promise<EntryDetailDto> {
    const [entry] = (await this.dataSource.query(
      `SELECT e.id, e.source_id AS "sourceId", e.external_id AS "externalId",
              e.parent_id AS "parentId", e.info_text AS "infoText",
              e.manually_edited AS "manuallyEdited",
              (SELECT string_agg(h.display_form, ', ' ORDER BY h.position)
                 FROM headwords h WHERE h.entry_id = e.parent_id) AS "parentHeadword"
         FROM lexical_entries e WHERE e.id = $1`,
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

    const refsBySense = new Map<string, { id: string; text: string; targetHeadwordId: string | null }[]>();
    const senseIds = sensesRows.map((s) => s.id);
    if (senseIds.length > 0) {
      const refRows: any[] = await this.dataSource.query(
        `SELECT id, sense_id AS "senseId", target_text AS "text", target_headword_id AS "targetHeadwordId"
           FROM cross_references WHERE sense_id = ANY($1)`,
        [senseIds],
      );
      for (const r of refRows) {
        const list = refsBySense.get(r.senseId) ?? [];
        list.push({ id: r.id, text: r.text, targetHeadwordId: r.targetHeadwordId });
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

# ---------- DTO actualizado ----------
cat > "server/src/modules/lexicon/application/dto/lexicon-response.dto.ts" <<'EOF'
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
  parentId: string | null;
  headwords: string[];
  infoText: string | null;
  senseCount: number;
  manuallyEdited: boolean;
  childrenCount: number;
}

export interface PaginatedEntriesDto {
  data: EntryListItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CrossReferenceDto {
  id: string;
  text: string;
  targetHeadwordId: string | null;
}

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

export interface HeadwordDto {
  id: string;
  displayForm: string;
  regForm: string | null;
}

export interface ChildEntryDto {
  id: string;
  displayForm: string;
  senseCount: number;
}

export interface EntryDetailDto {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  parentHeadword: string | null;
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

# ================================================================
echo "[2/7] Frontend: types.ts"
# ================================================================
cat > client/src/features/lexicon/types.ts <<'EOF'
export interface SourceListItem {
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

export interface SourceDetail extends SourceListItem {
  publisher: string | null;
  publishingPlace: string | null;
  publishingDate: string | null;
  dictEdition: string | null;
  dictSrcUrl: string | null;
  geoIso: string | null;
  remarks: string | null;
  description: string | null;
}

export interface EntryListItem {
  id: string;
  externalId: string | null;
  parentId: string | null;
  headwords: string[];
  infoText: string | null;
  senseCount: number;
  manuallyEdited: boolean;
  childrenCount: number;
}

export interface PaginatedEntries {
  data: EntryListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HeadwordDto {
  id: string;
  displayForm: string;
  regForm: string | null;
}

export interface CrossReferenceDto {
  id: string;
  text: string;
  targetHeadwordId: string | null;
}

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

export interface ChildEntryDto {
  id: string;
  displayForm: string;
  senseCount: number;
}

export interface EntryDetail {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  parentHeadword: string | null;
  headwords: HeadwordDto[];
  infoText: string | null;
  senses: SenseDto[];
  children: ChildEntryDto[];
  manuallyEdited: boolean;
}

export interface SearchResult {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
}
EOF

# ================================================================
echo "[3/7] Frontend: source-detail.tsx (indicador de sub-entradas + badge al buscar)"
# ================================================================
cat > client/src/pages/source-detail.tsx <<'EOF'
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, CornerDownRight, Download, Pencil, Plus, ScrollText,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntries, useExportSource, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function SourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? '1');
  const q = params.get('q') ?? '';
  const user = useAuthStore((s) => s.user);

  const { data: source, isLoading: loadingSource } = useSource(id);
  const { data: entries, isLoading: loadingEntries } = useEntries(id, {
    page, limit: 50, q: q || undefined,
  });
  const exp = useExportSource();

  function setPage(next: number) {
    const p = new URLSearchParams(params);
    p.set('page', String(next));
    setParams(p);
  }
  function setQuery(next: string) {
    const p = new URLSearchParams(params);
    if (next) p.set('q', next); else p.delete('q');
    p.set('page', '1');
    setParams(p);
  }

  if (loadingSource) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!source) return <p className="text-sm text-destructive">Diccionario no encontrado.</p>;

  const canEdit = user && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/sources" className="text-sm text-muted-foreground hover:text-foreground">
          ← Diccionarios
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              {source.title ?? source.fileName}
            </h1>
            {source.fullTitle && (
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{source.fullTitle}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span>{source.entryCount} entradas</span>
              <span>·</span>
              <span>{source.headwordCount} lemas</span>
              <span>·</span>
              <span>{source.senseCount} acepciones</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => exp.mutate(id!)} disabled={exp.isPending}>
              <Download size={14} /> Exportar
            </Button>
            {canEdit && (
              <>
                <Link to={`/sources/${id}/entries/new`}>
                  <Button variant="secondary" size="sm">
                    <Plus size={14} /> Nueva entrada
                  </Button>
                </Link>
                <Link to={`/sources/${id}/edit`}>
                  <Button size="sm">
                    <Pencil size={14} /> Editar
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="relative">
        <ScrollText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar entradas por lema…"
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {q && (
        <p className="text-xs text-muted-foreground">
          Buscando en <strong>todas las entradas</strong> (incluyendo sub-entradas).
          Las sub-entradas se marcan con un badge.
        </p>
      )}

      {loadingEntries && <p className="text-sm text-muted-foreground">Cargando entradas…</p>}

      {entries && (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {entries.data.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted-foreground">
                No hay entradas{q ? ' que coincidan con el filtro' : ''}.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {entries.data.map((e) => (
                  <li key={e.id}>
                    <Link
                      to={`/entries/${e.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50"
                    >
                      <span className="font-serif text-lg font-medium shrink-0">
                        {e.headwords.join(', ') || <em className="text-muted-foreground">—</em>}
                      </span>

                      {e.parentId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                          <CornerDownRight size={10} />
                          sub-entrada
                        </span>
                      )}

                      <span className="text-xs text-muted-foreground">
                        {e.senseCount} {e.senseCount === 1 ? 'acepción' : 'acepciones'}
                      </span>

                      {e.manuallyEdited && (
                        <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                          editada
                        </span>
                      )}

                      {e.childrenCount > 0 && (
                        <span className="rounded-full bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary">
                          {e.childrenCount} sub-entrada{e.childrenCount === 1 ? '' : 's'}
                        </span>
                      )}

                      <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {entries.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Página {entries.page} de {entries.totalPages} · {entries.total} entradas
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, entries.page - 1))}
                  disabled={entries.page <= 1}
                >
                  <ChevronLeft size={14} /> Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(entries.totalPages, entries.page + 1))}
                  disabled={entries.page >= entries.totalPages}
                >
                  Siguiente <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
EOF

# ================================================================
echo "[4/7] Frontend: entry-detail.tsx (breadcrumb + crear sub-entrada)"
# ================================================================
cat > client/src/pages/entry-detail.tsx <<'EOF'
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, CornerDownRight, MapPin, Pencil, Plus, Tag, Type } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntry, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

function Chip({
  icon: Icon, label, tone,
}: { icon: typeof Type; label: string; tone: 'gram' | 'sem' | 'geo' | 'edit' | 'sub' }) {
  const tones = {
    gram: 'bg-gram-bg text-gram-fg',
    sem: 'bg-sem-bg text-sem-fg',
    geo: 'bg-geo-bg text-geo-fg',
    edit: 'bg-edit-bg text-edit-fg',
    sub: 'bg-primary/10 text-primary',
  } as const;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>
      <Icon size={11} /> {label}
    </span>
  );
}

export function EntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-8 animate-fade-in">
      {source && (
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to={`/sources/${source.id}`} className="hover:text-foreground">
            ← {source.title ?? source.fileName}
          </Link>
          {entry.parentHeadword && entry.parentId && (
            <>
              <span>/</span>
              <Link to={`/entries/${entry.parentId}`} className="hover:text-foreground">
                {entry.parentHeadword}
              </Link>
            </>
          )}
        </nav>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          {entry.parentId && (
            <Chip icon={CornerDownRight} label="Sub-entrada" tone="sub" />
          )}
          <h1 className="font-serif text-4xl font-semibold tracking-tight">
            {entry.headwords.map((h) => h.displayForm).join(', ') || <em className="text-muted-foreground">—</em>}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {entry.externalId && (
              <span className="font-mono text-xs text-muted-foreground">{entry.externalId}</span>
            )}
            {entry.manuallyEdited && <Chip icon={Pencil} label="editada" tone="edit" />}
          </div>
          {entry.infoText && (
            <p className="max-w-2xl text-sm text-muted-foreground">{entry.infoText}</p>
          )}
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Link to={`/sources/${entry.sourceId}/entries/new?parentId=${entry.id}`}>
              <Button variant="secondary" size="sm">
                <Plus size={14} /> Sub-entrada
              </Button>
            </Link>
            <Link to={`/entries/${entry.id}/edit`}>
              <Button size="sm">
                <Pencil size={14} /> Editar
              </Button>
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-6">
        {entry.senses.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Esta entrada aún no tiene acepciones.
          </div>
        )}
        {entry.senses.map((sense) => (
          <article key={sense.id} className="space-y-3 rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">
                {sense.senseNumber}
              </span>
              Acepción
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />}
              {sense.semanticCategory && <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />}
              {sense.geographicUsage && <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />}
            </div>
            {sense.definitionText && (
              <p className="font-serif text-lg leading-relaxed">{sense.definitionText}</p>
            )}
            {sense.etymology && (
              <p className="text-sm italic text-muted-foreground">Etim.: {sense.etymology}</p>
            )}
            {sense.crossReferences.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-muted-foreground">Ver también:</span>
                {sense.crossReferences.map((ref) => (
                  <span
                    key={ref.id}
                    className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
                  >
                    {ref.text} <ArrowUpRight size={11} />
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {entry.children.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold">
            Sub-entradas <span className="text-sm font-normal text-muted-foreground">({entry.children.length})</span>
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {entry.children.map((child) => (
              <li key={child.id}>
                <Link
                  to={`/entries/${child.id}`}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-muted/50"
                >
                  <span className="font-serif">{child.displayForm}</span>
                  <span className="flex items-center gap-3 text-xs text-muted-foreground">
                    {child.senseCount} {child.senseCount === 1 ? 'acepción' : 'acepciones'}
                    <ArrowUpRight size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
EOF

# ================================================================
echo "[5/7] Frontend: entry-edit.tsx (breadcrumb al padre + refs borrables)"
# ================================================================
# Parcheamos solo las partes relevantes: breadcrumb en cabecera + CrossReferencesSection
# Vamos a regenerar el archivo completo para no dejar cabos sueltos.
cat > client/src/pages/entry-edit.tsx <<'EOF'
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle, CornerDownRight, Loader2, Plus, Save, Trash2, X,
} from 'lucide-react';
import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';
import {
  useCreateCrossReference, useCreateHeadword, useCreateSense,
  useDeleteCrossReference, useDeleteEntry, useDeleteHeadword, useDeleteSense,
  useEntry, useSource, useUpdateEntry, useUpdateHeadword, useUpdateSense,
} from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type { CreateSenseDto, HeadwordDto, SenseDto } from '@/features/lexicon/types';

export function EntryEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);
  if (!canEdit) {
    return <Card><p className="text-sm text-destructive">No tienes permiso para editar esta entrada.</p></Card>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap">
          <Link to={`/entries/${entry.id}`} className="hover:text-foreground">
            ← Volver a la entrada
          </Link>
          {entry.parentHeadword && entry.parentId && (
            <>
              <span>/</span>
              <Link to={`/entries/${entry.parentId}`} className="hover:text-foreground">
                {entry.parentHeadword}
              </Link>
            </>
          )}
        </nav>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Editar: {entry.headwords.map((h) => h.displayForm).join(', ') || '—'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
          {entry.parentId && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              <CornerDownRight size={10} /> sub-entrada
            </span>
          )}
          Diccionario:{' '}
          <Link to={`/sources/${entry.sourceId}`} className="hover:underline">
            {source?.title ?? source?.fileName}
          </Link>
        </p>
      </div>

      <EntryInfoSection entryId={entry.id} infoText={entry.infoText} />
      <HeadwordsSection entryId={entry.id} headwords={entry.headwords} />
      <SensesSection entryId={entry.id} senses={entry.senses} />
      <DangerZone entryId={entry.id} sourceId={entry.sourceId} isChild={!!entry.parentId} />
    </div>
  );
}

function EntryInfoSection({ entryId, infoText }: { entryId: string; infoText: string | null }) {
  const [value, setValue] = useState(infoText ?? '');
  const update = useUpdateEntry(entryId);

  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Información general</h2>
      <div className="mt-3 space-y-3">
        <Field label="Info / notas de la entrada">
          <Textarea rows={2} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button onClick={() => update.mutate({ infoText: value || null })} disabled={update.isPending}>
            {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar
          </Button>
        </div>
      </div>
    </Card>
  );
}

function HeadwordsSection({ entryId, headwords }: { entryId: string; headwords: HeadwordDto[] }) {
  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Lemas (headwords)</h2>
      <div className="mt-3 space-y-3">
        {headwords.map((hw) => (
          <HeadwordRow key={hw.id} entryId={entryId} headword={hw} />
        ))}
        <NewHeadwordRow entryId={entryId} nextPosition={headwords.length} />
      </div>
    </Card>
  );
}

function HeadwordRow({ entryId, headword }: { entryId: string; headword: HeadwordDto }) {
  const [display, setDisplay] = useState(headword.displayForm);
  const [reg, setReg] = useState(headword.regForm ?? '');
  const update = useUpdateHeadword(entryId);
  const del = useDeleteHeadword(entryId);

  const dirty = display !== headword.displayForm || (reg || '') !== (headword.regForm ?? '');

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
      <Input value={display} onChange={(e) => setDisplay(e.target.value)} className="flex-1 min-w-[150px]" placeholder="Lema" />
      <Input value={reg} onChange={(e) => setReg(e.target.value)} className="w-40" placeholder="reg (opcional)" />
      <Button
        size="sm"
        variant="outline"
        disabled={!dirty || update.isPending}
        onClick={() => update.mutate({ id: headword.id, dto: { displayForm: display, regForm: reg || null } })}
      >
        {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => { if (confirm(`¿Borrar el lema "${headword.displayForm}"?`)) del.mutate(headword.id); }}
        disabled={del.isPending}
      >
        <Trash2 size={14} />
      </Button>
    </div>
  );
}

function NewHeadwordRow({ entryId, nextPosition }: { entryId: string; nextPosition: number }) {
  const [display, setDisplay] = useState('');
  const [reg, setReg] = useState('');
  const create = useCreateHeadword(entryId);

  function add() {
    if (!display.trim()) return;
    create.mutate(
      { displayForm: display.trim(), regForm: reg.trim() || undefined, position: nextPosition },
      { onSuccess: () => { setDisplay(''); setReg(''); } },
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-border p-2 bg-muted/20">
      <Input value={display} onChange={(e) => setDisplay(e.target.value)} className="flex-1 min-w-[150px]" placeholder="Nuevo lema…" />
      <Input value={reg} onChange={(e) => setReg(e.target.value)} className="w-40" placeholder="reg (opcional)" />
      <Button size="sm" onClick={add} disabled={!display.trim() || create.isPending}>
        {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        Añadir
      </Button>
    </div>
  );
}

function SensesSection({ entryId, senses }: { entryId: string; senses: SenseDto[] }) {
  const nextNumber = senses.length > 0 ? Math.max(...senses.map((s) => s.senseNumber)) + 1 : 1;
  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Acepciones</h2>
      <div className="mt-3 space-y-4">
        {senses.map((sense) => (
          <SenseRow key={sense.id} entryId={entryId} sense={sense} />
        ))}
        <NewSenseRow entryId={entryId} nextNumber={nextNumber} />
      </div>
    </Card>
  );
}

function SenseRow({ entryId, sense }: { entryId: string; sense: SenseDto }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    senseNumber: sense.senseNumber,
    grammaticalCategory: sense.grammaticalCategory ?? '',
    semanticCategory: sense.semanticCategory ?? '',
    geographicUsage: sense.geographicUsage ?? '',
    definitionText: sense.definitionText ?? '',
    etymology: sense.etymology ?? '',
  });
  const update = useUpdateSense(entryId);
  const del = useDeleteSense(entryId);

  function save() {
    update.mutate({
      id: sense.id,
      dto: {
        senseNumber: form.senseNumber,
        grammaticalCategory: form.grammaticalCategory || null,
        semanticCategory: form.semanticCategory || null,
        geographicUsage: form.geographicUsage || null,
        definitionText: form.definitionText || null,
        etymology: form.etymology || null,
      },
    });
  }

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-2">
        <span className="grid size-6 place-items-center rounded-full bg-card text-xs font-semibold">
          {sense.senseNumber}
        </span>
        <span className="flex-1 text-sm truncate">{sense.definitionText ?? '(sin definición)'}</span>
        <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? <X size={14} /> : 'Editar'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => { if (confirm(`¿Borrar acepción ${sense.senseNumber}?`)) del.mutate(sense.id); }}
          disabled={del.isPending}
        >
          <Trash2 size={14} />
        </Button>
      </div>

      {open && (
        <div className="space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Nº">
              <Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Categoría gramatical">
              <Input value={form.grammaticalCategory} onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })} />
            </Field>
            <Field label="Categoría semántica">
              <Input value={form.semanticCategory} onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })} />
            </Field>
            <Field label="Geográfico">
              <Input value={form.geographicUsage} onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })} />
            </Field>
          </div>
          <Field label="Definición">
            <Textarea rows={2} value={form.definitionText} onChange={(e) => setForm({ ...form, definitionText: e.target.value })} />
          </Field>
          <Field label="Etimología">
            <Input value={form.etymology} onChange={(e) => setForm({ ...form, etymology: e.target.value })} />
          </Field>
          <div className="flex justify-end">
            <Button onClick={save} disabled={update.isPending}>
              {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Guardar acepción
            </Button>
          </div>

          <CrossReferencesSection entryId={entryId} senseId={sense.id} refs={sense.crossReferences} />
        </div>
      )}
    </div>
  );
}

function CrossReferencesSection({
  entryId, senseId, refs,
}: { entryId: string; senseId: string; refs: SenseDto['crossReferences'] }) {
  const [text, setText] = useState('');
  const create = useCreateCrossReference(entryId);
  const del = useDeleteCrossReference(entryId);

  return (
    <div className="mt-3 rounded-md border border-border bg-muted/20 p-3">
      <h4 className="text-sm font-medium">Referencias cruzadas</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {refs.length === 0 && <li className="text-xs text-muted-foreground">Sin referencias.</li>}
        {refs.map((r) => (
          <li key={r.id} className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg">
            {r.text}
            <button
              type="button"
              onClick={() => del.mutate(r.id)}
              className="opacity-60 hover:opacity-100"
              title="Borrar referencia"
              disabled={del.isPending}
            >
              <X size={10} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="texto de referencia (ej: cachaza)" className="h-8 text-xs" />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (!text.trim()) return;
            create.mutate({ senseId, targetText: text.trim() }, { onSuccess: () => setText('') });
          }}
          disabled={!text.trim() || create.isPending}
        >
          <Plus size={12} />
        </Button>
      </div>
    </div>
  );
}

function NewSenseRow({ entryId, nextNumber }: { entryId: string; nextNumber: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CreateSenseDto>({
    senseNumber: nextNumber,
    grammaticalCategory: '',
    semanticCategory: '',
    geographicUsage: '',
    definitionText: '',
    etymology: '',
  });
  const create = useCreateSense(entryId);

  function save() {
    create.mutate(
      {
        senseNumber: form.senseNumber,
        grammaticalCategory: form.grammaticalCategory || undefined,
        semanticCategory: form.semanticCategory || undefined,
        geographicUsage: form.geographicUsage || undefined,
        definitionText: form.definitionText || undefined,
        etymology: form.etymology || undefined,
      },
      { onSuccess: () => { setOpen(false); setForm({ ...form, senseNumber: nextNumber + 1, definitionText: '' }); } },
    );
  }

  if (!open) {
    return (
      <div className="rounded-md border border-dashed border-border bg-muted/20 p-3 text-center">
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Plus size={14} /> Añadir acepción
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Nueva acepción</h4>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}><X size={14} /></Button>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Nº"><Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} /></Field>
        <Field label="Gramatical"><Input value={form.grammaticalCategory ?? ''} onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })} /></Field>
        <Field label="Semántica"><Input value={form.semanticCategory ?? ''} onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })} /></Field>
        <Field label="Geográfico"><Input value={form.geographicUsage ?? ''} onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })} /></Field>
      </div>
      <Field label="Definición"><Textarea rows={2} value={form.definitionText ?? ''} onChange={(e) => setForm({ ...form, definitionText: e.target.value })} /></Field>
      <Field label="Etimología"><Input value={form.etymology ?? ''} onChange={(e) => setForm({ ...form, etymology: e.target.value })} /></Field>
      <div className="flex justify-end">
        <Button onClick={save} disabled={create.isPending}>
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Crear acepción
        </Button>
      </div>
    </div>
  );
}

function DangerZone({ entryId, sourceId, isChild }: { entryId: string; sourceId: string; isChild: boolean }) {
  const del = useDeleteEntry(entryId, sourceId);
  return (
    <Card className="border-destructive/30">
      <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
        <AlertTriangle size={18} className="text-destructive" /> Zona peligrosa
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {isChild
          ? 'Borrar esta sub-entrada eliminará también sus acepciones y referencias.'
          : 'Borrar esta entrada eliminará también sus sub-entradas, acepciones y referencias.'}
      </p>
      <div className="mt-4">
        <Button
          variant="danger"
          onClick={() => {
            const msg = isChild
              ? '¿Borrar esta sub-entrada?'
              : '¿Borrar esta entrada y todas sus sub-entradas? Esta acción no se puede deshacer.';
            if (confirm(msg)) del.mutate();
          }}
          disabled={del.isPending}
        >
          {del.isPending && <Loader2 size={14} className="animate-spin" />}
          <Trash2 size={14} /> {isChild ? 'Borrar sub-entrada' : 'Borrar entrada'}
        </Button>
      </div>
    </Card>
  );
}
EOF

# ================================================================
echo "[6/7] Frontend: new-entry.tsx (soporta ?parentId=)"
# ================================================================
cat > client/src/pages/new-entry.tsx <<'EOF'
import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CornerDownRight, Loader2 } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import { useCreateEntry, useEntry, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function NewEntryPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const parentId = searchParams.get('parentId');

  const { data: source } = useSource(id);
  const { data: parentEntry } = useEntry(parentId ?? undefined);
  const user = useAuthStore((s) => s.user);
  const create = useCreateEntry(id!);

  const [form, setForm] = useState({ headword: '', regForm: '', infoText: '' });

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);
  if (!canEdit) {
    return <Card><p className="text-sm text-destructive">Sin permiso para este diccionario.</p></Card>;
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.headword.trim()) return;
    create.mutate({
      headword: form.headword.trim(),
      regForm: form.regForm.trim() || undefined,
      infoText: form.infoText.trim() || undefined,
      parentId: parentId || undefined,
    });
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <Link
          to={parentId ? `/entries/${parentId}` : `/sources/${id}`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Volver
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          {parentId ? 'Nueva sub-entrada' : 'Nueva entrada'}
        </h1>
        {source && (
          <p className="text-sm text-muted-foreground mt-1">
            en {source.title ?? source.fileName}
          </p>
        )}
      </div>

      {parentEntry && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm flex items-center gap-2">
          <CornerDownRight size={14} className="text-primary" />
          <span className="text-muted-foreground">Sub-entrada de:</span>
          <strong className="font-serif">
            {parentEntry.headwords.map((h) => h.displayForm).join(', ')}
          </strong>
          <Link
            to={`/entries/${parentEntry.id}`}
            className="ml-auto text-xs text-primary hover:underline"
          >
            Ver padre
          </Link>
        </div>
      )}

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Lema principal *">
            <Input
              autoFocus
              required
              value={form.headword}
              onChange={(e) => setForm({ ...form, headword: e.target.value })}
              placeholder={parentId ? 'ej: partir chinas' : 'ej: guarapo'}
            />
          </Field>
          <Field label="Forma reglada (opcional)">
            <Input
              value={form.regForm}
              onChange={(e) => setForm({ ...form, regForm: e.target.value })}
            />
          </Field>
          <Field label="Info / notas (opcional)">
            <Textarea
              rows={2}
              value={form.infoText}
              onChange={(e) => setForm({ ...form, infoText: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Link to={parentId ? `/entries/${parentId}` : `/sources/${id}`}>
              <Button type="button" variant="ghost">Cancelar</Button>
            </Link>
            <Button type="submit" disabled={!form.headword.trim() || create.isPending}>
              {create.isPending && <Loader2 size={14} className="animate-spin" />}
              {parentId ? 'Crear sub-entrada' : 'Crear y editar'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
EOF

# ================================================================
echo "[7/7] Recompilando (server watch recargará solo)"
# ================================================================
cat <<'EOF'

Cambios aplicados:
  Backend:
    • listEntries: solo top-level sin filtro. Con q, busca en TODAS.
    • EntryListItemDto: childrenCount + parentId (en vez de hasChildren).
    • getEntry: devuelve parentHeadword para breadcrumb.
    • CrossReferenceDto ahora incluye id (se puede borrar individual).
  Frontend:
    • source-detail: muestra "N sub-entradas" badge; marca sub-entradas
      cuando hay búsqueda activa.
    • entry-detail: breadcrumb al padre, badge "Sub-entrada",
      botón "Sub-entrada" para crear hijo, lista de hijos con
      sentido-count.
    • entry-edit: breadcrumb al padre, badge "sub-entrada",
      borrar refs cruzadas individual.
    • new-entry: soporta ?parentId=, muestra "Sub-entrada de: X".

Flujo de prueba:

  1) Abre un diccionario en /sources/:id
     → La lista debe mostrar SOLO entradas de primer nivel
       (las sub-entradas ya no aparecen mezcladas).
     → Las que tienen hijos muestran badge "N sub-entradas".

  2) Click en una entrada con hijos (ej: "chino")
     → Sección "Sub-entradas (N)" al final con el conteo de
       acepciones de cada una.
     → Click en una sub-entrada → su detalle. Verás:
        - Badge "Sub-entrada"
        - Breadcrumb: ← fuente / chino
        - Botones "Sub-entrada" y "Editar"

  3) Click "Sub-entrada" → te lleva al form con
     "Sub-entrada de: chino" arriba.
     Crea una nueva sub-entrada y te lleva a su editor.

  4) En el editor de una entrada existente, ahora puedes
     borrar referencias cruzadas individuales (la X funciona).

  5) Prueba el buscador interno del diccionario:
     escribe "partir" → aparece "partir chinas" con badge
     "sub-entrada" al lado. Confirma que la búsqueda abarca
     todo el árbol.

Si algo falla, reinicia el server:
  cd ../server && npm run start:dev

Y avísame qué ves.

EOF