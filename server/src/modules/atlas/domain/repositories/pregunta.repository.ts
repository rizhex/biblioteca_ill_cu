import { FoneticaPregunta, GramaticaPregunta } from '../entities';
import { PageFilter, Paginated } from './pagination';

export interface PreguntaFilter extends PageFilter {
  temaId?: string;
  q?: string;
}

export interface PreguntaRepository {
  listFonetica(filter: PreguntaFilter): Promise<Paginated<FoneticaPregunta>>;
  listGramatica(filter: PreguntaFilter): Promise<Paginated<GramaticaPregunta>>;
  findFoneticaById(id: string): Promise<FoneticaPregunta | null>;
  findGramaticaById(id: string): Promise<GramaticaPregunta | null>;
}

export const PREGUNTA_REPOSITORY = Symbol('PreguntaRepository');
