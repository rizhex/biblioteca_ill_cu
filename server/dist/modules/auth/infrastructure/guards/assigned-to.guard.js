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
exports.AssignedToGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const assigned_to_decorator_1 = require("../decorators/assigned-to.decorator");
const user_model_1 = require("../persistence/typeorm/entities/user.model");
const dictionary_source_entity_1 = require("../../../lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity");
let AssignedToGuard = class AssignedToGuard {
    reflector;
    dataSource;
    sourcesRepo;
    constructor(reflector, dataSource, sourcesRepo) {
        this.reflector = reflector;
        this.dataSource = dataSource;
        this.sourcesRepo = sourcesRepo;
    }
    async canActivate(context) {
        const meta = this.reflector.get(assigned_to_decorator_1.ASSIGNED_TO_KEY, context.getHandler());
        if (!meta)
            return true;
        const req = context.switchToHttp().getRequest();
        const user = req.user;
        if (!user)
            throw new common_1.ForbiddenException('No autenticado');
        if (user.role === user_model_1.UserRole.Admin)
            return true;
        const id = req.params?.[meta.paramName];
        if (!id)
            throw new common_1.ForbiddenException(`Falta el parámetro "${meta.paramName}" en la ruta`);
        const sourceId = await this.resolveSourceId(meta.kind, id);
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        if (source.assignedEditorId !== user.sub) {
            throw new common_1.ForbiddenException('No tienes acceso a este diccionario');
        }
        return true;
    }
    async resolveSourceId(kind, id) {
        if (kind === 'source')
            return id;
        const query = {
            entry: `SELECT source_id FROM lexical_entries WHERE id = $1`,
            sense: `SELECT e.source_id FROM senses s
              JOIN lexical_entries e ON e.id = s.entry_id WHERE s.id = $1`,
            headword: `SELECT e.source_id FROM headwords h
                 JOIN lexical_entries e ON e.id = h.entry_id WHERE h.id = $1`,
            crossReference: `SELECT e.source_id FROM cross_references c
                       JOIN senses s ON s.id = c.sense_id
                       JOIN lexical_entries e ON e.id = s.entry_id
                       WHERE c.id = $1`,
        }[kind];
        if (!query) {
            throw new common_1.ForbiddenException(`Tipo de recurso desconocido: ${kind}`);
        }
        const rows = await this.dataSource.query(query, [id]);
        if (!rows[0]?.source_id) {
            throw new common_1.NotFoundException(`Recurso ${kind}/${id} no encontrado`);
        }
        return rows[0].source_id;
    }
};
exports.AssignedToGuard = AssignedToGuard;
exports.AssignedToGuard = AssignedToGuard = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, typeorm_1.InjectRepository)(dictionary_source_entity_1.DictionarySourceEntity)),
    __metadata("design:paramtypes", [core_1.Reflector,
        typeorm_2.DataSource,
        typeorm_2.Repository])
], AssignedToGuard);
//# sourceMappingURL=assigned-to.guard.js.map