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
exports.HeadwordEntity = void 0;
const typeorm_1 = require("typeorm");
const lexical_entry_entity_1 = require("./lexical-entry.entity");
let HeadwordEntity = class HeadwordEntity {
    id;
    entryId;
    entry;
    regForm;
    displayForm;
    position;
    createdAt;
    updatedAt;
};
exports.HeadwordEntity = HeadwordEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], HeadwordEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'entry_id', type: 'uuid' }),
    __metadata("design:type", String)
], HeadwordEntity.prototype, "entryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => lexical_entry_entity_1.LexicalEntryEntity, (e) => e.headwords, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", lexical_entry_entity_1.LexicalEntryEntity)
], HeadwordEntity.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'reg_form', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], HeadwordEntity.prototype, "regForm", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'display_form', type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], HeadwordEntity.prototype, "displayForm", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], HeadwordEntity.prototype, "position", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], HeadwordEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], HeadwordEntity.prototype, "updatedAt", void 0);
exports.HeadwordEntity = HeadwordEntity = __decorate([
    (0, typeorm_1.Entity)('headwords'),
    (0, typeorm_1.Index)('idx_headwords_entry', ['entryId']),
    (0, typeorm_1.Index)('idx_headwords_display', ['displayForm']),
    (0, typeorm_1.Index)('idx_headwords_display_trgm', { synchronize: false })
], HeadwordEntity);
//# sourceMappingURL=headword.entity.js.map