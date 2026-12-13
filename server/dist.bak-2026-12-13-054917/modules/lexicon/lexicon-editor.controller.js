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
exports.LexiconEditorController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const lexicon_write_service_1 = require("./application/services/lexicon-write.service");
const lexicon_admin_service_1 = require("./application/services/lexicon-admin.service");
const lexicon_export_service_1 = require("./application/services/lexicon-export.service");
const create_entry_dto_1 = require("./application/dto/write/create-entry.dto");
const update_entry_dto_1 = require("./application/dto/write/update-entry.dto");
const create_headword_dto_1 = require("./application/dto/write/create-headword.dto");
const update_headword_dto_1 = require("./application/dto/write/update-headword.dto");
const create_sense_dto_1 = require("./application/dto/write/create-sense.dto");
const update_sense_dto_1 = require("./application/dto/write/update-sense.dto");
const create_cross_reference_dto_1 = require("./application/dto/write/create-cross-reference.dto");
const update_source_dto_1 = require("./application/dto/write/update-source.dto");
const assigned_to_decorator_1 = require("../auth/infrastructure/decorators/assigned-to.decorator");
const assigned_to_guard_1 = require("../auth/infrastructure/guards/assigned-to.guard");
const current_user_decorator_1 = require("../auth/infrastructure/decorators/current-user.decorator");
const common_2 = require("@nestjs/common");
let LexiconEditorController = class LexiconEditorController {
    write;
    admin;
    exporter;
    constructor(write, admin, exporter) {
        this.write = write;
        this.admin = admin;
        this.exporter = exporter;
    }
    async myAssignments(user) {
        const rows = await this.admin.myAssignments(user.sub);
        return rows.map((s) => ({
            id: s.id, title: s.title, fullTitle: s.fullTitle,
            fileName: s.fileName, assignedEditorId: s.assignedEditorId,
            createdAt: s.createdAt,
        }));
    }
    updateSource(id, dto) {
        return this.write.updateSource(id, dto);
    }
    async exportSource(id, res) {
        const { filename, xml } = await this.exporter.exportSource(id);
        res
            .status(200)
            .setHeader('Content-Type', 'application/xml; charset=utf-8')
            .setHeader('Content-Disposition', `attachment; filename="${filename}"`)
            .send(xml);
    }
    createEntry(sourceId, dto) {
        return this.write.createEntry(sourceId, dto);
    }
    updateEntry(entryId, dto) {
        return this.write.updateEntry(entryId, dto);
    }
    async deleteEntry(entryId) {
        await this.write.deleteEntry(entryId);
        return { deleted: true, entryId };
    }
    createHeadword(entryId, dto) {
        return this.write.createHeadword(entryId, dto);
    }
    updateHeadword(headwordId, dto) {
        return this.write.updateHeadword(headwordId, dto);
    }
    async deleteHeadword(headwordId) {
        await this.write.deleteHeadword(headwordId);
        return { deleted: true, headwordId };
    }
    createSense(entryId, dto) {
        return this.write.createSense(entryId, dto);
    }
    updateSense(senseId, dto) {
        return this.write.updateSense(senseId, dto);
    }
    async deleteSense(senseId) {
        await this.write.deleteSense(senseId);
        return { deleted: true, senseId };
    }
    createRef(senseId, dto) {
        return this.write.createCrossReference(senseId, dto);
    }
    async deleteRef(refId) {
        await this.write.deleteCrossReference(refId);
        return { deleted: true, refId };
    }
};
exports.LexiconEditorController = LexiconEditorController;
__decorate([
    (0, common_1.Get)('me/assignments'),
    (0, swagger_1.ApiOperation)({ summary: 'Diccionarios asignados a mí' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "myAssignments", null);
__decorate([
    (0, common_1.Patch)('sources/:id'),
    (0, assigned_to_decorator_1.AssignedTo)('id', 'source'),
    (0, swagger_1.ApiOperation)({ summary: 'Editar metadatos del diccionario (admin o editor asignado)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_source_dto_1.UpdateSourceDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "updateSource", null);
__decorate([
    (0, common_1.Get)('sources/:id/export'),
    (0, assigned_to_decorator_1.AssignedTo)('id', 'source'),
    (0, swagger_1.ApiOperation)({ summary: 'Exportar diccionario a XDXF' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_2.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "exportSource", null);
__decorate([
    (0, common_1.Post)('sources/:sourceId/entries'),
    (0, assigned_to_decorator_1.AssignedTo)('sourceId', 'source'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear entrada en un diccionario' }),
    __param(0, (0, common_1.Param)('sourceId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_entry_dto_1.CreateEntryDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "createEntry", null);
__decorate([
    (0, common_1.Patch)('entries/:entryId'),
    (0, assigned_to_decorator_1.AssignedTo)('entryId', 'entry'),
    (0, swagger_1.ApiOperation)({ summary: 'Editar entrada' }),
    __param(0, (0, common_1.Param)('entryId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_entry_dto_1.UpdateEntryDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "updateEntry", null);
__decorate([
    (0, common_1.Delete)('entries/:entryId'),
    (0, assigned_to_decorator_1.AssignedTo)('entryId', 'entry'),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar entrada (y sub-entradas)' }),
    __param(0, (0, common_1.Param)('entryId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "deleteEntry", null);
__decorate([
    (0, common_1.Post)('entries/:entryId/headwords'),
    (0, assigned_to_decorator_1.AssignedTo)('entryId', 'entry'),
    (0, swagger_1.ApiOperation)({ summary: 'Añadir lema a una entrada' }),
    __param(0, (0, common_1.Param)('entryId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_headword_dto_1.CreateHeadwordDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "createHeadword", null);
__decorate([
    (0, common_1.Patch)('headwords/:headwordId'),
    (0, assigned_to_decorator_1.AssignedTo)('headwordId', 'headword'),
    (0, swagger_1.ApiOperation)({ summary: 'Editar lema' }),
    __param(0, (0, common_1.Param)('headwordId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_headword_dto_1.UpdateHeadwordDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "updateHeadword", null);
__decorate([
    (0, common_1.Delete)('headwords/:headwordId'),
    (0, assigned_to_decorator_1.AssignedTo)('headwordId', 'headword'),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar lema' }),
    __param(0, (0, common_1.Param)('headwordId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "deleteHeadword", null);
__decorate([
    (0, common_1.Post)('entries/:entryId/senses'),
    (0, assigned_to_decorator_1.AssignedTo)('entryId', 'entry'),
    (0, swagger_1.ApiOperation)({ summary: 'Añadir acepción' }),
    __param(0, (0, common_1.Param)('entryId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_sense_dto_1.CreateSenseDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "createSense", null);
__decorate([
    (0, common_1.Patch)('senses/:senseId'),
    (0, assigned_to_decorator_1.AssignedTo)('senseId', 'sense'),
    (0, swagger_1.ApiOperation)({ summary: 'Editar acepción' }),
    __param(0, (0, common_1.Param)('senseId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_sense_dto_1.UpdateSenseDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "updateSense", null);
__decorate([
    (0, common_1.Delete)('senses/:senseId'),
    (0, assigned_to_decorator_1.AssignedTo)('senseId', 'sense'),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar acepción' }),
    __param(0, (0, common_1.Param)('senseId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "deleteSense", null);
__decorate([
    (0, common_1.Post)('senses/:senseId/cross-references'),
    (0, assigned_to_decorator_1.AssignedTo)('senseId', 'sense'),
    (0, swagger_1.ApiOperation)({ summary: 'Añadir referencia cruzada' }),
    __param(0, (0, common_1.Param)('senseId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_cross_reference_dto_1.CreateCrossReferenceDto]),
    __metadata("design:returntype", void 0)
], LexiconEditorController.prototype, "createRef", null);
__decorate([
    (0, common_1.Delete)('cross-references/:refId'),
    (0, assigned_to_decorator_1.AssignedTo)('refId', 'crossReference'),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar referencia cruzada' }),
    __param(0, (0, common_1.Param)('refId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconEditorController.prototype, "deleteRef", null);
exports.LexiconEditorController = LexiconEditorController = __decorate([
    (0, swagger_1.ApiTags)('lexicon (editor)'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(assigned_to_guard_1.AssignedToGuard),
    (0, common_1.Controller)('lexicon'),
    __metadata("design:paramtypes", [lexicon_write_service_1.LexiconWriteService,
        lexicon_admin_service_1.LexiconAdminService,
        lexicon_export_service_1.LexiconExportService])
], LexiconEditorController);
//# sourceMappingURL=lexicon-editor.controller.js.map