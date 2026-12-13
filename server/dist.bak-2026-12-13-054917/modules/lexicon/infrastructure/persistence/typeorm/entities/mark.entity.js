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
exports.MarkEntity = void 0;
const typeorm_1 = require("typeorm");
let MarkEntity = class MarkEntity {
    id;
    cssClass;
    name;
    styles;
    innerTag;
    groupKind;
    sortOrder;
    createdAt;
    updatedAt;
};
exports.MarkEntity = MarkEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], MarkEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'css_class', type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], MarkEntity.prototype, "cssClass", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], MarkEntity.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], MarkEntity.prototype, "styles", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'inner_tag', type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], MarkEntity.prototype, "innerTag", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'group_kind', type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], MarkEntity.prototype, "groupKind", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'sort_order', type: 'int', default: 0 }),
    __metadata("design:type", Number)
], MarkEntity.prototype, "sortOrder", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], MarkEntity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], MarkEntity.prototype, "updatedAt", void 0);
exports.MarkEntity = MarkEntity = __decorate([
    (0, typeorm_1.Entity)('marks')
], MarkEntity);
//# sourceMappingURL=mark.entity.js.map