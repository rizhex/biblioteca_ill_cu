import { api } from '@/lib/api';
import type {
  EntryDetail,
  Mark,
  PaginatedEntries,
  SearchResult,
  SourceDetail,
  SourceListItem,
  VolumeListItem,
  VolumeDetail,
} from './types';

export const lexiconApi = {
  listSources: (volumeId?: string) => {
    const suffix = volumeId ? `?volumeId=${encodeURIComponent(volumeId)}` : '';
    return api<SourceListItem[]>(`/lexicon/sources${suffix}`);
  },

  getSource: (id: string) => api<SourceDetail>(`/lexicon/sources/${id}`),

  listEntries: (sourceId: string, params: { page?: number; limit?: number; q?: string }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return api<PaginatedEntries>(`/lexicon/sources/${sourceId}/entries${suffix}`);
  },

  getEntry: (id: string) => api<EntryDetail>(`/lexicon/entries/${id}`),

  search: (q: string, limit = 20, siglo?: string) => {
    const p = new URLSearchParams({ q, limit: String(limit) });
    if (siglo) p.set('siglo', siglo);
    return api<SearchResult[]>(`/lexicon/search?${p.toString()}`);
  },

  autocomplete: (q: string, limit = 8) =>
    api<Array<{ id: string; entryId: string; displayForm: string }>>(
      `/lexicon/autocomplete?q=${encodeURIComponent(q)}&limit=${limit}`,
    ),

  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),

  listMarks: () => api<Mark[]>('/lexicon/marks'),
};

