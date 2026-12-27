import { api } from '@/lib/api';

export interface LemaSearchItem {
  id_lema: string;
  lema: string | null;
  exclamacion: boolean | null;
  definiciones: number;
}
export interface LemaSearchResponse {
  total: number;
  page: number;
  limit: number;
  items: LemaSearchItem[];
}
export interface LemaDetail { id_lema: string; lema: string | null; exclamacion: boolean | null; }
export interface MarcaDetail { id: string; marca: string | null; descripcion: string | null; }
export interface CompuestoRef { id: string; compuesto: string | null; }
export interface UnidadRef { id: string; unidad: string | null; }
export interface TemaRef { id: string; nombre: string | null; }
export interface PreguntaDetail {
  id: string; pregunta: string | null; subcampo: string | null;
  cientifico: string | null; tema: TemaRef | null;
}
export interface RefLema { id: string; lema: string | null; }
export interface GeoRef { id: string; texto: string | null; }
export interface VarRef { id: string; texto: string | null; }
export interface LocalidadRef {
  id: string; nombre: string | null; municipio: string | null; zona: string | null;
  tipo: string | null; provinciaId: string | null;
  posX: number | null; posY: number | null;
  latitud: string | null; longitud: string | null;
}
export interface DefinicionFicha {
  id: string; definicion: string | null; observacion: string | null;
  orden: number | null; respuesta: string | null; noMostrar: number | null;
  marca: MarcaDetail | null; compuesto: CompuestoRef | null;
  unidad: UnidadRef | null; pregunta: PreguntaDetail | null;
  referenciaLema: RefLema | null;
  geosinonimos: GeoRef[]; variantes: VarRef[]; localidades: LocalidadRef[];
}
export interface LemaFicha {
  lema: LemaDetail;
  definiciones: DefinicionFicha[];
  compuestos: Array<{ id_compuesto: string; compuesto: string | null }>;
  variantes: Array<{ id_variante: string; variantes_texto: string | null }>;
  geosinonimos: Array<{ id_geosinonimo: string; geosinonimo_texto: string | null }>;
  unidades: Array<{ id_unidad: string; unidad: string | null }>;
}

export function searchLemas(q: string, page = 1, limit = 20): Promise<LemaSearchResponse> {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  p.set('page', String(page));
  p.set('limit', String(limit));
  return api<LemaSearchResponse>(`/digecu/lemas?${p.toString()}`);
}
export function getLemaFicha(id: string): Promise<LemaFicha> {
  return api<LemaFicha>(`/digecu/lemas/${id}`);
}
export function getDigecuVisibility(): Promise<{ isPublic: boolean }> {
  return api<{ isPublic: boolean }>('/digecu/visibility');
}
export function setDigecuVisibility(isPublic: boolean): Promise<{ isPublic: boolean }> {
  return api<{ isPublic: boolean }>('/digecu/visibility', {
    method: 'PATCH',
    body: JSON.stringify({ isPublic }),
  });
}

// ============ writes ============

export interface DigecuCreado { id_lema?: string; id_definicion?: string; [k: string]: any; }

