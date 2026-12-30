import { api } from '@/lib/api';
import type {
  LocalidadMapaItem,
  FoneticaPregunta,
  GramaticaPregunta,
  FoneticaRespuesta,
  GramaticaRespuesta,
  Informante,
  InformanteFichaResponse,
  LexicoRespuesta,
  PaginaHtml,
  Paginated,
  TemasGrouped,
  TipoPregunta,
  TipoRespuesta,
  VisibilityResponse,
  MapaDinamicoResponse,
} from './types';

// ---------- read ----------

export function listInformantes(
  page = 1,
  limit = 50,
  q?: string,
  localidadId?: string,
): Promise<Paginated<Informante>> {
  const p = new URLSearchParams();
  p.set('page', String(page));
  p.set('limit', String(limit));
  if (q) p.set('q', q);
  if (localidadId) p.set('localidadId', localidadId);
  return api<Paginated<Informante>>(`/atlas/informantes?${p.toString()}`);
}

export function listMapaLocalidades(): Promise<LocalidadMapaItem[]> {
  return api<LocalidadMapaItem[]>('/atlas/mapa/localidades');
}

export function getInformanteFicha(
  id: string,
): Promise<InformanteFichaResponse | null> {
  return api<InformanteFichaResponse | null>(`/atlas/informantes/${id}`);
}

export function listTemas(tipo?: 'fonetica' | 'gramatica' | 'lexica'): Promise<TemasGrouped> {
  const p = tipo ? `?tipo=${tipo}` : '';
  return api<TemasGrouped>(`/atlas/temas${p}`);
}

export function listPreguntas<T extends FoneticaPregunta | GramaticaPregunta = FoneticaPregunta>(
  tipo: TipoPregunta,
  page = 1,
  limit = 50,
  temaId?: string,
  q?: string,
): Promise<Paginated<T>> {
  const p = new URLSearchParams();
  p.set('page', String(page));
  p.set('limit', String(limit));
  if (temaId) p.set('temaId', temaId);
  if (q) p.set('q', q);
  return api<Paginated<T>>(`/atlas/preguntas/${tipo}?${p.toString()}`);
}

export function listRespuestas<
  T extends FoneticaRespuesta | GramaticaRespuesta | LexicoRespuesta =
    | FoneticaRespuesta
    | GramaticaRespuesta
    | LexicoRespuesta,
>(
  tipo: TipoRespuesta,
  opts: { informanteId?: string; preguntaId?: string; page?: number; limit?: number } = {},
): Promise<Paginated<T>> {
  const p = new URLSearchParams();
  p.set('page', String(opts.page ?? 1));
  p.set('limit', String(opts.limit ?? 50));
  if (opts.informanteId) p.set('informanteId', opts.informanteId);
  if (opts.preguntaId) p.set('preguntaId', opts.preguntaId);
  return api<Paginated<T>>(`/atlas/respuestas/${tipo}?${p.toString()}`);
}

export function listPaginas(): Promise<PaginaHtml[]> {
  return api<PaginaHtml[]>('/atlas/paginas');
}

export function getPagina(codigo: string): Promise<PaginaHtml | null> {
  return api<PaginaHtml | null>(`/atlas/paginas/${encodeURIComponent(codigo)}`);
}

export function getAtlasVisibility(): Promise<VisibilityResponse> {
  return api<VisibilityResponse>('/atlas/visibility');
}

export function getMapaDinamico(
  preguntaId: string,
  grupo?: string,
  clase?: string,
): Promise<MapaDinamicoResponse> {
  const p = new URLSearchParams();
  if (grupo) p.set('grupo', grupo);
  if (clase) p.set('clase', clase);
  const qs = p.toString();
  return api<MapaDinamicoResponse>(`/atlas/mapa-dinamico/${preguntaId}${qs ? '?' + qs : ''}`);
}

// ---------- write ----------

export function setAtlasVisibility(isPublic: boolean): Promise<VisibilityResponse> {
  return api<VisibilityResponse>('/atlas/visibility', {
    method: 'PATCH',
    body: JSON.stringify({ isPublic }),
  });
}

export function createInformante(body: Partial<Informante>): Promise<Informante> {
  return api<Informante>('/atlas/informantes', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateInformante(
  id: string,
  body: Partial<Informante>,
): Promise<Informante> {
  return api<Informante>(`/atlas/informantes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function deleteInformante(id: string): Promise<void> {
  return api<void>(`/atlas/informantes/${id}`, { method: 'DELETE' });
}

export function updatePagina(
  codigo: string,
  body: { contenido?: string; titulo?: string },
): Promise<PaginaHtml> {
  return api<PaginaHtml>(`/atlas/paginas/${encodeURIComponent(codigo)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function createPagina(body: {
  codigo: string;
  contenido?: string;
  titulo?: string;
}): Promise<PaginaHtml> {
  return api<PaginaHtml>('/atlas/paginas', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function deletePagina(codigo: string): Promise<void> {
  return api<void>(`/atlas/paginas/${encodeURIComponent(codigo)}`, { method: 'DELETE' });
}
