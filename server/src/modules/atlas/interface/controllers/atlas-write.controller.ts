import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AtlasWriteService } from '../../application/services';
import {
  CreateFoneticaRespuestaDto,
  CreateGramaticaRespuestaDto,
  CreateInformanteDto,
  CreateLexicoRespuestaDto,
  CreatePaginaHtmlDto,
  TIPOS_RESPUESTA,
  UpdateFoneticaRespuestaDto,
  UpdateGramaticaRespuestaDto,
  UpdateInformanteDto,
  UpdateLexicoRespuestaDto,
  UpdatePaginaHtmlDto,
  UpdateVisibilityDto,
} from '../../application/dtos';
import type { TipoRespuesta } from '../../application/dtos';

// ⚠️ AJUSTAR: import del decorador @Roles según el módulo de auth del proyecto
import { Roles } from '../../../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../../../auth/infrastructure/persistence/typeorm/entities/user.model';
import { Project } from '../../../auth/infrastructure/decorators/project.decorator';

@ApiTags('atlas')
@Project('atlas')
@Controller('atlas')
export class AtlasWriteController {
  constructor(private readonly write: AtlasWriteService) {}

  // ---------- Informantes ----------
  @Post('informantes')
  @Roles(UserRole.Admin, UserRole.Editor)
  createInformante(@Body() dto: CreateInformanteDto) {
    return this.write.createInformante(dto);
  }

  @Patch('informantes/:id')
  @Roles(UserRole.Admin, UserRole.Editor)
  updateInformante(@Param('id') id: string, @Body() dto: UpdateInformanteDto) {
    return this.write.updateInformante(id, dto);
  }

  @Delete('informantes/:id')
  @Roles(UserRole.Admin, UserRole.Editor)
  deleteInformante(@Param('id') id: string) {
    return this.write.deleteInformante(id);
  }

  // ---------- Respuestas (3 tipos) ----------
  @Post('respuestas/:tipo')
  @Roles(UserRole.Admin, UserRole.Editor)
  createRespuesta(@Param('tipo') tipo: string, @Body() dto: unknown) {
    if (!(TIPOS_RESPUESTA as readonly string[]).includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_RESPUESTA.join(', ')}`);
    }
    return this.write.createRespuesta(tipo as TipoRespuesta, dto);
  }

  @Patch('respuestas/:tipo/:id')
  @Roles(UserRole.Admin, UserRole.Editor)
  updateRespuesta(
    @Param('tipo') tipo: string,
    @Param('id') id: string,
    @Body() dto: unknown,
  ) {
    if (!(TIPOS_RESPUESTA as readonly string[]).includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_RESPUESTA.join(', ')}`);
    }
    return this.write.updateRespuesta(tipo as TipoRespuesta, id, dto);
  }

  @Delete('respuestas/:tipo/:id')
  @Roles(UserRole.Admin, UserRole.Editor)
  deleteRespuesta(@Param('tipo') tipo: string, @Param('id') id: string) {
    if (!(TIPOS_RESPUESTA as readonly string[]).includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_RESPUESTA.join(', ')}`);
    }
    return this.write.deleteRespuesta(tipo as TipoRespuesta, id);
  }

  // ---------- Páginas HTML ----------
  @Post('paginas')
  @Roles(UserRole.Admin, UserRole.Editor)
  createPagina(@Body() dto: CreatePaginaHtmlDto) {
    return this.write.createPagina(dto);
  }

  @Patch('paginas/:codigo')
  @Roles(UserRole.Admin, UserRole.Editor)
  updatePagina(@Param('codigo') codigo: string, @Body() dto: UpdatePaginaHtmlDto) {
    return this.write.updatePagina(codigo, dto);
  }

  @Delete('paginas/:codigo')
  @Roles(UserRole.Admin, UserRole.Editor)
  deletePagina(@Param('codigo') codigo: string) {
    return this.write.deletePagina(codigo);
  }

  // ---------- Visibility (solo Admin) ----------
  @Patch('visibility')
  @Roles(UserRole.Admin)
  setVisibility(@Body() dto: UpdateVisibilityDto) {
    return this.write.setVisibility(dto.isPublic);
  }
}
