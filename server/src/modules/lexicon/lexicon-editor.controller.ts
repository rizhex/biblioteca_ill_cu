import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconExportService } from './application/services/lexicon-export.service';
import { CreateEntryDto } from './application/dto/write/create-entry.dto';
import { UpdateEntryDto } from './application/dto/write/update-entry.dto';
import { CreateHeadwordDto } from './application/dto/write/create-headword.dto';
import { UpdateHeadwordDto } from './application/dto/write/update-headword.dto';
import { CreateSenseDto } from './application/dto/write/create-sense.dto';
import { UpdateSenseDto } from './application/dto/write/update-sense.dto';
import { CreateCrossReferenceDto } from './application/dto/write/create-cross-reference.dto';
import { UpdateSourceDto } from './application/dto/write/update-source.dto';
import { AssignedTo } from '../auth/infrastructure/decorators/assigned-to.decorator';
import { AssignedToGuard } from '../auth/infrastructure/guards/assigned-to.guard';
import { CurrentUser } from '../auth/infrastructure/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import { Res } from '@nestjs/common';
import type { Response } from 'express';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

@ApiTags('lexicon (editor)')
@ApiBearerAuth()
@UseGuards(AssignedToGuard)
@Project('tesoro-digecu')
@Controller('lexicon')
export class LexiconEditorController {
  constructor(
    private readonly write: LexiconWriteService,
    private readonly admin: LexiconAdminService,
    private readonly exporter: LexiconExportService,
  ) {}

  // ---- mis asignaciones ----
  @Get('me/assignments')
  @ApiOperation({ summary: 'Diccionarios asignados a mí' })
  async myAssignments(@CurrentUser() user: JwtPayload) {
    const rows = await this.admin.myAssignments(user.sub);
    return rows.map((s) => ({
      id: s.id, title: s.title, fullTitle: s.fullTitle,
      fileName: s.fileName, assignedEditorId: s.assignedEditorId,
      createdAt: s.createdAt,
    }));
  }

  // ---- source metadata ----
  @Patch('sources/:id')
  @AssignedTo('id', 'source')
  @ApiOperation({ summary: 'Editar metadatos del diccionario (admin o editor asignado)' })
  updateSource(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSourceDto,
  ) {
    return this.write.updateSource(id, dto);
  }

  // ---- export ----
  @Get('sources/:id/export')
  @AssignedTo('id', 'source')
  @ApiOperation({ summary: 'Exportar diccionario a XDXF' })
  async exportSource(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, xml } = await this.exporter.exportSource(id);
    res
      .status(200)
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      .send(xml);
  }

  // ---- entries ----
  @Post('sources/:sourceId/entries')
  @AssignedTo('sourceId', 'source')
  @ApiOperation({ summary: 'Crear entrada en un diccionario' })
  createEntry(
    @Param('sourceId', ParseUUIDPipe) sourceId: string,
    @Body() dto: CreateEntryDto,
  ) {
    return this.write.createEntry(sourceId, dto);
  }

  @Patch('entries/:entryId')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Editar entrada' })
  updateEntry(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateEntryDto,
  ) {
    return this.write.updateEntry(entryId, dto);
  }

  @Delete('entries/:entryId')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Borrar entrada (y sub-entradas)' })
  async deleteEntry(@Param('entryId', ParseUUIDPipe) entryId: string) {
    await this.write.deleteEntry(entryId);
    return { deleted: true, entryId };
  }

  // ---- headwords ----
  @Post('entries/:entryId/headwords')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Añadir lema a una entrada' })
  createHeadword(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: CreateHeadwordDto,
  ) {
    return this.write.createHeadword(entryId, dto);
  }

  @Patch('headwords/:headwordId')
  @AssignedTo('headwordId', 'headword')
  @ApiOperation({ summary: 'Editar lema' })
  updateHeadword(
    @Param('headwordId', ParseUUIDPipe) headwordId: string,
    @Body() dto: UpdateHeadwordDto,
  ) {
    return this.write.updateHeadword(headwordId, dto);
  }

  @Delete('headwords/:headwordId')
  @AssignedTo('headwordId', 'headword')
  @ApiOperation({ summary: 'Borrar lema' })
  async deleteHeadword(@Param('headwordId', ParseUUIDPipe) headwordId: string) {
    await this.write.deleteHeadword(headwordId);
    return { deleted: true, headwordId };
  }

  // ---- senses ----
  @Post('entries/:entryId/senses')
  @AssignedTo('entryId', 'entry')
  @ApiOperation({ summary: 'Añadir acepción' })
  createSense(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: CreateSenseDto,
  ) {
    return this.write.createSense(entryId, dto);
  }

  @Patch('senses/:senseId')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Editar acepción' })
  updateSense(
    @Param('senseId', ParseUUIDPipe) senseId: string,
    @Body() dto: UpdateSenseDto,
  ) {
    return this.write.updateSense(senseId, dto);
  }

  @Delete('senses/:senseId')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Borrar acepción' })
  async deleteSense(@Param('senseId', ParseUUIDPipe) senseId: string) {
    await this.write.deleteSense(senseId);
    return { deleted: true, senseId };
  }

  // ---- cross-references ----
  @Post('senses/:senseId/cross-references')
  @AssignedTo('senseId', 'sense')
  @ApiOperation({ summary: 'Añadir referencia cruzada' })
  createRef(
    @Param('senseId', ParseUUIDPipe) senseId: string,
    @Body() dto: CreateCrossReferenceDto,
  ) {
    return this.write.createCrossReference(senseId, dto);
  }

  @Delete('cross-references/:refId')
  @AssignedTo('refId', 'crossReference')
  @ApiOperation({ summary: 'Borrar referencia cruzada' })
  async deleteRef(@Param('refId', ParseUUIDPipe) refId: string) {
    await this.write.deleteCrossReference(refId);
    return { deleted: true, refId };
  }
}
