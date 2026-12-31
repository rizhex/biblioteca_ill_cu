import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { Public } from '../auth/infrastructure/decorators/public.decorator';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { DigecuService } from './digecu.service';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@Project('tesoro-digecu')
@Controller('digecu')
export class DigecuController {
  constructor(private readonly digecu: DigecuService) {}

  @Get('lemas')
  search(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.digecu.searchLemas(q, Number(page) || 1, Number(limit) || 20);
  }

  @Get('lemas/:id')
  lema(@Param('id') id: string) {
    return this.digecu.getLemaFicha(id);
  }

  @Get('lemas/:id/localidades')
  localidadesPorLema(@Param('id') id: string) {
    return this.digecu.getLocalidadesPorLema(id);
  }

  @Get('provincias')
  provincias() { return this.digecu.listProvincias(); }

  @Get('localidades')
  localidades(@Query('provinciaId') provinciaId?: string) {
    return this.digecu.listLocalidades(provinciaId);
  }

  @Get('temas')
  temas() { return this.digecu.listTemas(); }

  @Get('marcas')
  marcas() { return this.digecu.listMarcas(); }

  @Public() @Get('preguntas')
  preguntas(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.digecu.searchPreguntas(q, Number(page) || 1, Number(limit) || 50);
  }

  @Get('visibility')
  @Public()
  visibility() { return this.digecu.getVisibility(); }

  @Patch('visibility')
  @Roles(UserRole.Admin)
  setVisibility(@Body('isPublic') isPublic: boolean) {
    return this.digecu.setVisibility(!!isPublic);
  }
}