export function createDigecuLema(body: { lema: string; exclamacion?: boolean }) {
  return api<any>('/digecu/lemas', { method: 'POST', body: JSON.stringify(body) });
}
export function updateDigecuLema(id: string | number, body: { lema?: string; exclamacion?: boolean }) {
  return api<any>(`/digecu/lemas/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}
export function deleteDigecuLema(id: string | number) {
  return api<{ deleted: true }>(`/digecu/lemas/${id}`, { method: 'DELETE' });
}

export function createDigecuDefinicion(lemaId: string | number, body: Record<string, any>) {
  return api<any>(`/digecu/lemas/${lemaId}/definiciones`, { method: 'POST', body: JSON.stringify(body) });
}
export function updateDigecuDefinicion(id: string | number, body: Record<string, any>) {
  return api<any>(`/digecu/definiciones/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}
export function deleteDigecuDefinicion(id: string | number) {
  return api<{ deleted: true }>(`/digecu/definiciones/${id}`, { method: 'DELETE' });
}

export type HijoKind = 'compuesto' | 'variante' | 'geosinonimo' | 'unidad';

export function createDigecuHijo(kind: HijoKind, lemaId: string | number, body: Record<string, any>) {
  const plural = kind === 'compuesto' ? 'compuestos'
    : kind === 'variante' ? 'variantes'
    : kind === 'geosinonimo' ? 'geosinonimos'
    : 'unidades';
  return api<any>(`/digecu/lemas/${lemaId}/${plural}`, { method: 'POST', body: JSON.stringify(body) });
}
export function updateDigecuHijo(kind: HijoKind, id: string | number, body: Record<string, any>) {
  const plural = kind === 'compuesto' ? 'compuestos'
    : kind === 'variante' ? 'variantes'
    : kind === 'geosinonimo' ? 'geosinonimos'
    : 'unidades';
  return api<any>(`/digecu/${plural}/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}
export function deleteDigecuHijo(kind: HijoKind, id: string | number) {
  const plural = kind === 'compuesto' ? 'compuestos'
    : kind === 'variante' ? 'variantes'
    : kind === 'geosinonimo' ? 'geosinonimos'
    : 'unidades';
  return api<{ deleted: true }>(`/digecu/${plural}/${id}`, { method: 'DELETE' });
}

export type MnKind = 'geosinonimo' | 'variante' | 'localidad';

export function addDigecuMn(defId: string | number, kind: MnKind, targetId: string | number) {
  const plural = kind === 'geosinonimo' ? 'geosinonimos'
    : kind === 'variante' ? 'variantes' : 'localidades';
  const bodyKey = kind === 'geosinonimo' ? 'geosinonimo_id'
    : kind === 'variante' ? 'variante_id' : 'localidad_id';
  return api<any>(`/digecu/definiciones/${defId}/${plural}`,
    { method: 'POST', body: JSON.stringify({ [bodyKey]: targetId }) });
}
export function removeDigecuMn(defId: string | number, kind: MnKind, targetId: string | number) {
  const plural = kind === 'geosinonimo' ? 'geosinonimos'
    : kind === 'variante' ? 'variantes' : 'localidades';
  return api<{ removed: true }>(`/digecu/definiciones/${defId}/${plural}/${targetId}`,
    { method: 'DELETE' });
}

export interface PreguntaSearchItem { id_pregunta: string; pregunta: string | null; lexicotema_id_tema: string | null; }
export interface PreguntaSearchResponse { total: number; page: number; limit: number; items: PreguntaSearchItem[]; }
export function listDigecuPreguntas(q?: string, page = 1, limit = 50) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  p.set('page', String(page)); p.set('limit', String(limit));
  return api<PreguntaSearchResponse>(`/digecu/preguntas?${p.toString()}`);
}

export function listDigecuProvincias() { return api<any[]>('/digecu/provincias'); }
export function listDigecuLocalidades(provinciaId?: string) {
  const p = new URLSearchParams();
  if (provinciaId) p.set('provinciaId', provinciaId);
  return api<any[]>(`/digecu/localidades${p.toString() ? `?${p}` : ''}`);
}
export function listDigecuTemas() { return api<any[]>('/digecu/temas'); }
export function listDigecuMarcas() { return api<any[]>('/digecu/marcas'); }

export function createDigecuMarca(body: { marca: string; descripcion?: string; orden?: number }) {
  return api<any>('/digecu/marcas', { method: 'POST', body: JSON.stringify(body) });
}
export function updateDigecuMarca(id: number, body: any) {
  return api<any>(`/digecu/marcas/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}
export function deleteDigecuMarca(id: number) {
  return api<{ deleted: true }>(`/digecu/marcas/${id}`, { method: 'DELETE' });
}

export function createDigecuTema(body: { nombre: string; orden?: number }) {
  return api<any>('/digecu/temas', { method: 'POST', body: JSON.stringify(body) });
}
export function updateDigecuTema(id: number, body: any) {
  return api<any>(`/digecu/temas/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}
export function deleteDigecuTema(id: number) {
  return api<{ deleted: true }>(`/digecu/temas/${id}`, { method: 'DELETE' });
}


export interface AtlasRespuestaPorPregunta {
  idPregunta: string;
  pregunta: string | null;
  total: number;
}

export interface AtlasRespuestasForLema {
  total: number;
  preguntas: AtlasRespuestaPorPregunta[];
}

export function getAtlasRespuestasForLema(lemaId: string | number): Promise<AtlasRespuestasForLema> {
  return api<AtlasRespuestasForLema>(`/digecu/lemas/${lemaId}/atlas-respuestas`);
}

export interface DigecuPagina {
  codigo: string;
  titulo: string | null;
  contenido: string | null;
}

export function listDigecuPaginas(): Promise<DigecuPagina[]> {
  return api<DigecuPagina[]>('/digecu/paginas');
}

export function updateDigecuPagina(
  codigo: string,
  body: { contenido?: string; titulo?: string },
): Promise<DigecuPagina> {
  return api<DigecuPagina>(`/digecu/paginas/${encodeURIComponent(codigo)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
