import {
  FoneticaRespuesta,
  GramaticaRespuesta,
  LexicoRespuesta,
} from '../entities';
import { PageFilter, Paginated } from './pagination';

export interface RespuestaFilter extends PageFilter {
  informanteId?: string;
  preguntaId?: string;
}

export interface RespuestaRepository {
  listFonetica(filter: RespuestaFilter): Promise<Paginated<FoneticaRespuesta>>;
  listGramatica(filter: RespuestaFilter): Promise<Paginated<GramaticaRespuesta>>;
  listLexico(filter: RespuestaFilter): Promise<Paginated<LexicoRespuesta>>;

  // CRUD (editor)
  createFonetica(data: Partial<FoneticaRespuesta>): Promise<FoneticaRespuesta>;
  createGramatica(data: Partial<GramaticaRespuesta>): Promise<GramaticaRespuesta>;
  createLexico(data: Partial<LexicoRespuesta>): Promise<LexicoRespuesta>;

  updateFonetica(id: string, data: Partial<FoneticaRespuesta>): Promise<FoneticaRespuesta>;
  updateGramatica(id: string, data: Partial<GramaticaRespuesta>): Promise<GramaticaRespuesta>;
  updateLexico(id: string, data: Partial<LexicoRespuesta>): Promise<LexicoRespuesta>;

  deleteFonetica(id: string): Promise<void>;
  deleteGramatica(id: string): Promise<void>;
  deleteLexico(id: string): Promise<void>;
}

export const RESPUESTA_REPOSITORY = Symbol('RespuestaRepository');
