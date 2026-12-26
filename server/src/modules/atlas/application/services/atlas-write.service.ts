import { Inject, Injectable } from '@nestjs/common';
import {
  INFORMANTE_REPOSITORY,
  PAGINA_HTML_REPOSITORY,
  RESPUESTA_REPOSITORY,
  SETTINGS_REPOSITORY,
} from '../../domain/repositories';
import type {
  InformanteRepository,
  PaginaHtmlRepository,
  RespuestaRepository,
  SettingsRepository,
} from '../../domain/repositories';
import type { Informante } from '../../domain/entities';
import type {
  CreateFoneticaRespuestaDto,
  CreateGramaticaRespuestaDto,
  CreateInformanteDto,
  CreateLexicoRespuestaDto,
  CreatePaginaHtmlDto,
  TipoRespuesta,
  UpdateFoneticaRespuestaDto,
  UpdateGramaticaRespuestaDto,
  UpdateInformanteDto,
  UpdateLexicoRespuestaDto,
  UpdatePaginaHtmlDto,
} from '../dtos';

@Injectable()
export class AtlasWriteService {
  constructor(
    @Inject(INFORMANTE_REPOSITORY) private readonly informantes: InformanteRepository,
    @Inject(RESPUESTA_REPOSITORY) private readonly respuestas: RespuestaRepository,
    @Inject(PAGINA_HTML_REPOSITORY) private readonly paginas: PaginaHtmlRepository,
    @Inject(SETTINGS_REPOSITORY) private readonly settings: SettingsRepository,
  ) {}

  createInformante(dto: CreateInformanteDto) {
    return this.informantes.create(dto as Partial<Informante>);
  }
  updateInformante(id: string, dto: UpdateInformanteDto) {
    return this.informantes.update(id, dto as Partial<Informante>);
  }
  deleteInformante(id: string) {
    return this.informantes.delete(id);
  }

  createRespuesta(tipo: TipoRespuesta, dto: unknown) {
    if (tipo === 'fonetica') return this.respuestas.createFonetica(dto as CreateFoneticaRespuestaDto);
    if (tipo === 'gramatica') return this.respuestas.createGramatica(dto as CreateGramaticaRespuestaDto);
    return this.respuestas.createLexico(dto as CreateLexicoRespuestaDto);
  }
  updateRespuesta(tipo: TipoRespuesta, id: string, dto: unknown) {
    if (tipo === 'fonetica') return this.respuestas.updateFonetica(id, dto as UpdateFoneticaRespuestaDto);
    if (tipo === 'gramatica') return this.respuestas.updateGramatica(id, dto as UpdateGramaticaRespuestaDto);
    return this.respuestas.updateLexico(id, dto as UpdateLexicoRespuestaDto);
  }
  deleteRespuesta(tipo: TipoRespuesta, id: string) {
    if (tipo === 'fonetica') return this.respuestas.deleteFonetica(id);
    if (tipo === 'gramatica') return this.respuestas.deleteGramatica(id);
    return this.respuestas.deleteLexico(id);
  }

  createPagina(dto: CreatePaginaHtmlDto) {
    return this.paginas.create(dto);
  }
  updatePagina(codigo: string, dto: UpdatePaginaHtmlDto) {
    return this.paginas.update(codigo, dto);
  }
  deletePagina(codigo: string) {
    return this.paginas.delete(codigo);
  }

  setVisibility(isPublic: boolean) {
    return this.settings.setPublic(isPublic);
  }
}
