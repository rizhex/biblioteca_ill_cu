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
exports.LexiconAdminService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const dictionary_source_entity_1 = require("../../infrastructure/persistence/typeorm/entities/dictionary-source.entity");
const user_entity_1 = require("../../../auth/infrastructure/persistence/typeorm/entities/user.entity");
const user_model_1 = require("../../../auth/infrastructure/persistence/typeorm/entities/user.model");
let LexiconAdminService = class LexiconAdminService {
    sourcesRepo;
    usersRepo;
    constructor(sourcesRepo, usersRepo) {
        this.sourcesRepo = sourcesRepo;
        this.usersRepo = usersRepo;
    }
    async assignEditor(sourceId, userId) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        const user = await this.usersRepo.findOne({ where: { id: userId } });
        if (!user)
            throw new common_1.NotFoundException(`User ${userId} no encontrado`);
        if (user.role !== user_model_1.UserRole.Editor) {
            throw new common_1.BadRequestException('Solo se puede asignar usuarios con rol "editor"');
        }
        if (!user.isActive)
            throw new common_1.BadRequestException('El usuario está desactivado');
        source.assignedEditorId = userId;
        await this.sourcesRepo.save(source);
        return {
            sourceId,
            assignedEditor: { id: user.id, email: user.email },
        };
    }
    async unassignEditor(sourceId) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        source.assignedEditorId = null;
        await this.sourcesRepo.save(source);
        return { sourceId, assignedEditor: null };
    }
    async myAssignments(userId) {
        return this.sourcesRepo.find({
            where: { assignedEditorId: userId },
            order: { createdAt: 'DESC' },
        });
    }
    async setSourcePublished(sourceId, isPublished) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        source.isPublished = isPublished;
        await this.sourcesRepo.save(source);
        return { sourceId, isPublished };
    }
};
exports.LexiconAdminService = LexiconAdminService;
exports.LexiconAdminService = LexiconAdminService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(dictionary_source_entity_1.DictionarySourceEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.UserEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], LexiconAdminService);
//# sourceMappingURL=lexicon-admin.service.js.map