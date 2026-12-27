import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
import { SetPublishedDto } from './application/dto/set-published.dto';
import { CreateVolumeDto, UpdateVolumeDto } from './application/dto/write/volume.dto';
import { VolumeService } from './application/services/volume.service';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';

interface UploadedXmlFile {
  fieldname: string; originalname: string; mimetype: string; size: number; buffer: Buffer;
}

@ApiTags('lexicon (admin)')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('lexicon')
export class LexiconAdminController {
  constructor(
    private readonly importService: LexiconImportService,
    private readonly adminService: LexiconAdminService,
    private readonly writeService: LexiconWriteService,
    private readonly volumes: VolumeService,
  ) {}

  @Post('import')
  @ApiOperation({ summary: 'Importar XDXF (admin)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  async import(
    @UploadedFile() file: UploadedXmlFile,
    @Body('volumeId') volumeId?: string,
  ): Promise<ImportResult> {
    if (!file) throw new BadRequestException('Falta el archivo "file"');
    if (!/\.xml$/i.test(file.originalname)) {
      throw new BadRequestException('El archivo debe ser .xml');
    }
    const vId = volumeId && volumeId.trim() ? volumeId.trim() : null;
    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname, vId);
  }

  @Post('sources/:id/assign')
  @ApiOperation({ summary: 'Asignar editor a un diccionario' })
  assignEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignEditorDto,
  ) {
    return this.adminService.assignEditor(id, dto.userId);
  }

  @Delete('sources/:id/assign')
  @ApiOperation({ summary: 'Quitar editor asignado' })
  unassignEditor(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.unassignEditor(id);
  }

  @Patch('sources/:id/publish')
  @ApiOperation({ summary: 'Publicar o despublicar un diccionario (admin)' })
  setPublished(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetPublishedDto,
  ) {
    return this.adminService.setSourcePublished(id, dto.isPublished);
  }

  @Delete('sources/:id')
  @ApiOperation({ summary: 'Borrar diccionario completo (solo admin)' })
  async deleteSource(@Param('id', ParseUUIDPipe) id: string) {
    await this.writeService.deleteSource(id);
    return { deleted: true, sourceId: id };
  }

  // ---- volúmenes ----

  @Post('volumes')
  @ApiOperation({ summary: 'Crear volumen (admin)' })
  createVolume(@Body() dto: CreateVolumeDto) {
    return this.volumes.create(dto);
  }

  @Patch('volumes/:id')
  @ApiOperation({ summary: 'Actualizar volumen (admin)' })
  updateVolume(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVolumeDto) {
    return this.volumes.update(id, dto);
  }

  @Delete('volumes/:id')
  @ApiOperation({ summary: 'Eliminar volumen (admin). Los sources quedan sin volumen.' })
  async deleteVolume(@Param('id', ParseUUIDPipe) id: string) {
    await this.volumes.delete(id);
    return { deleted: true, volumeId: id };
  }

  // ---- contenidos de volumen (admin/editor) ----

  @Get('admin/volumes/:idOrSlug/contents')
  @Roles(UserRole.Admin, UserRole.Editor)
  @ApiOperation({ summary: 'Listar todos los contenidos de un volumen (admin/editor, incluye ocultos)' })
  listAllVolumeContents(@Param('idOrSlug') idOrSlug: string) {
    return this.volumes.listAllContents(idOrSlug);
  }

  @Patch('admin/volumes/:idOrSlug/contents/:contentId')
  @Roles(UserRole.Admin, UserRole.Editor)
  @ApiOperation({ summary: 'Actualizar un contenido de volumen (admin/editor)' })
  updateVolumeContent(
    @Param('idOrSlug') idOrSlug: string,
    @Param('contentId', ParseUUIDPipe) contentId: string,
    @Body() body: { title?: string | null; content?: string | null; visible?: boolean },
  ) {
    return this.volumes.updateContent(idOrSlug, contentId, body);
  }
}
