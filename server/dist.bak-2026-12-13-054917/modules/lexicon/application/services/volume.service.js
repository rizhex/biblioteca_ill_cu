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
exports.VolumeService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const volume_entity_1 = require("../../infrastructure/persistence/typeorm/entities/volume.entity");
const volume_content_entity_1 = require("../../infrastructure/persistence/typeorm/entities/volume-content.entity");
let VolumeService = class VolumeService {
    volumesRepo;
    contentsRepo;
    constructor(volumesRepo, contentsRepo) {
        this.volumesRepo = volumesRepo;
        this.contentsRepo = contentsRepo;
    }
    async list(includeUnpublished = false) {
        const publishedFilter = includeUnpublished ? '' : 'AND ds.is_published = true';
        const rows = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id ${publishedFilter}
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       GROUP BY v.id
       ORDER BY v.sort_order ASC, v.title ASC
    `);
        return rows.map((r) => this.mapRow(r));
    }
    async getByIdOrSlug(idOrSlug, includeUnpublished = false) {
        const publishedFilter = includeUnpublished ? '' : 'AND ds.is_published = true';
        const rows = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id ${publishedFilter}
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       WHERE v.id::text = $1 OR v.slug = $1
       GROUP BY v.id
    `, [idOrSlug]);
        if (!rows[0])
            throw new common_1.NotFoundException(`Volume ${idOrSlug} no encontrado`);
        return this.mapRow(rows[0]);
    }
    async create(dto) {
        const exists = await this.volumesRepo.findOne({ where: { slug: dto.slug } });
        if (exists)
            throw new common_1.BadRequestException(`Ya existe un volumen con slug "${dto.slug}"`);
        return this.volumesRepo.save(this.volumesRepo.create({
            title: dto.title.trim(),
            slug: dto.slug.trim(),
            description: dto.description ?? null,
            methodology: dto.methodology ?? null,
            sortOrder: dto.sortOrder ?? 0,
        }));
    }
    async update(id, dto) {
        const v = await this.volumesRepo.findOne({ where: { id } });
        if (!v)
            throw new common_1.NotFoundException(`Volume ${id} no encontrado`);
        if (dto.title !== undefined)
            v.title = dto.title.trim();
        if (dto.slug !== undefined)
            v.slug = dto.slug.trim();
        if (dto.description !== undefined)
            v.description = dto.description;
        if (dto.methodology !== undefined)
            v.methodology = dto.methodology;
        if (dto.sortOrder !== undefined)
            v.sortOrder = dto.sortOrder;
        return this.volumesRepo.save(v);
    }
    async delete(id) {
        const v = await this.volumesRepo.findOne({ where: { id } });
        if (!v)
            throw new common_1.NotFoundException(`Volume ${id} no encontrado`);
        await this.volumesRepo.remove(v);
    }
    mapRow(r) {
        return {
            id: r.id, title: r.title, slug: r.slug,
            description: r.description, methodology: r.methodology,
            sortOrder: r.sortOrder,
            sourceCount: Number(r.sourceCount),
            entryCount: Number(r.entryCount),
            senseCount: Number(r.senseCount),
        };
    }
    async listContents(idOrSlug) {
        const v = await this.getByIdOrSlug(idOrSlug);
        return this.contentsRepo.find({
            where: { volumeId: v.id },
            order: { type: 'ASC', position: 'ASC' },
        });
    }
    async getContentByType(idOrSlug, type) {
        const v = await this.getByIdOrSlug(idOrSlug);
        const items = await this.contentsRepo.find({
            where: { volumeId: v.id, type },
            order: { position: 'ASC' },
        });
        if (items.length === 0) {
            throw new common_1.NotFoundException(`Contenido "${type}" no encontrado en ${idOrSlug}`);
        }
        return items;
    }
};
exports.VolumeService = VolumeService;
exports.VolumeService = VolumeService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(volume_entity_1.VolumeEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(volume_content_entity_1.VolumeContentEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], VolumeService);
//# sourceMappingURL=volume.service.js.map