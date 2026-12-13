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
exports.LexiconWriteService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const lexical_entry_entity_1 = require("../../infrastructure/persistence/typeorm/entities/lexical-entry.entity");
const headword_entity_1 = require("../../infrastructure/persistence/typeorm/entities/headword.entity");
const sense_entity_1 = require("../../infrastructure/persistence/typeorm/entities/sense.entity");
const cross_reference_entity_1 = require("../../infrastructure/persistence/typeorm/entities/cross-reference.entity");
const dictionary_source_entity_1 = require("../../infrastructure/persistence/typeorm/entities/dictionary-source.entity");
const catalog_service_1 = require("./catalog.service");
let LexiconWriteService = class LexiconWriteService {
    sourcesRepo;
    entriesRepo;
    headwordsRepo;
    sensesRepo;
    refsRepo;
    catalogs;
    constructor(sourcesRepo, entriesRepo, headwordsRepo, sensesRepo, refsRepo, catalogs) {
        this.sourcesRepo = sourcesRepo;
        this.entriesRepo = entriesRepo;
        this.headwordsRepo = headwordsRepo;
        this.sensesRepo = sensesRepo;
        this.refsRepo = refsRepo;
        this.catalogs = catalogs;
    }
    async updateSource(sourceId, dto) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        if (dto.title !== undefined)
            source.title = dto.title;
        if (dto.fullTitle !== undefined)
            source.fullTitle = dto.fullTitle;
        if (dto.publisher !== undefined)
            source.publisher = dto.publisher;
        if (dto.publishingPlace !== undefined)
            source.publishingPlace = dto.publishingPlace;
        if (dto.publishingDate !== undefined)
            source.publishingDate = dto.publishingDate;
        if (dto.remarks !== undefined)
            source.remarks = dto.remarks;
        if (dto.description !== undefined)
            source.description = dto.description;
        if (dto.volumeId !== undefined)
            source.volumeId = dto.volumeId;
        return this.sourcesRepo.save(source);
    }
    async deleteSource(sourceId) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        await this.sourcesRepo.remove(source);
    }
    async createEntry(sourceId, dto) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        if (dto.parentId) {
            const parent = await this.entriesRepo.findOne({ where: { id: dto.parentId } });
            if (!parent)
                throw new common_1.BadRequestException(`Parent ${dto.parentId} no existe`);
            if (parent.sourceId !== sourceId) {
                throw new common_1.BadRequestException('El parent pertenece a otro diccionario');
            }
        }
        const nextOrder = await this.nextSortOrder(sourceId);
        const entry = await this.entriesRepo.save(this.entriesRepo.create({
            sourceId,
            externalId: null,
            parentId: dto.parentId ?? null,
            sortOrder: nextOrder,
            infoText: dto.infoText ?? null,
            rawXml: null,
            manuallyEdited: true,
        }));
        await this.headwordsRepo.save(this.headwordsRepo.create({
            entryId: entry.id,
            displayForm: dto.headword.trim(),
            regForm: dto.regForm?.trim() || null,
            position: 0,
        }));
        if (dto.senses?.length) {
            for (const s of dto.senses) {
                await this.createSenseInternal(entry.id, s);
            }
        }
        return entry;
    }
    async updateEntry(entryId, dto) {
        const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
        if (!entry)
            throw new common_1.NotFoundException(`Entry ${entryId} no encontrada`);
        if (dto.infoText !== undefined)
            entry.infoText = dto.infoText;
        entry.manuallyEdited = true;
        return this.entriesRepo.save(entry);
    }
    async deleteEntry(entryId) {
        const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
        if (!entry)
            throw new common_1.NotFoundException(`Entry ${entryId} no encontrada`);
        await this.deleteEntryRecursive(entryId);
    }
    async deleteEntryRecursive(entryId) {
        const children = await this.entriesRepo.find({ where: { parentId: entryId } });
        for (const child of children) {
            await this.deleteEntryRecursive(child.id);
        }
        await this.entriesRepo.delete(entryId);
    }
    async createHeadword(entryId, dto) {
        const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
        if (!entry)
            throw new common_1.NotFoundException(`Entry ${entryId} no encontrada`);
        const position = dto.position ??
            ((await this.headwordsRepo.maximum('position', { entryId })) ?? -1) + 1;
        const hw = await this.headwordsRepo.save(this.headwordsRepo.create({
            entryId,
            displayForm: dto.displayForm.trim(),
            regForm: dto.regForm?.trim() || null,
            position,
        }));
        await this.markEdited(entryId);
        return hw;
    }
    async updateHeadword(headwordId, dto) {
        const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
        if (!hw)
            throw new common_1.NotFoundException(`Headword ${headwordId} no encontrado`);
        if (dto.displayForm !== undefined)
            hw.displayForm = dto.displayForm.trim();
        if (dto.regForm !== undefined)
            hw.regForm = dto.regForm?.trim() || null;
        if (dto.position !== undefined)
            hw.position = dto.position;
        const saved = await this.headwordsRepo.save(hw);
        await this.markEdited(hw.entryId);
        return saved;
    }
    async deleteHeadword(headwordId) {
        const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
        if (!hw)
            throw new common_1.NotFoundException(`Headword ${headwordId} no encontrado`);
        await this.headwordsRepo.delete(headwordId);
        await this.markEdited(hw.entryId);
    }
    async createSense(entryId, dto) {
        const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
        if (!entry)
            throw new common_1.NotFoundException(`Entry ${entryId} no encontrada`);
        const sense = await this.createSenseInternal(entryId, dto);
        await this.markEdited(entryId);
        return sense;
    }
    async createSenseInternal(entryId, dto) {
        const gram = await this.catalogs.upsertGrammatical(dto.grammaticalCategory ?? null);
        const sem = await this.catalogs.upsertSemantic(dto.semanticCategory ?? null);
        const geo = await this.catalogs.upsertGeographic(dto.geographicUsage ?? null);
        const sense = await this.sensesRepo.save(this.sensesRepo.create({
            entryId,
            externalId: null,
            senseNumber: dto.senseNumber,
            grammaticalCategoryId: gram,
            semanticCategoryId: sem,
            geographicUsageId: geo,
            definitionText: dto.definitionText ?? null,
            etymology: dto.etymology ?? null,
        }));
        if (dto.crossReferences?.length) {
            for (const target of dto.crossReferences) {
                await this.refsRepo.save(this.refsRepo.create({
                    senseId: sense.id,
                    targetText: target.trim(),
                    targetHeadwordId: null,
                }));
            }
        }
        return sense;
    }
    async updateSense(senseId, dto) {
        const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
        if (!sense)
            throw new common_1.NotFoundException(`Sense ${senseId} no encontrado`);
        if (dto.senseNumber !== undefined)
            sense.senseNumber = dto.senseNumber;
        if (dto.grammaticalCategory !== undefined) {
            sense.grammaticalCategoryId = dto.grammaticalCategory
                ? await this.catalogs.upsertGrammatical(dto.grammaticalCategory)
                : null;
        }
        if (dto.semanticCategory !== undefined) {
            sense.semanticCategoryId = dto.semanticCategory
                ? await this.catalogs.upsertSemantic(dto.semanticCategory)
                : null;
        }
        if (dto.geographicUsage !== undefined) {
            sense.geographicUsageId = dto.geographicUsage
                ? await this.catalogs.upsertGeographic(dto.geographicUsage)
                : null;
        }
        if (dto.definitionText !== undefined)
            sense.definitionText = dto.definitionText;
        if (dto.etymology !== undefined)
            sense.etymology = dto.etymology;
        const saved = await this.sensesRepo.save(sense);
        await this.markEdited(sense.entryId);
        return saved;
    }
    async deleteSense(senseId) {
        const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
        if (!sense)
            throw new common_1.NotFoundException(`Sense ${senseId} no encontrado`);
        await this.sensesRepo.delete(senseId);
        await this.markEdited(sense.entryId);
    }
    async createCrossReference(senseId, dto) {
        const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
        if (!sense)
            throw new common_1.NotFoundException(`Sense ${senseId} no encontrado`);
        const ref = await this.refsRepo.save(this.refsRepo.create({
            senseId,
            targetText: dto.targetText.trim(),
            targetHeadwordId: null,
        }));
        await this.markEdited(sense.entryId);
        return ref;
    }
    async deleteCrossReference(refId) {
        const ref = await this.refsRepo.findOne({ where: { id: refId } });
        if (!ref)
            throw new common_1.NotFoundException(`CrossReference ${refId} no encontrada`);
        const sense = await this.sensesRepo.findOne({ where: { id: ref.senseId } });
        await this.refsRepo.delete(refId);
        if (sense)
            await this.markEdited(sense.entryId);
    }
    async markEdited(entryId) {
        await this.entriesRepo.update(entryId, { manuallyEdited: true });
    }
    async nextSortOrder(sourceId) {
        const max = await this.entriesRepo.maximum('sortOrder', { sourceId });
        return (max ?? -1) + 1;
    }
};
exports.LexiconWriteService = LexiconWriteService;
exports.LexiconWriteService = LexiconWriteService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(dictionary_source_entity_1.DictionarySourceEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(lexical_entry_entity_1.LexicalEntryEntity)),
    __param(2, (0, typeorm_1.InjectRepository)(headword_entity_1.HeadwordEntity)),
    __param(3, (0, typeorm_1.InjectRepository)(sense_entity_1.SenseEntity)),
    __param(4, (0, typeorm_1.InjectRepository)(cross_reference_entity_1.CrossReferenceEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        catalog_service_1.CatalogService])
], LexiconWriteService);
//# sourceMappingURL=lexicon-write.service.js.map