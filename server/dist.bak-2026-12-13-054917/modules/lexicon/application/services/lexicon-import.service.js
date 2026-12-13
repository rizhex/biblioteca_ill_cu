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
var LexiconImportService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LexiconImportService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const xdxf_parser_service_1 = require("../../infrastructure/parsing/xdxf-parser.service");
const dictionary_source_entity_1 = require("../../infrastructure/persistence/typeorm/entities/dictionary-source.entity");
const volume_entity_1 = require("../../infrastructure/persistence/typeorm/entities/volume.entity");
const lexical_entry_entity_1 = require("../../infrastructure/persistence/typeorm/entities/lexical-entry.entity");
const headword_entity_1 = require("../../infrastructure/persistence/typeorm/entities/headword.entity");
const sense_entity_1 = require("../../infrastructure/persistence/typeorm/entities/sense.entity");
const grammatical_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/grammatical-category.entity");
const semantic_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/semantic-category.entity");
const geographic_usage_entity_1 = require("../../infrastructure/persistence/typeorm/entities/geographic-usage.entity");
const cross_reference_entity_1 = require("../../infrastructure/persistence/typeorm/entities/cross-reference.entity");
let LexiconImportService = LexiconImportService_1 = class LexiconImportService {
    dataSource;
    parser;
    logger = new common_1.Logger(LexiconImportService_1.name);
    constructor(dataSource, parser) {
        this.dataSource = dataSource;
        this.parser = parser;
    }
    async importXml(xmlContent, fileName, volumeId) {
        const started = Date.now();
        const parsed = this.parser.parse(xmlContent, fileName);
        this.logger.log(`Parseadas ${parsed.entries.length} entradas de "${fileName}"`);
        return this.dataSource.transaction(async (manager) => {
            if (volumeId) {
                const v = await manager.findOne(volume_entity_1.VolumeEntity, { where: { id: volumeId } });
                if (!v)
                    throw new common_1.BadRequestException(`Volumen ${volumeId} no existe`);
            }
            const source = await this.upsertSource(manager, parsed.source, volumeId ?? null);
            const idByExternal = new Map();
            let created = 0, updated = 0, skipped = 0;
            let headwords = 0, senses = 0, refs = 0;
            for (const pe of this.topologicalOrder(parsed.entries)) {
                const parentId = pe.parentExternalId
                    ? idByExternal.get(pe.parentExternalId) ?? null
                    : null;
                const existing = await manager.findOne(lexical_entry_entity_1.LexicalEntryEntity, {
                    where: { sourceId: source.id, externalId: pe.externalId },
                });
                if (existing?.manuallyEdited) {
                    idByExternal.set(pe.externalId, existing.id);
                    skipped++;
                    continue;
                }
                let entry;
                if (existing) {
                    await manager.delete(sense_entity_1.SenseEntity, { entryId: existing.id });
                    await manager.delete(headword_entity_1.HeadwordEntity, { entryId: existing.id });
                    existing.parentId = parentId;
                    existing.sortOrder = pe.sortOrder;
                    existing.infoText = pe.infoText;
                    existing.rawXml = pe.rawXml;
                    entry = await manager.save(existing);
                    updated++;
                }
                else {
                    entry = await manager.save(manager.create(lexical_entry_entity_1.LexicalEntryEntity, {
                        sourceId: source.id,
                        externalId: pe.externalId,
                        parentId,
                        sortOrder: pe.sortOrder,
                        infoText: pe.infoText,
                        rawXml: pe.rawXml,
                        manuallyEdited: false,
                    }));
                    created++;
                }
                idByExternal.set(pe.externalId, entry.id);
                for (let i = 0; i < pe.headwords.length; i++) {
                    await manager.save(manager.create(headword_entity_1.HeadwordEntity, {
                        entryId: entry.id,
                        regForm: pe.headwords[i].regForm,
                        displayForm: pe.headwords[i].displayForm,
                        position: i,
                    }));
                    headwords++;
                }
                for (const ps of pe.senses) {
                    const gram = ps.grammaticalCategory
                        ? await this.upsertCatalog(manager, grammatical_category_entity_1.GrammaticalCategoryEntity, ps.grammaticalCategory)
                        : null;
                    const sem = ps.semanticCategory
                        ? await this.upsertCatalog(manager, semantic_category_entity_1.SemanticCategoryEntity, ps.semanticCategory)
                        : null;
                    const geo = ps.geographicUsage
                        ? await this.upsertCatalog(manager, geographic_usage_entity_1.GeographicUsageEntity, ps.geographicUsage)
                        : null;
                    const sense = await manager.save(manager.create(sense_entity_1.SenseEntity, {
                        entryId: entry.id,
                        externalId: ps.externalId,
                        senseNumber: ps.senseNumber,
                        grammaticalCategoryId: gram?.id ?? null,
                        semanticCategoryId: sem?.id ?? null,
                        geographicUsageId: geo?.id ?? null,
                        definitionText: ps.definitionText,
                        etymology: ps.etymology,
                    }));
                    senses++;
                    for (const target of ps.crossReferences) {
                        await manager.save(manager.create(cross_reference_entity_1.CrossReferenceEntity, {
                            senseId: sense.id,
                            targetText: target,
                            targetHeadwordId: null,
                        }));
                        refs++;
                    }
                }
            }
            const resolved = await this.resolveCrossReferences(manager, source.id);
            const result = {
                sourceId: source.id,
                entriesCreated: created,
                entriesUpdated: updated,
                entriesSkipped: skipped,
                headwords, senses,
                crossReferences: refs,
                crossReferencesResolved: resolved,
                durationMs: Date.now() - started,
            };
            this.logger.log(`Import completado: ${JSON.stringify(result)}`);
            return result;
        });
    }
    async upsertSource(manager, s, volumeId) {
        const existing = s.fileName
            ? await manager.findOne(dictionary_source_entity_1.DictionarySourceEntity, { where: { fileName: s.fileName } })
            : null;
        if (existing) {
            Object.assign(existing, s);
            if (volumeId)
                existing.volumeId = volumeId;
            return manager.save(existing);
        }
        return manager.save(manager.create(dictionary_source_entity_1.DictionarySourceEntity, { ...s, volumeId, isPublished: false }));
    }
    async upsertCatalog(manager, entity, code) {
        const trimmed = code.trim();
        const existing = await manager.findOne(entity, { where: { code: trimmed } });
        if (existing)
            return existing;
        return manager.save(manager.create(entity, { code: trimmed, label: trimmed }));
    }
    topologicalOrder(entries) {
        const result = [];
        const pending = [...entries];
        const emitted = new Set();
        while (pending.length > 0) {
            const before = pending.length;
            for (let i = pending.length - 1; i >= 0; i--) {
                const e = pending[i];
                if (e.parentExternalId === null || emitted.has(e.parentExternalId)) {
                    result.push(e);
                    emitted.add(e.externalId);
                    pending.splice(i, 1);
                }
            }
            if (pending.length === before) {
                result.push(...pending);
                break;
            }
        }
        return result;
    }
    async resolveCrossReferences(manager, sourceId) {
        const unresolved = await manager.query(`SELECT cr.id, cr.target_text
         FROM cross_references cr
         JOIN senses s ON s.id = cr.sense_id
         JOIN lexical_entries e ON e.id = s.entry_id
        WHERE e.source_id = $1 AND cr.target_headword_id IS NULL`, [sourceId]);
        if (unresolved.length === 0)
            return 0;
        const headwords = await manager.query(`SELECT h.id, h.display_form
         FROM headwords h JOIN lexical_entries e ON e.id = h.entry_id
        WHERE e.source_id = $1`, [sourceId]);
        const byLower = new Map();
        for (const h of headwords) {
            const key = h.display_form.toLowerCase();
            if (!byLower.has(key))
                byLower.set(key, h.id);
        }
        let resolved = 0;
        for (const cr of unresolved) {
            const targetId = byLower.get(cr.target_text.toLowerCase());
            if (targetId) {
                await manager.update(cross_reference_entity_1.CrossReferenceEntity, cr.id, { targetHeadwordId: targetId });
                resolved++;
            }
        }
        return resolved;
    }
};
exports.LexiconImportService = LexiconImportService;
exports.LexiconImportService = LexiconImportService = LexiconImportService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        xdxf_parser_service_1.XdxfParserService])
], LexiconImportService);
//# sourceMappingURL=lexicon-import.service.js.map