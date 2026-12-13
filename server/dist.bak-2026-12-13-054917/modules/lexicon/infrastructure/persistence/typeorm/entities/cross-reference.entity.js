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
exports.CrossReferenceEntity = void 0;
const typeorm_1 = require("typeorm");
const sense_entity_1 = require("./sense.entity");
const headword_entity_1 = require("./headword.entity");
let CrossReferenceEntity = class CrossReferenceEntity {
    id;
    senseId;
    sense;
    targetText;
    targetHeadwordId;
    targetHeadword;
    createdAt;
};
exports.CrossReferenceEntity = CrossReferenceEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], CrossReferenceEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'sense_id', type: 'uuid' }),
    __metadata("design:type", String)
], CrossReferenceEntity.prototype, "senseId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => sense_entity_1.SenseEntity, (s) => s.crossReferences, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'sense_id' }),
    __metadata("design:type", sense_entity_1.SenseEntity)
], CrossReferenceEntity.prototype, "sense", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'target_text', type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], CrossReferenceEntity.prototype, "targetText", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'target_headword_id', type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], CrossReferenceEntity.prototype, "targetHeadwordId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => headword_entity_1.HeadwordEntity, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'target_headword_id' }),
    __metadata("design:type", Object)
], CrossReferenceEntity.prototype, "targetHeadword", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], CrossReferenceEntity.prototype, "createdAt", void 0);
exports.CrossReferenceEntity = CrossReferenceEntity = __decorate([
    (0, typeorm_1.Entity)('cross_references'),
    (0, typeorm_1.Index)('idx_cross_references_sense', ['senseId']),
    (0, typeorm_1.Index)('idx_cross_references_target', ['targetHeadwordId'])
], CrossReferenceEntity);
//# sourceMappingURL=cross-reference.entity.js.map