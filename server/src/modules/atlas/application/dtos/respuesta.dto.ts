import { PartialType } from '@nestjs/swagger';
import {
  FoneticaRespuestaEntity,
  GramaticaRespuestaEntity,
  LexicoRespuestaEntity,
} from '../../infrastructure/entities';

export class CreateFoneticaRespuestaDto extends PartialType(FoneticaRespuestaEntity) {}
export class UpdateFoneticaRespuestaDto extends PartialType(FoneticaRespuestaEntity) {}
export class CreateGramaticaRespuestaDto extends PartialType(GramaticaRespuestaEntity) {}
export class UpdateGramaticaRespuestaDto extends PartialType(GramaticaRespuestaEntity) {}
export class CreateLexicoRespuestaDto extends PartialType(LexicoRespuestaEntity) {}
export class UpdateLexicoRespuestaDto extends PartialType(LexicoRespuestaEntity) {}
