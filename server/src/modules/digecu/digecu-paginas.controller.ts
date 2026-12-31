import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { DigecuPaginasService } from './digecu-paginas.service';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@Project('tesoro-digecu')
@Controller('digecu')
export class DigecuPaginasController {
  constructor(private readonly paginas: DigecuPaginasService) {}

  @Get('paginas')
  list() {
    return this.paginas.list();
  }

  @Patch('paginas/:codigo')
  @Roles(UserRole.Admin, UserRole.Editor)
  update(@Param('codigo') codigo: string, @Body() body: { contenido?: string; titulo?: string }) {
    return this.paginas.update(codigo, body);
  }
}
