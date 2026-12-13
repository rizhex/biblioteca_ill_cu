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
exports.GrammaticalCategoryEntity = void 0;
const typeorm_1 = require("typeorm");
let GrammaticalCategoryEntity = class GrammaticalCategoryEntity {
    id;
    code;
    label;
};
exports.GrammaticalCategoryEntity = GrammaticalCategoryEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], GrammaticalCategoryEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], GrammaticalCategoryEntity.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 150 }),
    __metadata("design:type", String)
], GrammaticalCategoryEntity.prototype, "label", void 0);
exports.GrammaticalCategoryEntity = GrammaticalCategoryEntity = __decorate([
    (0, typeorm_1.Entity)('grammatical_categories'),
    (0, typeorm_1.Index)('uq_grammatical_categories_code', ['code'], { unique: true })
], GrammaticalCategoryEntity);
//# sourceMappingURL=grammatical-category.entity.js.map