import {
  Body, Controller, Delete, Param, ParseIntPipe, Patch, Post,
} from '@nestjs/common';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { DigecuWriteService } from './digecu-write.service';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@Project('tesoro-digecu')
@Controller('digecu')
export class DigecuWriteController {
  constructor(private readonly w: DigecuWriteService) {}

  // ---- LEMA ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas')
  createLema(@Body() body: { lema: string; exclamacion?: boolean }) {
    return this.w.createLema(body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('lemas/:id')
  updateLema(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateLema(id, body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('lemas/:id')
  deleteLema(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteLema(id);
  }

  // ---- DEFINICION ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/definiciones')
  createDefinicion(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.createDefinicion(id, body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('definiciones/:id')
  updateDefinicion(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateDefinicion(id, body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('definiciones/:id')
  deleteDefinicion(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteDefinicion(id);
  }

  // ---- COMPUESTO ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/compuestos')
  createCompuesto(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.createHijo('compuesto', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('compuestos/:id')
  updateCompuesto(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateHijo('compuesto', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('compuestos/:id')
  deleteCompuesto(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteHijo('compuesto', id);
  }

  // ---- VARIANTE ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/variantes')
  createVariante(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.createHijo('variante', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('variantes/:id')
  updateVariante(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateHijo('variante', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('variantes/:id')
  deleteVariante(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteHijo('variante', id);
  }

  // ---- GEOSINONIMO ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/geosinonimos')
  createGeosinonimo(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.createHijo('geosinonimo', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('geosinonimos/:id')
  updateGeosinonimo(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateHijo('geosinonimo', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('geosinonimos/:id')
  deleteGeosinonimo(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteHijo('geosinonimo', id);
  }

  // ---- UNIDAD ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/unidades')
  createUnidad(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.createHijo('unidad', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('unidades/:id')
  updateUnidad(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateHijo('unidad', id, body);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('unidades/:id')
  deleteUnidad(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteHijo('unidad', id);
  }

  // ---- M:N ----
  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('definiciones/:id/geosinonimos')
  addGeosinonimo(@Param('id', ParseIntPipe) id: number, @Body() body: { geosinonimo_id: number }) {
    return this.w.addMn(id, 'geosinonimo', body.geosinonimo_id);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('definiciones/:id/geosinonimos/:targetId')
  removeGeosinonimo(
    @Param('id', ParseIntPipe) id: number,
    @Param('targetId', ParseIntPipe) targetId: number,
  ) { return this.w.removeMn(id, 'geosinonimo', targetId); }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('definiciones/:id/variantes')
  addVariante(@Param('id', ParseIntPipe) id: number, @Body() body: { variante_id: number }) {
    return this.w.addMn(id, 'variante', body.variante_id);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('definiciones/:id/variantes/:targetId')
  removeVariante(
    @Param('id', ParseIntPipe) id: number,
    @Param('targetId', ParseIntPipe) targetId: number,
  ) { return this.w.removeMn(id, 'variante', targetId); }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('definiciones/:id/localidades')
  addLocalidad(@Param('id', ParseIntPipe) id: number, @Body() body: { localidad_id: number }) {
    return this.w.addMn(id, 'localidad', body.localidad_id);
  }
  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('definiciones/:id/localidades/:targetId')
  removeLocalidad(
    @Param('id', ParseIntPipe) id: number,
    @Param('targetId', ParseIntPipe) targetId: number,
  ) { return this.w.removeMn(id, 'localidad', targetId); }

  // ---- CATÁLOGOS (admin) ----
  @Roles(UserRole.Admin)
  @Post('marcas')
  createMarca(@Body() body: { marca: string; descripcion?: string; orden?: number }) {
    return this.w.createMarca(body);
  }
  @Roles(UserRole.Admin)
  @Patch('marcas/:id')
  updateMarca(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateMarca(id, body);
  }
  @Roles(UserRole.Admin)
  @Delete('marcas/:id')
  deleteMarca(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteMarca(id);
  }

  @Roles(UserRole.Admin)
  @Post('temas')
  createTema(@Body() body: { nombre: string; orden?: number }) {
    return this.w.createTema(body);
  }
  @Roles(UserRole.Admin)
  @Patch('temas/:id')
  updateTema(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.w.updateTema(id, body);
  }
  @Roles(UserRole.Admin)
  @Delete('temas/:id')
  deleteTema(@Param('id', ParseIntPipe) id: number) {
    return this.w.deleteTema(id);
  }
}
