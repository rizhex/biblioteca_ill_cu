import { Informante } from '../entities';
import { PageFilter, Paginated } from './pagination';

export interface InformanteFilter extends PageFilter {
  q?: string;
  localidadId?: string;
}

export interface InformanteRepository {
  list(filter: InformanteFilter): Promise<Paginated<Informante>>;
  findById(id: string): Promise<Informante | null>;
  countRespuestas(informanteId: string): Promise<{
    fonetica: number;
    gramatica: number;
    lexico: number;
  }>;
  create(data: Partial<Informante>): Promise<Informante>;
  update(id: string, data: Partial<Informante>): Promise<Informante>;
  delete(id: string): Promise<void>;
}

export const INFORMANTE_REPOSITORY = Symbol('InformanteRepository');
