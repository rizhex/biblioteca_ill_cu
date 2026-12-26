import { FoneticaTema, GramaticaTema, LexicoTema } from '../entities';

export interface TemaRepository {
  // Catálogos (lectura)
  listFonetica(): Promise<FoneticaTema[]>;
  listGramatica(): Promise<GramaticaTema[]>;
  listLexica(): Promise<LexicoTema[]>;

  // Búsqueda por id
  findFoneticaById(id: string): Promise<FoneticaTema | null>;
  findGramaticaById(id: string): Promise<GramaticaTema | null>;

  // Localidades con informantes (para el mapa)
  listLocalidadesMapa(): Promise<Array<{ idLocalidad: string; nombre: string | null; tipo: string | null; orden: number | null; informantes: number }>>;

  // Temas asignados a un informante (M:N)
  listByInformante(informanteId: string, tipo: 'fonetica' | 'gramatica' | 'lexica'): Promise<
    Array<{ idTema: string; nombre: string | null; orden: number | null }>
  >;
}

export const TEMA_REPOSITORY = Symbol('TemaRepository');
