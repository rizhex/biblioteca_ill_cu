import {
  BadRequestException, Body, Controller, Delete, Param, ParseUUIDPipe, Post,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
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
  ) {}

  @Post('import')
  @ApiOperation({ summary: 'Importar XDXF (admin)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  async import(@UploadedFile() file: UploadedXmlFile): Promise<ImportResult> {
    if (!file) throw new BadRequestException('Falta el archivo "file"');
    if (!/\.xml$/i.test(file.originalname)) {
      throw new BadRequestException('El archivo debe ser .xml');
    }
    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname);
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

  @Delete('sources/:id')
  @ApiOperation({ summary: 'Borrar diccionario completo (solo admin)' })
  async deleteSource(@Param('id', ParseUUIDPipe) id: string) {
    await this.writeService.deleteSource(id);
    return { deleted: true, sourceId: id };
  }
}
