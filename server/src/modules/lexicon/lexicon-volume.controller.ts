import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VolumeService } from './application/services/volume.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { Public } from '../auth/infrastructure/decorators/public.decorator';

@ApiTags('lexicon (volumes, public)')
@Controller('lexicon/volumes')
export class LexiconVolumeController {
  constructor(
    private readonly volumes: VolumeService,
    private readonly query: LexiconQueryService,
  ) {}

  @Public() @Get()
  list() { return this.volumes.list(); }

  @Public() @Get(':idOrSlug')
  get(@Param('idOrSlug') idOrSlug: string) {
    return this.volumes.getByIdOrSlug(idOrSlug);
  }

  @Public() @Get(':idOrSlug/sources')
  async listSources(@Param('idOrSlug') idOrSlug: string) {
    const v = await this.volumes.getByIdOrSlug(idOrSlug);
    return this.query.listSources(v.id);
  }

  @Public() @Get(':idOrSlug/contents')
  listContents(@Param('idOrSlug') idOrSlug: string) {
    return this.volumes.listContents(idOrSlug);
  }

  @Public() @Get(':idOrSlug/contents/:type')
  getContentByType(
    @Param('idOrSlug') idOrSlug: string,
    @Param('type') type: string,
  ) {
    return this.volumes.getContentByType(idOrSlug, type);
  }
}
