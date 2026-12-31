import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, ParseUUIDPipe,
  Patch, Post, Query, Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../auth/infrastructure/decorators/public.decorator';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { Vol1LexiconService } from './vol1-lexicon.service';
import { Vol1PdfService } from './vol1-pdf.service';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@Project('tesoro-digecu')
@Controller('vol1')
export class Vol1LexiconController {
  constructor(
    private readonly vol1: Vol1LexiconService,
    private readonly pdf: Vol1PdfService,
  ) {}

  @Public() @Get('sources/:id/export.pdf')
  async exportPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.pdf.generate(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${result.filename}"`,
      'Content-Length': String(result.buffer.length),
    });
    res.end(result.buffer);
  }

  @Public() @Get('sources/:id/lemas')
  listLemas(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.vol1.listLemas(id, q, Number(page) || 1, Number(limit) || 50);
  }

  @Public() @Get('lemas/:id')
  lema(@Param('id', ParseUUIDPipe) id: string) {
    return this.vol1.getLema(id);
  }

  @Public() @Get('marcas')
  marcas() { return this.vol1.listMarcas(); }

  @Public() @Get('texto-estatico')
  textos() { return this.vol1.listTextoEstatico(); }

  @Public() @Get('texto-estatico/:id')
  texto(@Param('id', ParseIntPipe) id: number) {
    return this.vol1.getTextoEstatico(id);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('sources/:id/lemas')
  createLema(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { texto: string; orden?: number },
  ) {
    return this.vol1.createLema(id, body.texto, body.orden);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('lemas/:id')
  updateLema(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { texto?: string; orden?: number },
  ) {
    return this.vol1.updateLema(id, body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('lemas/:id')
  deleteLema(@Param('id', ParseUUIDPipe) id: string) {
    return this.vol1.deleteLema(id);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Post('lemas/:id/definiciones')
  createDefinicion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { sense_number: number; definition_html: string },
  ) {
    return this.vol1.createDefinicion(id, body.sense_number, body.definition_html);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Patch('definiciones/:id')
  updateDefinicion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { sense_number?: number; definition_html?: string },
  ) {
    return this.vol1.updateDefinicion(id, body);
  }

  @Roles(UserRole.Admin, UserRole.Editor)
  @Delete('definiciones/:id')
  deleteDefinicion(@Param('id', ParseUUIDPipe) id: string) {
    return this.vol1.deleteDefinicion(id);
  }
}
