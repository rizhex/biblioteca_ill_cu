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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SenseEntity = void 0;
const typeorm_1 = require("typeorm");
const lexical_entry_entity_1 = require("./lexical-entry.entity");
const grammatical_category_entity_1 = require("./grammatical-category.entity");
const semantic_category_entity_1 = require("./semantic-category.entity");
const geographic_usage_entity_1 = require("./geographic-usage.entity");
const cross_reference_entity_1 = require("./cross-reference.entity");
let SenseEntity = class SenseEntity {
    id;
    entryId;
    entry;
    externalId;
    senseNumber;
    grammaticalCategoryId;
    grammaticalCategory;
    semanticCategoryId;
    semanticCategory;
    geographicUsageId;
    geographicUsage;
    definitionText;
    etymology;
    definitionHtml;
    usageNotes;
    legacyId;
    crossReferences;
    createdAt;
    updatedAt;
};
exports.SenseEntity = SenseEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SenseEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'entry_id', type: 'uuid' }),
    __metadata("design:type", String)
], SenseEntity.prototype, "entryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => lexical_entry_entity_1.LexicalEntryEntity, (e) => e.senses, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", lexical_entry_entity_1.LexicalEntryEntity)
], SenseEntity.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'external_id', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'sense_number', type: 'int' }),
    __metadata("design:type", Number)
], SenseEntity.prototype, "senseNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'grammatical_category_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "grammaticalCategoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => grammatical_category_entity_1.GrammaticalCategoryEntity, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'grammatical_category_id' }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "grammaticalCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'semantic_category_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "semanticCategoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => semantic_category_entity_1.SemanticCategoryEntity, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'semantic_category_id' }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "semanticCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'geographic_usage_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "geographicUsageId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => geographic_usage_entity_1.GeographicUsageEntity, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'geographic_usage_id' }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "geographicUsage", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'definition_text', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "definitionText", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "etymology", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'definition_html', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "definitionHtml", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'usage_notes', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "usageNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'legacy_id', type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], SenseEntity.prototype, "legacyId", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => cross_reference_entity_1.CrossReferenceEntity, (c) => c.sense),
    __metadata("design:type", Array)
], SenseEntity.prototype, "crossReferences", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], SenseEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], SenseEntity.prototype, "updatedAt", void 0);
exports.SenseEntity = SenseEntity = __decorate([
    (0, typeorm_1.Entity)('senses'),
    (0, typeorm_1.Index)('idx_senses_entry', ['entryId'])
], SenseEntity);
//# sourceMappingURL=sense.entity.js.map