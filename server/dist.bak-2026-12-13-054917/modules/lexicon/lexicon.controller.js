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
exports.LexiconController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const lexicon_query_service_1 = require("./application/services/lexicon-query.service");
const lexicon_pdf_service_1 = require("./application/services/lexicon-pdf.service");
const catalog_service_1 = require("./application/services/catalog.service");
const catalog_dto_1 = require("./application/dto/catalog.dto");
const roles_decorator_1 = require("../auth/infrastructure/decorators/roles.decorator");
const user_model_1 = require("../auth/infrastructure/persistence/typeorm/entities/user.model");
const query_dto_1 = require("./application/dto/query.dto");
const public_decorator_1 = require("../auth/infrastructure/decorators/public.decorator");
const current_user_decorator_1 = require("../auth/infrastructure/decorators/current-user.decorator");
let LexiconController = class LexiconController {
    queryService;
    pdfService;
    catalogs;
    constructor(queryService, pdfService, catalogs) {
        this.queryService = queryService;
        this.pdfService = pdfService;
        this.catalogs = catalogs;
    }
    listSources(volumeId, user) {
        return this.queryService.listSources(volumeId || undefined, !!user);
    }
    getSource(id, user) {
        return this.queryService.getSource(id, !!user);
    }
    listEntries(id, q, user) {
        return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q, !!user);
    }
    async exportPdf(id, res, user) {
        if (!user) {
            const src = await this.queryService.getSource(id, false);
            if (!src.isPublished) {
                res.status(404).send();
                return;
            }
        }
        const { buffer, filename } = await this.pdfService.generate(id);
        const encoded = encodeURIComponent(filename);
        res
            .status(200)
            .setHeader('Content-Type', 'application/pdf')
            .setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encoded}`)
            .setHeader('Content-Length', String(buffer.length))
            .send(buffer);
    }
    getCatalogs() {
        return this.catalogs.listAll();
    }
    getMarks() {
        return this.queryService.listMarks();
    }
    createSemantic(dto) {
        return this.catalogs.createSemanticCategory(dto.code);
    }
    createGeographic(dto) {
        return this.catalogs.createGeographicUsage(dto.code);
    }
    getEntry(id, user) {
        return this.queryService.getEntry(id, !!user);
    }
    search(q, user) {
        return this.queryService.search(q.q, q.limit ?? 20, !!user);
    }
    autocomplete(q, limit, user) {
        const n = Math.min(50, Math.max(1, limit));
        return this.queryService.autocomplete(q ?? '', n, !!user);
    }
};
exports.LexiconController = LexiconController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources'),
    (0, swagger_1.ApiOperation)({ summary: 'Lista de diccionarios (opcionalmente filtrada por volumen)' }),
    __param(0, (0, common_1.Query)('volumeId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "listSources", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de un diccionario' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "getSource", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources/:id/entries'),
    (0, swagger_1.ApiOperation)({ summary: 'Entradas paginadas de un diccionario' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_dto_1.PaginationQueryDto, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "listEntries", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources/:id/export.pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Descarga el diccionario completo en PDF' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "exportPdf", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('catalogs'),
    (0, swagger_1.ApiOperation)({ summary: 'Listado de catálogos (gramatical, semántica, geográfica)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "getCatalogs", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('marks'),
    (0, swagger_1.ApiOperation)({ summary: 'Catálogo de marcas del Tesoro (estilos y agrupación)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], LexiconController.prototype, "getMarks", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_model_1.UserRole.Admin),
    (0, common_1.Post)('catalogs/semantic'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear nueva categoría semántica (admin)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [catalog_dto_1.CreateSemanticCategoryDto]),
    __metadata("design:returntype", void 0)
], LexiconController.prototype, "createSemantic", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_model_1.UserRole.Admin),
    (0, common_1.Post)('catalogs/geographic'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear nueva zona geográfica (admin)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [catalog_dto_1.CreateGeographicUsageDto]),
    __metadata("design:returntype", void 0)
], LexiconController.prototype, "createGeographic", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('entries/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de una entrada' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "getEntry", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('search'),
    (0, swagger_1.ApiOperation)({ summary: 'Búsqueda fuzzy sobre lemas' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_dto_1.SearchQueryDto, Object]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "search", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('autocomplete'),
    (0, swagger_1.ApiOperation)({ summary: 'Autocompletado de lemas' }),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('limit', new common_1.DefaultValuePipe(10), common_1.ParseIntPipe)),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Object]),
    __metadata("design:returntype", void 0)
], LexiconController.prototype, "autocomplete", null);
exports.LexiconController = LexiconController = __decorate([
    (0, swagger_1.ApiTags)('lexicon (public)'),
    (0, common_1.Controller)('lexicon'),
    __metadata("design:paramtypes", [lexicon_query_service_1.LexiconQueryService,
        lexicon_pdf_service_1.LexiconPdfService,
        catalog_service_1.CatalogService])
], LexiconController);
//# sourceMappingURL=lexicon.controller.js.map