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
exports.LexicalEntryEntity = void 0;
const typeorm_1 = require("typeorm");
const dictionary_source_entity_1 = require("./dictionary-source.entity");
const headword_entity_1 = require("./headword.entity");
const sense_entity_1 = require("./sense.entity");
let LexicalEntryEntity = class LexicalEntryEntity {
    id;
    sourceId;
    source;
    externalId;
    parentId;
    parent;
    children;
    sortOrder;
    infoText;
    rawXml;
    manuallyEdited;
    legacyId;
    headwords;
    senses;
    createdAt;
    updatedAt;
};
exports.LexicalEntryEntity = LexicalEntryEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LexicalEntryEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'source_id', type: 'uuid' }),
    __metadata("design:type", String)
], LexicalEntryEntity.prototype, "sourceId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => dictionary_source_entity_1.DictionarySourceEntity, (s) => s.entries, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'source_id' }),
    __metadata("design:type", dictionary_source_entity_1.DictionarySourceEntity)
], LexicalEntryEntity.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'external_id', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'parent_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "parentId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LexicalEntryEntity, (e) => e.children, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'parent_id' }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "parent", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => LexicalEntryEntity, (e) => e.parent),
    __metadata("design:type", Array)
], LexicalEntryEntity.prototype, "children", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'sort_order', type: 'int' }),
    __metadata("design:type", Number)
], LexicalEntryEntity.prototype, "sortOrder", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'info_text', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "infoText", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'raw_xml', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "rawXml", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'manually_edited', type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LexicalEntryEntity.prototype, "manuallyEdited", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'legacy_id', type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], LexicalEntryEntity.prototype, "legacyId", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => headword_entity_1.HeadwordEntity, (h) => h.entry),
    __metadata("design:type", Array)
], LexicalEntryEntity.prototype, "headwords", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => sense_entity_1.SenseEntity, (s) => s.entry),
    __metadata("design:type", Array)
], LexicalEntryEntity.prototype, "senses", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], LexicalEntryEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], LexicalEntryEntity.prototype, "updatedAt", void 0);
exports.LexicalEntryEntity = LexicalEntryEntity = __decorate([
    (0, typeorm_1.Entity)('lexical_entries'),
    (0, typeorm_1.Index)('uq_lexical_entries_source_external', ['sourceId', 'externalId'], { unique: true }),
    (0, typeorm_1.Index)('idx_lexical_entries_parent', ['parentId'])
], LexicalEntryEntity);
//# sourceMappingURL=lexical-entry.entity.js.map