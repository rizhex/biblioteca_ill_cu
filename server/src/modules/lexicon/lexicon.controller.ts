import {  Controller, Get, Param, ParseUUIDPipe, Post, Query, Res, Body, ParseIntPipe, DefaultValuePipe, NotFoundException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { SourcePhotoService } from './application/services/source-photo.service';
import { LexiconPdfService } from './application/services/lexicon-pdf.service';
import { CatalogService } from './application/services/catalog.service';
import {
  CatalogsResponseDto, CreateSemanticCategoryDto, CreateGeographicUsageDto,
} from './application/dto/catalog.dto';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import {
  EntryDetailDto, PaginatedEntriesDto, SearchResultDto,
  SourceDetailDto, SourceListItemDto,
} from './application/dto/lexicon-response.dto';
import { Public } from '../auth/infrastructure/decorators/public.decorator';
import { CurrentUser } from '../auth/infrastructure/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@ApiTags('lexicon (public)')
@Project('tesoro-digecu')
@Controller('lexicon')
export class LexiconController {
  constructor(private readonly queryService: LexiconQueryService,
    private readonly pdfService: LexiconPdfService,
    private readonly catalogs: CatalogService,
    private readonly sourcePhotos: SourcePhotoService,) {}

  @Public() @Get('sources')
  @ApiOperation({ summary: 'Lista de diccionarios (opcionalmente filtrada por volumen)' })
  listSources(
    @Query('volumeId') volumeId: string | undefined,
    @CurrentUser() user?: JwtPayload,
  ): Promise<SourceListItemDto[]> {
    return this.queryService.listSources(volumeId || undefined, !!user);
  }

  @Public() @Get('sources/:id')
  @ApiOperation({ summary: 'Detalle de un diccionario' })
  getSource(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: JwtPayload,
  ): Promise<SourceDetailDto> {
    return this.queryService.getSource(id, !!user);
  }

  @Public() @Get('sources/:id/entries')
  @ApiOperation({ summary: 'Entradas paginadas de un diccionario' })
  listEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: PaginationQueryDto,
    @CurrentUser() user?: JwtPayload,
  ): Promise<PaginatedEntriesDto> {
    return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q, !!user);
  }

  @Public() @Get('sources/:id/export.pdf')
  @ApiOperation({ summary: 'Descarga el diccionario completo en PDF' })
  async exportPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
    @CurrentUser() user?: JwtPayload,
  ): Promise<void> {
    // El PDF respeta el estado de publicación: si el source es borrador
    // y el llamador es guest, generate lanzará 404 (lo cubre el PDF service
    // porque internamente usa la misma query del queryService... pendiente
    // verificar). Por ahora, si no hay user y el source no está publicado,
    // denegamos:
    if (!user) {
      const src = await this.queryService.getSource(id, false);
      if (!src.isPublished) {
        res.status(404).send();
        return;
      }
    }
    const { buffer, filename } = await this.pdfService.generate(id);
    const encoded = encodeURIComponent(filename);
    res
      .status(200)
      .setHeader('Content-Type', 'application/pdf')
      .setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"; filename*=UTF-8''${encoded}`,
      )
      .setHeader('Content-Length', String(buffer.length))
      .send(buffer);
  }

  @Public() @Get('catalogs')
  @ApiOperation({ summary: 'Listado de catálogos (gramatical, semántica, geográfica)' })
  getCatalogs(): Promise<CatalogsResponseDto> {
    return this.catalogs.listAll();
  }

  @Public() @Get('marks')
  @ApiOperation({ summary: 'Catálogo de marcas del Tesoro (estilos y agrupación)' })
  getMarks() {
    return this.queryService.listMarks();
  }

  @Roles(UserRole.Admin)
  @Post('catalogs/semantic')
  @ApiOperation({ summary: 'Crear nueva categoría semántica (admin)' })
  createSemantic(@Body() dto: CreateSemanticCategoryDto) {
    return this.catalogs.createSemanticCategory(dto.code);
  }

  @Roles(UserRole.Admin)
  @Post('catalogs/geographic')
  @ApiOperation({ summary: 'Crear nueva zona geográfica (admin)' })
  createGeographic(@Body() dto: CreateGeographicUsageDto) {
    return this.catalogs.createGeographicUsage(dto.code);
  }

  @Public() @Get('entries/:id')
  @ApiOperation({ summary: 'Detalle de una entrada' })
  getEntry(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: JwtPayload,
  ): Promise<EntryDetailDto> {
    return this.queryService.getEntry(id, !!user);
  }

  @Public() @Get('search')
  @ApiOperation({ summary: 'Búsqueda fuzzy sobre lemas' })
  search(
    @Query() q: SearchQueryDto,
    @Query('siglo') siglo?: string,
    @CurrentUser() user?: JwtPayload,
  ): Promise<SearchResultDto[]> {
    return this.queryService.search(q.q, q.limit ?? 20, !!user, siglo);
  }

  @Public() @Get('autocomplete')
  @ApiOperation({ summary: 'Autocompletado de lemas' })
  autocomplete(
    @Query('q') q: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @CurrentUser() user?: JwtPayload,
  ) {
    const n = Math.min(50, Math.max(1, limit));
    return this.queryService.autocomplete(q ?? '', n, !!user);
  }

  @Public()
  @Get('source-photos/:filename/raw')
  async getSourcePhotoRaw(@Param('filename') filename: string, @Res() res: Response) {
    const photo = await this.sourcePhotos.getPhotoData(filename);
    if (!photo) throw new NotFoundException(`Foto ${filename} no encontrada`);
    res.setHeader('Content-Type', photo.contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.send(photo.data);
  }

}