export const lexiconVolumesApi = {
  list: () => api<VolumeListItem[]>('/lexicon/volumes'),
  get: (idOrSlug: string) => api<VolumeDetail>(`/lexicon/volumes/${encodeURIComponent(idOrSlug)}`),
  sources: (idOrSlug: string) =>
    api<SourceListItem[]>(`/lexicon/volumes/${encodeURIComponent(idOrSlug)}/sources`),
  contents: (idOrSlug: string) =>
    api<VolumeContent[]>(`/lexicon/volumes/${encodeURIComponent(idOrSlug)}/contents`),
  contentByType: (idOrSlug: string, type: string) =>
    api<VolumeContent[]>(
      `/lexicon/volumes/${encodeURIComponent(idOrSlug)}/contents/${encodeURIComponent(type)}`,
    ),
  contentsAdmin: (idOrSlug: string) =>
    api<VolumeContent[]>(`/lexicon/admin/volumes/${encodeURIComponent(idOrSlug)}/contents`),
  updateContent: (
    idOrSlug: string,
    contentId: string,
    patch: { title?: string | null; content?: string | null; visible?: boolean },
  ) =>
    api<VolumeContent>(
      `/lexicon/admin/volumes/${encodeURIComponent(idOrSlug)}/contents/${contentId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    ),
};

import { apiBlob, triggerDownload } from '@/lib/api';

// ---- tipos adicionales ----
export interface VolumeContent {
  id: string;
  type: string;
  title: string | null;
  position: number;
  content: string | null;
  updatedAt: string;
  visible: boolean;
  createdAt?: string;
  volumeId?: string;
}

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

export interface CreateEntryDto {
  headword: string;
  regForm?: string;
  infoText?: string;
  parentId?: string;
}

export interface UpdateEntryDto {
  infoText?: string | null;
}

export interface CreateHeadwordDto {
  displayForm: string;
  regForm?: string;
  position?: number;
}

export interface UpdateHeadwordDto {
  displayForm?: string;
  regForm?: string | null;
  position?: number;
}

export interface CreateSenseDto {
  senseNumber: number;
  grammaticalCategory?: string;
  semanticCategory?: string;
  geographicUsage?: string;
  definitionText?: string;
  etymology?: string;
  crossReferences?: string[];
}

export interface UpdateSenseDto {
  senseNumber?: number;
  grammaticalCategory?: string | null;
  semanticCategory?: string | null;
  geographicUsage?: string | null;
  definitionText?: string | null;
  etymology?: string | null;
}

export interface UpdateSourceDto {
  title?: string | null;
  fullTitle?: string | null;
  publisher?: string | null;
  publishingPlace?: string | null;
  publishingDate?: string | null;
  remarks?: string | null;
  description?: string | null;
  volumeId?: string | null;
}

// ---- endpoints ----
export const lexiconMutations = {
  importXml: (file: File, volumeId?: string | null) => {
    const fd = new FormData();
    fd.append('file', file);
    if (volumeId) fd.append('volumeId', volumeId);
    return api<ImportResult>('/lexicon/import', { method: 'POST', body: fd });
  },

  updateSource: (id: string, dto: UpdateSourceDto) =>
    api(`/lexicon/sources/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteSource: (id: string) =>
    api(`/lexicon/sources/${id}`, { method: 'DELETE' }),

  assignEditor: (sourceId: string, userId: string) =>
    api(`/lexicon/sources/${sourceId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  unassignEditor: (sourceId: string) =>
    api(`/lexicon/sources/${sourceId}/assign`, { method: 'DELETE' }),

  async exportSource(sourceId: string): Promise<void> {
    const { blob, filename } = await apiBlob(`/lexicon/sources/${sourceId}/export`);
    triggerDownload(blob, filename ?? `export-${sourceId}.xml`);
  },

  createEntry: (sourceId: string, dto: CreateEntryDto) =>
    api<{ id: string }>(`/lexicon/sources/${sourceId}/entries`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateEntry: (entryId: string, dto: UpdateEntryDto) =>
    api(`/lexicon/entries/${entryId}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteEntry: (entryId: string) =>
    api(`/lexicon/entries/${entryId}`, { method: 'DELETE' }),

  createHeadword: (entryId: string, dto: CreateHeadwordDto) =>
    api(`/lexicon/entries/${entryId}/headwords`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateHeadword: (headwordId: string, dto: UpdateHeadwordDto) =>
    api(`/lexicon/headwords/${headwordId}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  deleteHeadword: (headwordId: string) =>
    api(`/lexicon/headwords/${headwordId}`, { method: 'DELETE' }),

  createSense: (entryId: string, dto: CreateSenseDto) =>
    api(`/lexicon/entries/${entryId}/senses`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateSense: (senseId: string, dto: UpdateSenseDto) =>
    api(`/lexicon/senses/${senseId}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteSense: (senseId: string) =>
    api(`/lexicon/senses/${senseId}`, { method: 'DELETE' }),

  createCrossReference: (senseId: string, targetText: string) =>
    api(`/lexicon/senses/${senseId}/cross-references`, {
      method: 'POST',
      body: JSON.stringify({ targetText }),
    }),

  deleteCrossReference: (refId: string) =>
    api(`/lexicon/cross-references/${refId}`, { method: 'DELETE' }),

  // ---- volúmenes ----
  createVolume: (dto: {
    title: string; slug: string;
    description?: string | null; methodology?: string | null; sortOrder?: number;
  }) =>
    api<VolumeListItem>('/lexicon/volumes', { method: 'POST', body: JSON.stringify(dto) }),

  updateVolume: (id: string, dto: {
    title?: string; slug?: string;
    description?: string | null; methodology?: string | null; sortOrder?: number;
  }) =>
    api(`/lexicon/volumes/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteVolume: (id: string) =>
    api(`/lexicon/volumes/${id}`, { method: 'DELETE' }),
};

// ---- catálogos ----
export interface CatalogEntry {
  id: string;
  code: string;
  label: string;
}

export interface CatalogsResponse {
  grammatical: CatalogEntry[];
  semantic: CatalogEntry[];
  geographic: CatalogEntry[];
}

export const lexiconCatalogsApi = {
  list: () => api<CatalogsResponse>('/lexicon/catalogs'),
  createSemantic: (code: string) =>
    api<CatalogEntry>('/lexicon/catalogs/semantic', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  createGeographic: (code: string) =>
    api<CatalogEntry>('/lexicon/catalogs/geographic', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
};

// ---- Source photos (admin) ----

export function listSourcePhotos(): Promise<{ files: string[] }> {
  return api<{ files: string[] }>('/lexicon/source-photos');
}

export function uploadSourcePhoto(
  sourceId: string,
  kind: 'cover' | 'author',
  file: File,
): Promise<{ filename: string }> {
  const fd = new FormData();
  fd.append('file', file);
  return api<{ filename: string }>(`/lexicon/sources/${sourceId}/photo/${kind}`, {
    method: 'POST',
    body: fd,
  });
}

export function assignSourcePhoto(
  sourceId: string,
  kind: 'cover' | 'author',
  filename: string,
): Promise<{ filename: string }> {
  return api<{ filename: string }>(`/lexicon/sources/${sourceId}/photo/${kind}`, {
    method: 'PATCH',
    body: JSON.stringify({ filename }),
  });
}

export function removeSourcePhoto(
  sourceId: string,
  kind: 'cover' | 'author',
): Promise<{ ok: true }> {
  return api<{ ok: true }>(`/lexicon/sources/${sourceId}/photo/${kind}`, {
    method: 'DELETE',
  });
}
