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
