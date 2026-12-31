import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AtlasReadService } from '../../application/services';
import { AtlasMapaDinamicoService } from '../../application/services/atlas-mapa-dinamico.service';
import {
  InformanteQueryDto,
  PreguntaQueryDto,
  RespuestaQueryDto,
  TIPOS_PREGUNTA,
  TIPOS_RESPUESTA,
} from '../../application/dtos';
import type { TipoPregunta, TipoRespuesta } from '../../application/dtos';
import { BadRequestException } from '@nestjs/common';
import { Public } from '../../../auth/infrastructure/decorators/public.decorator';
import { Roles } from '../../../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../../../auth/infrastructure/persistence/typeorm/entities/user.model';
import { Project } from '../../../auth/infrastructure/decorators/project.decorator';

@ApiTags('atlas')
@Project('atlas')
@Controller('atlas')
export class AtlasController {
  constructor(
    private readonly read: AtlasReadService,
    private readonly mapaDinamico: AtlasMapaDinamicoService,
  ) {}

  @Get('informantes')
  @Roles(UserRole.Admin)
  listInformantes(@Query() query: InformanteQueryDto) {
    return this.read.listInformantes(query);
  }

  @Get('informantes/:id')
  @Roles(UserRole.Admin)
  getInformante(@Param('id') id: string) {
    return this.read.getInformanteFicha(id);
  }

  @Get('temas')
  listTemas(@Query('tipo') tipo?: string) {
    return this.read.listTemas(tipo);
  }

  @Get('preguntas/:tipo')
  listPreguntas(@Param('tipo') tipo: string, @Query() query: PreguntaQueryDto) {
    if (!(TIPOS_PREGUNTA as readonly string[]).includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_PREGUNTA.join(', ')}`);
    }
    return this.read.listPreguntas(tipo as TipoPregunta, query);
  }

  @Get('respuestas/:tipo')
  @Roles(UserRole.Admin)
  listRespuestas(@Param('tipo') tipo: string, @Query() query: RespuestaQueryDto) {
    if (!(TIPOS_RESPUESTA as readonly string[]).includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_RESPUESTA.join(', ')}`);
    }
    return this.read.listRespuestas(tipo as TipoRespuesta, query);
  }

  @Get('mapa/localidades')
  getMapaLocalidades() {
    return this.read.listMapaLocalidades();
  }

  @Get('paginas')
  listPaginas() {
    return this.read.listPaginas();
  }

  @Get('paginas/:codigo')
  getPagina(@Param('codigo') codigo: string) {
    return this.read.getPagina(codigo);
  }

  @Get('mapa-dinamico/:preguntaId')
  getMapaDinamico(
    @Param('preguntaId') preguntaId: string,
    @Query('grupo') grupo?: string,
    @Query('clase') clase?: string,
  ) {
    return this.mapaDinamico.getMapa(preguntaId, grupo ?? '', clase ?? 'Rural');
  }

  @Public()
  @Get('visibility')
  getVisibility() {
    return this.read.getVisibility();
  }
}
