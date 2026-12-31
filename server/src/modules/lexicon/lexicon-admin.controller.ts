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
import { SourcePhotoService, PhotoKind } from './application/services/source-photo.service';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';
import { Project } from '../auth/infrastructure/decorators/project.decorator';

interface UploadedXmlFile {
  fieldname: string; originalname: string; mimetype: string; size: number; buffer: Buffer;
}

@ApiTags('lexicon (admin)')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Project('tesoro-digecu')
@Controller('lexicon')
export class LexiconAdminController {
  constructor(
    private readonly importService: LexiconImportService,
    private readonly adminService: LexiconAdminService,
    private readonly writeService: LexiconWriteService,
    private readonly volumes: VolumeService,
    private readonly sourcePhotos: SourcePhotoService,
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

  // ---- fotos de fuentes (portada + autor + banco) ----

  @Get('source-photos')
  @ApiOperation({ summary: 'Listar banco de fotos disponibles (admin)' })
  async listSourcePhotos() {
    return { files: await this.sourcePhotos.listBank() };
  }

  @Post('sources/:id/photo/:kind')
  @ApiOperation({ summary: 'Subir nueva foto y asignar (admin). kind=cover|author' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  uploadSourcePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind') kind: string,
    @UploadedFile() file: UploadedXmlFile,
  ) {
    if (kind !== 'cover' && kind !== 'author') {
      throw new BadRequestException('kind debe ser "cover" o "author"');
    }
    if (!file) throw new BadRequestException('Falta el archivo "file"');
    return this.sourcePhotos.uploadAndAssign(id, kind as PhotoKind, file.buffer, file.originalname);
  }

  @Patch('sources/:id/photo/:kind')
  @ApiOperation({ summary: 'Asignar foto del banco (admin). kind=cover|author' })
  assignSourcePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind') kind: string,
    @Body() body: { filename: string },
  ) {
    if (kind !== 'cover' && kind !== 'author') {
      throw new BadRequestException('kind debe ser "cover" o "author"');
    }
    return this.sourcePhotos.assignFromBank(id, kind as PhotoKind, body.filename);
  }

  @Delete('sources/:id/photo/:kind')
  @ApiOperation({ summary: 'Quitar foto asignada (admin). No borra el archivo del banco.' })
  removeSourcePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind') kind: string,
  ) {
    if (kind !== 'cover' && kind !== 'author') {
      throw new BadRequestException('kind debe ser "cover" o "author"');
    }
    return this.sourcePhotos.removePhoto(id, kind as PhotoKind);
  }
}
