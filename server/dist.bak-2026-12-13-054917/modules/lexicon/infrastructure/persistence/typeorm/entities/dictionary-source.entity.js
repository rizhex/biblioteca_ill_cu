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
exports.DictionarySourceEntity = void 0;
const typeorm_1 = require("typeorm");
const lexical_entry_entity_1 = require("./lexical-entry.entity");
const user_entity_1 = require("../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity");
const volume_entity_1 = require("./volume.entity");
let DictionarySourceEntity = class DictionarySourceEntity {
    id;
    title;
    fullTitle;
    originalDateCent;
    publishingPlace;
    publisher;
    publishingDate;
    dictEdition;
    dictSrcUrl;
    geoIso;
    remarks;
    projectName;
    transcriptionAuthor;
    transcriptionDate;
    revisionAuthor;
    revisionDate;
    description;
    fileName;
    externalId;
    authorName;
    assignedEditorId;
    assignedEditor;
    volumeId;
    volume;
    entries;
    isPublished;
    createdAt;
    updatedAt;
};
exports.DictionarySourceEntity = DictionarySourceEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], DictionarySourceEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "fullTitle", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'original_date_cent', type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "originalDateCent", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'publishing_place', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "publishingPlace", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "publisher", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'publishing_date', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "publishingDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'dict_edition', type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "dictEdition", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'dict_src_url', type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "dictSrcUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'geo_iso', type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "geoIso", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "remarks", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'project_name', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "projectName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'transcription_author', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "transcriptionAuthor", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'transcription_date', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "transcriptionDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'revision_author', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "revisionAuthor", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'revision_date', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "revisionDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'file_name', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'external_id', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'author_name', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "authorName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'assigned_editor_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "assignedEditorId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.UserEntity, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'assigned_editor_id' }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "assignedEditor", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'volume_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "volumeId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => volume_entity_1.VolumeEntity, (v) => v.sources, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'volume_id' }),
    __metadata("design:type", Object)
], DictionarySourceEntity.prototype, "volume", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => lexical_entry_entity_1.LexicalEntryEntity, (e) => e.source),
    __metadata("design:type", Array)
], DictionarySourceEntity.prototype, "entries", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_published', type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], DictionarySourceEntity.prototype, "isPublished", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], DictionarySourceEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], DictionarySourceEntity.prototype, "updatedAt", void 0);
exports.DictionarySourceEntity = DictionarySourceEntity = __decorate([
    (0, typeorm_1.Entity)('dictionary_sources'),
    (0, typeorm_1.Index)('idx_dictionary_sources_assigned', ['assignedEditorId']),
    (0, typeorm_1.Index)('idx_dictionary_sources_volume', ['volumeId']),
    (0, typeorm_1.Index)('uq_dictionary_sources_external', ['externalId'], { unique: true })
], DictionarySourceEntity);
//# sourceMappingURL=dictionary-source.entity.js.map