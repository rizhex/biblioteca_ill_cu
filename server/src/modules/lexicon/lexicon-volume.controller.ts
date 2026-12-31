import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VolumeService } from './application/services/volume.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { Public } from '../auth/infrastructure/decorators/public.decorator';
import { CurrentUser } from '../auth/infrastructure/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@ApiTags('lexicon (volumes, public)')
@Project('tesoro-digecu')
@Controller('lexicon/volumes')
export class LexiconVolumeController {
  constructor(
    private readonly volumes: VolumeService,
    private readonly query: LexiconQueryService,
  ) {}

  @Public() @Get()
  list(@CurrentUser() user?: JwtPayload) {
    return this.volumes.list(!!user);
  }

  @Public() @Get(':idOrSlug')
  get(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.volumes.getByIdOrSlug(idOrSlug, !!user);
  }

  @Public() @Get(':idOrSlug/sources')
  async listSources(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    const v = await this.volumes.getByIdOrSlug(idOrSlug);
    return this.query.listSources(v.id, !!user);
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
