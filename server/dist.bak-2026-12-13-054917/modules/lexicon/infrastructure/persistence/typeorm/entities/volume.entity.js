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
exports.VolumeEntity = void 0;
const typeorm_1 = require("typeorm");
const dictionary_source_entity_1 = require("./dictionary-source.entity");
let VolumeEntity = class VolumeEntity {
    id;
    title;
    slug;
    description;
    methodology;
    sortOrder;
    sources;
    createdAt;
    updatedAt;
};
exports.VolumeEntity = VolumeEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], VolumeEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], VolumeEntity.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], VolumeEntity.prototype, "slug", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], VolumeEntity.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], VolumeEntity.prototype, "methodology", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'sort_order', type: 'int', default: 0 }),
    __metadata("design:type", Number)
], VolumeEntity.prototype, "sortOrder", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => dictionary_source_entity_1.DictionarySourceEntity, (s) => s.volume),
    __metadata("design:type", Array)
], VolumeEntity.prototype, "sources", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], VolumeEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], VolumeEntity.prototype, "updatedAt", void 0);
exports.VolumeEntity = VolumeEntity = __decorate([
    (0, typeorm_1.Entity)('volumes'),
    (0, typeorm_1.Index)('uq_volumes_slug', ['slug'], { unique: true })
], VolumeEntity);
//# sourceMappingURL=volume.entity.js.map