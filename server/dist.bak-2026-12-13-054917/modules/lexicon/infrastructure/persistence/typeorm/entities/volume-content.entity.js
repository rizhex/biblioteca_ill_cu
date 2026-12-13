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
exports.VolumeContentEntity = void 0;
const typeorm_1 = require("typeorm");
const volume_entity_1 = require("./volume.entity");
let VolumeContentEntity = class VolumeContentEntity {
    id;
    volumeId;
    volume;
    type;
    title;
    content;
    position;
    createdAt;
    updatedAt;
};
exports.VolumeContentEntity = VolumeContentEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], VolumeContentEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'volume_id', type: 'uuid' }),
    __metadata("design:type", String)
], VolumeContentEntity.prototype, "volumeId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => volume_entity_1.VolumeEntity, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'volume_id' }),
    __metadata("design:type", volume_entity_1.VolumeEntity)
], VolumeContentEntity.prototype, "volume", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], VolumeContentEntity.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, nullable: true }),
    __metadata("design:type", Object)
], VolumeContentEntity.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], VolumeContentEntity.prototype, "content", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], VolumeContentEntity.prototype, "position", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], VolumeContentEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], VolumeContentEntity.prototype, "updatedAt", void 0);
exports.VolumeContentEntity = VolumeContentEntity = __decorate([
    (0, typeorm_1.Entity)('volume_contents'),
    (0, typeorm_1.Index)('idx_volume_contents_volume', ['volumeId', 'type', 'position'])
], VolumeContentEntity);
//# sourceMappingURL=volume-content.entity.js.map