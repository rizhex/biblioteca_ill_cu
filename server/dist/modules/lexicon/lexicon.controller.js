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
const query_dto_1 = require("./application/dto/query.dto");
const public_decorator_1 = require("../auth/infrastructure/decorators/public.decorator");
let LexiconController = class LexiconController {
    queryService;
    constructor(queryService) {
        this.queryService = queryService;
    }
    listSources() {
        return this.queryService.listSources();
    }
    getSource(id) {
        return this.queryService.getSource(id);
    }
    listEntries(id, q) {
        return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q);
    }
    getEntry(id) {
        return this.queryService.getEntry(id);
    }
    search(q) {
        return this.queryService.search(q.q, q.limit ?? 20);
    }
    autocomplete(q, limit) {
        const n = limit ? Math.min(50, Math.max(1, Number(limit))) : 10;
        return this.queryService.autocomplete(q ?? '', n);
    }
};
exports.LexiconController = LexiconController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources'),
    (0, swagger_1.ApiOperation)({ summary: 'Lista de diccionarios' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "listSources", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de un diccionario' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "getSource", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('sources/:id/entries'),
    (0, swagger_1.ApiOperation)({ summary: 'Entradas paginadas de un diccionario' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_dto_1.PaginationQueryDto]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "listEntries", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('entries/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de una entrada' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "getEntry", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('search'),
    (0, swagger_1.ApiOperation)({ summary: 'Búsqueda fuzzy sobre lemas' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_dto_1.SearchQueryDto]),
    __metadata("design:returntype", Promise)
], LexiconController.prototype, "search", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('autocomplete'),
    (0, swagger_1.ApiOperation)({ summary: 'Autocompletado de lemas' }),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LexiconController.prototype, "autocomplete", null);
exports.LexiconController = LexiconController = __decorate([
    (0, swagger_1.ApiTags)('lexicon (public)'),
    (0, common_1.Controller)('lexicon'),
    __metadata("design:paramtypes", [lexicon_query_service_1.LexiconQueryService])
], LexiconController);
//# sourceMappingURL=lexicon.controller.js.map