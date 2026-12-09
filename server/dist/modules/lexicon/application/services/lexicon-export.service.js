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
exports.LexiconExportService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const dictionary_source_entity_1 = require("../../infrastructure/persistence/typeorm/entities/dictionary-source.entity");
const lexical_entry_entity_1 = require("../../infrastructure/persistence/typeorm/entities/lexical-entry.entity");
const headword_entity_1 = require("../../infrastructure/persistence/typeorm/entities/headword.entity");
const sense_entity_1 = require("../../infrastructure/persistence/typeorm/entities/sense.entity");
const cross_reference_entity_1 = require("../../infrastructure/persistence/typeorm/entities/cross-reference.entity");
const grammatical_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/grammatical-category.entity");
const semantic_category_entity_1 = require("../../infrastructure/persistence/typeorm/entities/semantic-category.entity");
const geographic_usage_entity_1 = require("../../infrastructure/persistence/typeorm/entities/geographic-usage.entity");
let LexiconExportService = class LexiconExportService {
    dataSource;
    sourcesRepo;
    entriesRepo;
    headwordsRepo;
    sensesRepo;
    refsRepo;
    gramRepo;
    semRepo;
    geoRepo;
    constructor(dataSource, sourcesRepo, entriesRepo, headwordsRepo, sensesRepo, refsRepo, gramRepo, semRepo, geoRepo) {
        this.dataSource = dataSource;
        this.sourcesRepo = sourcesRepo;
        this.entriesRepo = entriesRepo;
        this.headwordsRepo = headwordsRepo;
        this.sensesRepo = sensesRepo;
        this.refsRepo = refsRepo;
        this.gramRepo = gramRepo;
        this.semRepo = semRepo;
        this.geoRepo = geoRepo;
    }
    async exportSource(sourceId) {
        const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        const topLevel = await this.entriesRepo.find({
            where: { sourceId, parentId: (0, typeorm_2.IsNull)() },
            order: { sortOrder: 'ASC' },
        });
        const entriesXml = [];
        for (const entry of topLevel) {
            if (await this.needsRegeneration(entry.id)) {
                entriesXml.push(await this.regenerateTree(entry.id));
            }
            else if (entry.rawXml) {
                entriesXml.push(entry.rawXml);
            }
            else {
                entriesXml.push(await this.regenerateTree(entry.id));
            }
        }
        const metaXml = this.buildMetaXml(source);
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
            `<xdxf>\n` +
            `${metaXml}\n` +
            `<lexicon>\n` +
            entriesXml.join('\n') +
            `\n</lexicon>\n</xdxf>\n`;
        const baseName = source.fileName?.replace(/\.xml$/i, '') ||
            (source.title ?? `source-${source.id}`).slice(0, 60).replace(/\s+/g, '_') ||
            `source-${source.id}`;
        return { filename: `${baseName}.xml`, xml };
    }
    async needsRegeneration(topLevelId) {
        const rows = await this.dataSource.query(`WITH RECURSIVE tree AS (
         SELECT id, manually_edited FROM lexical_entries WHERE id = $1
         UNION ALL
         SELECT e.id, e.manually_edited
           FROM lexical_entries e
           JOIN tree t ON e.parent_id = t.id
       )
       SELECT COUNT(*)::text AS count FROM tree WHERE manually_edited = true`, [topLevelId]);
        return Number(rows[0]?.count ?? '0') > 0;
    }
    async regenerateTree(entryId) {
        const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
        if (!entry)
            throw new common_1.NotFoundException(`Entry ${entryId} no encontrada durante export`);
        const headwords = await this.headwordsRepo.find({
            where: { entryId },
            order: { position: 'ASC' },
        });
        const senses = await this.sensesRepo.find({
            where: { entryId },
            order: { senseNumber: 'ASC' },
        });
        const children = await this.entriesRepo.find({
            where: { parentId: entryId },
            order: { sortOrder: 'ASC' },
        });
        const parts = [];
        const extId = entry.externalId ?? `local-${entry.id.slice(0, 8)}`;
        parts.push(`<ar id="${this.escAttr(extId)}">`);
        for (const hw of headwords) {
            const regAttr = hw.regForm ? ` reg="${this.escAttr(hw.regForm)}"` : '';
            parts.push(`<k${regAttr}>${this.escText(hw.displayForm)}</k>`);
        }
        if (entry.infoText) {
            parts.push(`<info>${this.escText(entry.infoText)}</info>`);
        }
        for (const sense of senses) {
            parts.push(await this.buildSenseXml(sense));
        }
        for (const child of children) {
            parts.push(await this.regenerateTree(child.id));
        }
        parts.push(`</ar>`);
        return parts.join('');
    }
    async buildSenseXml(sense) {
        const gram = sense.grammaticalCategoryId
            ? await this.gramRepo.findOne({ where: { id: sense.grammaticalCategoryId } })
            : null;
        const sem = sense.semanticCategoryId
            ? await this.semRepo.findOne({ where: { id: sense.semanticCategoryId } })
            : null;
        const geo = sense.geographicUsageId
            ? await this.geoRepo.findOne({ where: { id: sense.geographicUsageId } })
            : null;
        const defId = sense.externalId ? ` id="${this.escAttr(sense.externalId)}"` : '';
        const parts = [];
        parts.push(`<def${defId} n="${sense.senseNumber}">`);
        if (gram)
            parts.push(`<gr val="${this.escAttr(gram.code)}"/>`);
        if (sem)
            parts.push(`<categ val="${this.escAttr(sem.code)}"/>`);
        if (geo)
            parts.push(`<geo val="${this.escAttr(geo.code)}"/>`);
        if (sense.definitionText) {
            const refs = await this.refsRepo.find({ where: { senseId: sense.id } });
            const text = this.wrapKrefs(sense.definitionText, refs.map((r) => r.targetText));
            parts.push(`<deftext>${text}</deftext>`);
        }
        parts.push(`</def>`);
        return parts.join('');
    }
    wrapKrefs(text, targets) {
        let result = this.escText(text);
        for (const t of targets) {
            const escaped = this.escText(t);
            const idx = result.indexOf(escaped);
            if (idx >= 0) {
                result =
                    result.slice(0, idx) +
                        `<kref>${escaped}</kref>` +
                        result.slice(idx + escaped.length);
            }
            else {
                result += ` <kref>${escaped}</kref>`;
            }
        }
        return result;
    }
    buildMetaXml(source) {
        const lines = ['<meta_info>'];
        const push = (tag, value) => {
            if (value)
                lines.push(`  <${tag}>${this.escText(value)}</${tag}>`);
        };
        push('title', source.title);
        push('full_title', source.fullTitle);
        if (source.originalDateCent) {
            lines.push(`  <original_date cent="${this.escAttr(source.originalDateCent)}"/>`);
        }
        push('publishing_place', source.publishingPlace);
        push('publisher', source.publisher);
        push('publishing_date', source.publishingDate);
        push('dict_edition', source.dictEdition);
        push('dict_src_url', source.dictSrcUrl);
        if (source.geoIso)
            lines.push(`  <geo iso="${this.escAttr(source.geoIso)}"/>`);
        push('remarks', source.remarks);
        push('project_name', source.projectName);
        push('transcription_author', source.transcriptionAuthor);
        push('transcription_date', source.transcriptionDate);
        push('revision_author', source.revisionAuthor);
        push('revision_date', source.revisionDate);
        push('description', source.description);
        lines.push('</meta_info>');
        return lines.join('\n');
    }
    escText(s) {
        return s
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }
    escAttr(s) {
        return this.escText(s)
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
};
exports.LexiconExportService = LexiconExportService;
exports.LexiconExportService = LexiconExportService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(dictionary_source_entity_1.DictionarySourceEntity)),
    __param(2, (0, typeorm_1.InjectRepository)(lexical_entry_entity_1.LexicalEntryEntity)),
    __param(3, (0, typeorm_1.InjectRepository)(headword_entity_1.HeadwordEntity)),
    __param(4, (0, typeorm_1.InjectRepository)(sense_entity_1.SenseEntity)),
    __param(5, (0, typeorm_1.InjectRepository)(cross_reference_entity_1.CrossReferenceEntity)),
    __param(6, (0, typeorm_1.InjectRepository)(grammatical_category_entity_1.GrammaticalCategoryEntity)),
    __param(7, (0, typeorm_1.InjectRepository)(semantic_category_entity_1.SemanticCategoryEntity)),
    __param(8, (0, typeorm_1.InjectRepository)(geographic_usage_entity_1.GeographicUsageEntity)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], LexiconExportService);
//# sourceMappingURL=lexicon-export.service.js.map