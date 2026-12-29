import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  FoneticaTemaEntity,
  GramaticaTemaEntity,
  FoneticaPreguntaEntity,
  GramaticaPreguntaEntity,
  InformanteEntity,
  FoneticaRespuestaEntity,
  GramaticaRespuestaEntity,
  LexicoRespuestaEntity,
  InformanteFoneticatemaEntity,
  InformanteGramaticatemaEntity,
  InformanteLexicotemaEntity,
  PaginaHtmlEntity,
  AtlasSettingsEntity,
} from './infrastructure/entities';
import {
  InformanteTypeOrmRepository,
  TemaTypeOrmRepository,
  PreguntaTypeOrmRepository,
  RespuestaTypeOrmRepository,
  PaginaHtmlTypeOrmRepository,
  SettingsTypeOrmRepository,
} from './infrastructure/repositories';
import {
  INFORMANTE_REPOSITORY,
  TEMA_REPOSITORY,
  PREGUNTA_REPOSITORY,
  RESPUESTA_REPOSITORY,
  PAGINA_HTML_REPOSITORY,
  SETTINGS_REPOSITORY,
} from './domain/repositories';
import { AtlasReadService, AtlasWriteService, AtlasMapaDinamicoService } from './application/services';
import { AtlasController, AtlasWriteController } from './interface/controllers';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FoneticaTemaEntity,
      GramaticaTemaEntity,
      FoneticaPreguntaEntity,
      GramaticaPreguntaEntity,
      InformanteEntity,
      FoneticaRespuestaEntity,
      GramaticaRespuestaEntity,
      LexicoRespuestaEntity,
      InformanteFoneticatemaEntity,
      InformanteGramaticatemaEntity,
      InformanteLexicotemaEntity,
      PaginaHtmlEntity,
      AtlasSettingsEntity,
    ]),
  ],
  controllers: [AtlasController, AtlasWriteController],
  providers: [
    { provide: INFORMANTE_REPOSITORY, useClass: InformanteTypeOrmRepository },
    { provide: TEMA_REPOSITORY, useClass: TemaTypeOrmRepository },
    { provide: PREGUNTA_REPOSITORY, useClass: PreguntaTypeOrmRepository },
    { provide: RESPUESTA_REPOSITORY, useClass: RespuestaTypeOrmRepository },
    { provide: PAGINA_HTML_REPOSITORY, useClass: PaginaHtmlTypeOrmRepository },
    { provide: SETTINGS_REPOSITORY, useClass: SettingsTypeOrmRepository },
    AtlasReadService,
    AtlasWriteService, AtlasMapaDinamicoService],
  exports: [
    INFORMANTE_REPOSITORY,
    TEMA_REPOSITORY,
    PREGUNTA_REPOSITORY,
    RESPUESTA_REPOSITORY,
    PAGINA_HTML_REPOSITORY,
    SETTINGS_REPOSITORY,
    AtlasReadService,
  ],
})
export class AtlasModule {}
