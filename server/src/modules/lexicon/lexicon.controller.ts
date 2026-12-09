import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import {
  EntryDetailDto, PaginatedEntriesDto, SearchResultDto,
  SourceDetailDto, SourceListItemDto,
} from './application/dto/lexicon-response.dto';
import { Public } from '../auth/infrastructure/decorators/public.decorator';

@ApiTags('lexicon (public)')
@Controller('lexicon')
export class LexiconController {
  constructor(private readonly queryService: LexiconQueryService) {}

  @Public() @Get('sources')
  @ApiOperation({ summary: 'Lista de diccionarios' })
  listSources(): Promise<SourceListItemDto[]> {
    return this.queryService.listSources();
  }

  @Public() @Get('sources/:id')
  @ApiOperation({ summary: 'Detalle de un diccionario' })
  getSource(@Param('id', ParseUUIDPipe) id: string): Promise<SourceDetailDto> {
    return this.queryService.getSource(id);
  }

  @Public() @Get('sources/:id/entries')
  @ApiOperation({ summary: 'Entradas paginadas de un diccionario' })
  listEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: PaginationQueryDto,
  ): Promise<PaginatedEntriesDto> {
    return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q);
  }

  @Public() @Get('entries/:id')
  @ApiOperation({ summary: 'Detalle de una entrada' })
  getEntry(@Param('id', ParseUUIDPipe) id: string): Promise<EntryDetailDto> {
    return this.queryService.getEntry(id);
  }

  @Public() @Get('search')
  @ApiOperation({ summary: 'Búsqueda fuzzy sobre lemas' })
  search(@Query() q: SearchQueryDto): Promise<SearchResultDto[]> {
    return this.queryService.search(q.q, q.limit ?? 20);
  }

  @Public() @Get('autocomplete')
  @ApiOperation({ summary: 'Autocompletado de lemas' })
  autocomplete(@Query('q') q: string, @Query('limit') limit?: string) {
    const n = limit ? Math.min(50, Math.max(1, Number(limit))) : 10;
    return this.queryService.autocomplete(q ?? '', n);
  }
}
