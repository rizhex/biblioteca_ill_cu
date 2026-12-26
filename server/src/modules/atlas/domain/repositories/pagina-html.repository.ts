import { PaginaHtml } from '../entities';

export interface PaginaHtmlRepository {
  list(): Promise<PaginaHtml[]>;
  findByCodigo(codigo: string): Promise<PaginaHtml | null>;
  create(data: Partial<PaginaHtml>): Promise<PaginaHtml>;
  update(codigo: string, data: Partial<PaginaHtml>): Promise<PaginaHtml>;
  delete(codigo: string): Promise<void>;
}

export const PAGINA_HTML_REPOSITORY = Symbol('PaginaHtmlRepository');
