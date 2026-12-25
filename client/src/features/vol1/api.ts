import { api } from '@/lib/api';

export interface Vol1LemaListItem {
  id: string;
  texto: string;
  orden: number;
  definiciones: number;
  definitionPreview?: string | null;
}
export interface Vol1LemaList {
  total: number;
  page: number;
  limit: number;
  items: Vol1LemaListItem[];
  definicionesTotal?: number;
}
export interface Vol1DefinicionItem {
  id: string;
  sense_number: number;
  definition_html: string;
}
export interface Vol1LemaDetail {
  lema: {
    id: string;
    texto: string;
    orden: number;
    source_id: string;
    source_title: string;
  };
  definiciones: Vol1DefinicionItem[];
}
export interface Vol1Marca {
  id_marca: number;
  css_class: string;
  nombre: string;
  opciones_data: string | null;
  styles: string | null;
  inner_tag: string | null;
}
export interface Vol1TextoEstaticoItem {
  id: number;
  titulo: string | null;
  tipo: string | null;
  posicion: number | null;
  len: number;
}

export function listVol1Lemas(
  sourceId: string, q?: string, page = 1, limit = 50,
): Promise<Vol1LemaList> {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  p.set('page', String(page));
  p.set('limit', String(limit));
  return api(`/vol1/sources/${sourceId}/lemas?${p.toString()}`);
}

export function getVol1Lema(id: string): Promise<Vol1LemaDetail> {
  return api(`/vol1/lemas/${id}`);
}

export function createVol1Lema(
  sourceId: string, texto: string, orden?: number,
): Promise<{ id: string; texto: string; orden: number; source_id: string }> {
  return api(`/vol1/sources/${sourceId}/lemas`, {
    method: 'POST',
    body: JSON.stringify({ texto, orden }),
  });
}

export function updateVol1Lema(
  id: string, patch: { texto?: string; orden?: number },
): Promise<{ id: string; texto: string; orden: number; source_id: string }> {
  return api(`/vol1/lemas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteVol1Lema(id: string): Promise<{ deleted: true }> {
  return api(`/vol1/lemas/${id}`, { method: 'DELETE' });
}

export function createVol1Definicion(
  lemaId: string, sense_number: number, definition_html: string,
): Promise<Vol1DefinicionItem> {
  return api(`/vol1/lemas/${lemaId}/definiciones`, {
    method: 'POST',
    body: JSON.stringify({ sense_number, definition_html }),
  });
}

export function updateVol1Definicion(
  id: string, patch: { sense_number?: number; definition_html?: string },
): Promise<Vol1DefinicionItem> {
  return api(`/vol1/definiciones/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteVol1Definicion(id: string): Promise<{ deleted: true }> {
  return api(`/vol1/definiciones/${id}`, { method: 'DELETE' });
}

export function listVol1Marcas(): Promise<Vol1Marca[]> {
  return api('/vol1/marcas');
}

export function listVol1TextoEstatico(): Promise<Vol1TextoEstaticoItem[]> {
  return api('/vol1/texto-estatico');
}
