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
exports.CatalogService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const grammatical_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/grammatical-category.entity");
const semantic_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/semantic-category.entity");
const geographic_usage_entity_1 = require("../../infrastructure/persistence/typeorm/entities/geographic-usage.entity");
let CatalogService = class CatalogService {
    gramRepo;
    semRepo;
    geoRepo;
    constructor(gramRepo, semRepo, geoRepo) {
        this.gramRepo = gramRepo;
        this.semRepo = semRepo;
        this.geoRepo = geoRepo;
    }
    async upsertGrammatical(code) {
        if (!code)
            return null;
        const trimmed = code.trim();
        if (!trimmed)
            return null;
        const existing = await this.gramRepo.findOne({ where: { code: trimmed } });
        if (existing)
            return existing.id;
        const saved = await this.gramRepo.save(this.gramRepo.create({ code: trimmed, label: trimmed }));
        return saved.id;
    }
    async upsertSemantic(code) {
        if (!code)
            return null;
        const trimmed = code.trim();
        if (!trimmed)
            return null;
        const existing = await this.semRepo.findOne({ where: { code: trimmed } });
        if (existing)
            return existing.id;
        const saved = await this.semRepo.save(this.semRepo.create({ code: trimmed, label: trimmed }));
        return saved.id;
    }
    async upsertGeographic(code) {
        if (!code)
            return null;
        const trimmed = code.trim();
        if (!trimmed)
            return null;
        const existing = await this.geoRepo.findOne({ where: { code: trimmed } });
        if (existing)
            return existing.id;
        const saved = await this.geoRepo.save(this.geoRepo.create({ code: trimmed, label: trimmed }));
        return saved.id;
    }
    async listAll() {
        const [g, s, geo] = await Promise.all([
            this.gramRepo.find({ order: { code: 'ASC' } }),
            this.semRepo.find({ order: { code: 'ASC' } }),
            this.geoRepo.find({ order: { code: 'ASC' } }),
        ]);
        const map = (r) => ({
            id: r.id,
            code: r.code,
            label: r.label,
        });
        return {
            grammatical: g.map(map),
            semantic: s.map(map),
            geographic: geo.map(map),
        };
    }
    async createSemanticCategory(code) {
        const trimmed = code.trim();
        if (!trimmed)
            throw new Error('El código no puede estar vacío');
        const existing = await this.semRepo.findOne({ where: { code: trimmed } });
        if (existing)
            return { id: existing.id, code: existing.code, label: existing.label };
        const saved = await this.semRepo.save(this.semRepo.create({ code: trimmed, label: trimmed }));
        return { id: saved.id, code: saved.code, label: saved.label };
    }
    async createGeographicUsage(code) {
        const trimmed = code.trim();
        if (!trimmed)
            throw new Error('El código no puede estar vacío');
        const existing = await this.geoRepo.findOne({ where: { code: trimmed } });
        if (existing)
            return { id: existing.id, code: existing.code, label: existing.label };
        const saved = await this.geoRepo.save(this.geoRepo.create({ code: trimmed, label: trimmed }));
        return { id: saved.id, code: saved.code, label: saved.label };
    }
};
exports.CatalogService = CatalogService;
exports.CatalogService = CatalogService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(grammatical_category_entity_1.GrammaticalCategoryEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(semantic_category_entity_1.SemanticCategoryEntity)),
    __param(2, (0, typeorm_1.InjectRepository)(geographic_usage_entity_1.GeographicUsageEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], CatalogService);
//# sourceMappingURL=catalog.service.js.map