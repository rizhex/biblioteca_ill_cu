import { Inject, Injectable } from '@nestjs/common';
import {
  INFORMANTE_REPOSITORY,
  PAGINA_HTML_REPOSITORY,
  PREGUNTA_REPOSITORY,
  RESPUESTA_REPOSITORY,
  SETTINGS_REPOSITORY,
  TEMA_REPOSITORY,
} from '../../domain/repositories';
import type {
  InformanteFilter,
  InformanteRepository,
  PaginaHtmlRepository,
  PreguntaFilter,
  PreguntaRepository,
  RespuestaFilter,
  RespuestaRepository,
  SettingsRepository,
  TemaRepository,
} from '../../domain/repositories';
import type { TipoPregunta, TipoRespuesta } from '../dtos';

@Injectable()
export class AtlasReadService {
  constructor(
    @Inject(INFORMANTE_REPOSITORY) private readonly informantes: InformanteRepository,
    @Inject(TEMA_REPOSITORY) private readonly temas: TemaRepository,
    @Inject(PREGUNTA_REPOSITORY) private readonly preguntas: PreguntaRepository,
    @Inject(RESPUESTA_REPOSITORY) private readonly respuestas: RespuestaRepository,
    @Inject(PAGINA_HTML_REPOSITORY) private readonly paginas: PaginaHtmlRepository,
    @Inject(SETTINGS_REPOSITORY) private readonly settings: SettingsRepository,
  ) {}

  listInformantes(filter: InformanteFilter) {
    return this.informantes.list(filter);
  }

  getInformante(id: string) {
    return this.informantes.findById(id);
  }

  async getInformanteFicha(id: string) {
    const informante = await this.informantes.findById(id);
    if (!informante) return null;
    const [counts, fonetica, gramatica, lexica] = await Promise.all([
      this.informantes.countRespuestas(id),
      this.temas.listByInformante(id, 'fonetica'),
      this.temas.listByInformante(id, 'gramatica'),
      this.temas.listByInformante(id, 'lexica'),
    ]);
    return { informante, counts, temas: { fonetica, gramatica, lexica } };
  }

  async listTemas(tipo?: string) {
    if (tipo === 'fonetica') return { fonetica: await this.temas.listFonetica() };
    if (tipo === 'gramatica') return { gramatica: await this.temas.listGramatica() };
    if (tipo === 'lexica') return { lexica: await this.temas.listLexica() };
    const [fonetica, gramatica, lexica] = await Promise.all([
      this.temas.listFonetica(),
      this.temas.listGramatica(),
      this.temas.listLexica(),
    ]);
    return { fonetica, gramatica, lexica };
  }

  listPreguntas(tipo: TipoPregunta, filter: PreguntaFilter) {
    if (tipo === 'fonetica') return this.preguntas.listFonetica(filter);
    return this.preguntas.listGramatica(filter);
  }

  listRespuestas(tipo: TipoRespuesta, filter: RespuestaFilter) {
    if (tipo === 'fonetica') return this.respuestas.listFonetica(filter);
    if (tipo === 'gramatica') return this.respuestas.listGramatica(filter);
    return this.respuestas.listLexico(filter);
  }

  listMapaLocalidades() {
    return this.temas.listLocalidadesMapa();
  }

  listPaginas() {
    return this.paginas.list();
  }

  getPagina(codigo: string) {
    return this.paginas.findByCodigo(codigo);
  }

  getVisibility() {
    return this.settings.get();
  }
}
