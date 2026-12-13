"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LexiconAdminController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const lexicon_import_service_1 = require("./application/services/lexicon-import.service");
const lexicon_admin_service_1 = require("./application/services/lexicon-admin.service");
const lexicon_write_service_1 = require("./application/services/lexicon-write.service");
const assign_editor_dto_1 = require("./application/dto/assign-editor.dto");
const set_published_dto_1 = require("./application/dto/set-published.dto");
const volume_dto_1 = require("./application/dto/write/volume.dto");
const volume_service_1 = require("./application/services/volume.service");
const roles_decorator_1 = require("../auth/infrastructure/decorators/roles.decorator");
const user_model_1 = require("../auth/infrastructure/persistence/typeorm/entities/user.model");
let LexiconAdminController = class LexiconAdminController {
    importService;
    adminService;
    writeService;
    volumes;
    constructor(importService, adminService, writeService, volumes) {
        this.importService = importService;
        this.adminService = adminService;
        this.writeService = writeService;
        this.volumes = volumes;
    }
    async import(file, volumeId) {
        if (!file)
            throw new common_1.BadRequestException('Falta el archivo "file"');
        if (!/\.xml$/i.test(file.originalname)) {
            throw new common_1.BadRequestException('El archivo debe ser .xml');
        }
        const vId = volumeId && volumeId.trim() ? volumeId.trim() : null;
        return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname, vId);
    }
    assignEditor(id, dto) {
        return this.adminService.assignEditor(id, dto.userId);
    }
    unassignEditor(id) {
        return this.adminService.unassignEditor(id);
    }
    setPublished(id, dto) {
        return this.adminService.setSourcePublished(id, dto.isPublished);
    }
    async deleteSource(id) {
        await this.writeService.deleteSource(id);
        return { deleted: true, sourceId: id };
    }
    createVolume(dto) {
        return this.volumes.create(dto);
    }
    updateVolume(id, dto) {
        return this.volumes.update(id, dto);
    }
    async deleteVolume(id) {
        await this.volumes.delete(id);
        return { deleted: true, volumeId: id };
    }
};
exports.LexiconAdminController = LexiconAdminController;
__decorate([
    (0, common_1.Post)('import'),
    (0, swagger_1.ApiOperation)({ summary: 'Importar XDXF (admin)' }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({
        schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
    }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)('volumeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], LexiconAdminController.prototype, "import", null);
__decorate([
    (0, common_1.Post)('sources/:id/assign'),
    (0, swagger_1.ApiOperation)({ summary: 'Asignar editor a un diccionario' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assign_editor_dto_1.AssignEditorDto]),
    __metadata("design:returntype", void 0)
], LexiconAdminController.prototype, "assignEditor", null);
__decorate([
    (0, common_1.Delete)('sources/:id/assign'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar editor asignado' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LexiconAdminController.prototype, "unassignEditor", null);
__decorate([
    (0, common_1.Patch)('sources/:id/publish'),
    (0, swagger_1.ApiOperation)({ summary: 'Publicar o despublicar un diccionario (admin)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, set_published_dto_1.SetPublishedDto]),
    __metadata("design:returntype", void 0)
], LexiconAdminController.prototype, "setPublished", null);
__decorate([
    (0, common_1.Delete)('sources/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar diccionario completo (solo admin)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconAdminController.prototype, "deleteSource", null);
__decorate([
    (0, common_1.Post)('volumes'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear volumen (admin)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [volume_dto_1.CreateVolumeDto]),
    __metadata("design:returntype", void 0)
], LexiconAdminController.prototype, "createVolume", null);
__decorate([
    (0, common_1.Patch)('volumes/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Actualizar volumen (admin)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, volume_dto_1.UpdateVolumeDto]),
    __metadata("design:returntype", void 0)
], LexiconAdminController.prototype, "updateVolume", null);
__decorate([
    (0, common_1.Delete)('volumes/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar volumen (admin). Los sources quedan sin volumen.' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconAdminController.prototype, "deleteVolume", null);
exports.LexiconAdminController = LexiconAdminController = __decorate([
    (0, swagger_1.ApiTags)('lexicon (admin)'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, roles_decorator_1.Roles)(user_model_1.UserRole.Admin),
    (0, common_1.Controller)('lexicon'),
    __metadata("design:paramtypes", [lexicon_import_service_1.LexiconImportService,
        lexicon_admin_service_1.LexiconAdminService,
        lexicon_write_service_1.LexiconWriteService,
        volume_service_1.VolumeService])
], LexiconAdminController);
//# sourceMappingURL=lexicon-admin.controller.js.map