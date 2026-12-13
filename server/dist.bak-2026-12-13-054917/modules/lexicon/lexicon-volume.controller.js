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
exports.LexiconVolumeController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const volume_service_1 = require("./application/services/volume.service");
const lexicon_query_service_1 = require("./application/services/lexicon-query.service");
const public_decorator_1 = require("../auth/infrastructure/decorators/public.decorator");
const current_user_decorator_1 = require("../auth/infrastructure/decorators/current-user.decorator");
let LexiconVolumeController = class LexiconVolumeController {
    volumes;
    query;
    constructor(volumes, query) {
        this.volumes = volumes;
        this.query = query;
    }
    list(user) {
        return this.volumes.list(!!user);
    }
    get(idOrSlug, user) {
        return this.volumes.getByIdOrSlug(idOrSlug, !!user);
    }
    async listSources(idOrSlug, user) {
        const v = await this.volumes.getByIdOrSlug(idOrSlug);
        return this.query.listSources(v.id, !!user);
    }
    listContents(idOrSlug) {
        return this.volumes.listContents(idOrSlug);
    }
    getContentByType(idOrSlug, type) {
        return this.volumes.getContentByType(idOrSlug, type);
    }
};
exports.LexiconVolumeController = LexiconVolumeController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], LexiconVolumeController.prototype, "list", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':idOrSlug'),
    __param(0, (0, common_1.Param)('idOrSlug')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LexiconVolumeController.prototype, "get", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':idOrSlug/sources'),
    __param(0, (0, common_1.Param)('idOrSlug')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], LexiconVolumeController.prototype, "listSources", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':idOrSlug/contents'),
    __param(0, (0, common_1.Param)('idOrSlug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LexiconVolumeController.prototype, "listContents", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':idOrSlug/contents/:type'),
    __param(0, (0, common_1.Param)('idOrSlug')),
    __param(1, (0, common_1.Param)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LexiconVolumeController.prototype, "getContentByType", null);
exports.LexiconVolumeController = LexiconVolumeController = __decorate([
    (0, swagger_1.ApiTags)('lexicon (volumes, public)'),
    (0, common_1.Controller)('lexicon/volumes'),
    __metadata("design:paramtypes", [volume_service_1.VolumeService,
        lexicon_query_service_1.LexiconQueryService])
], LexiconVolumeController);
//# sourceMappingURL=lexicon-volume.controller.js.map