import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { DigecuAtlasService } from './digecu-atlas.service';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@Project('tesoro-digecu')
@Controller('digecu')
export class DigecuAtlasController {
  constructor(private readonly atlas: DigecuAtlasService) {}

  @Get('lemas/:id/atlas-respuestas')
  getAtlasRespuestasForLema(@Param('id') id: string) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException('id debe ser numérico');
    }
    return this.atlas.getAtlasRespuestasForLema(id);
  }
}
