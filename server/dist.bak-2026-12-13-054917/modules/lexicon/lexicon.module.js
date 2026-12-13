"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LexiconModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const dictionary_source_entity_1 = require("./infrastructure/persistence/typeorm/entities/dictionary-source.entity");
const volume_entity_1 = require("./infrastructure/persistence/typeorm/entities/volume.entity");
const lexical_entry_entity_1 = require("./infrastructure/persistence/typeorm/entities/lexical-entry.entity");
const headword_entity_1 = require("./infrastructure/persistence/typeorm/entities/headword.entity");
const sense_entity_1 = require("./infrastructure/persistence/typeorm/entities/sense.entity");
const grammatical_category_entity_1 = require("./infrastructure/persistence/typeorm/entities/grammatical-category.entity");
const semantic_category_entity_1 = require("./infrastructure/persistence/typeorm/entities/semantic-category.entity");
const geographic_usage_entity_1 = require("./infrastructure/persistence/typeorm/entities/geographic-usage.entity");
const cross_reference_entity_1 = require("./infrastructure/persistence/typeorm/entities/cross-reference.entity");
const user_entity_1 = require("../auth/infrastructure/persistence/typeorm/entities/user.entity");
const xdxf_parser_service_1 = require("./infrastructure/parsing/xdxf-parser.service");
const lexicon_import_service_1 = require("./application/services/lexicon-import.service");
const lexicon_query_service_1 = require("./application/services/lexicon-query.service");
const lexicon_pdf_service_1 = require("./application/services/lexicon-pdf.service");
const lexicon_admin_service_1 = require("./application/services/lexicon-admin.service");
const lexicon_write_service_1 = require("./application/services/lexicon-write.service");
const lexicon_export_service_1 = require("./application/services/lexicon-export.service");
const catalog_service_1 = require("./application/services/catalog.service");
const assigned_to_guard_1 = require("../auth/infrastructure/guards/assigned-to.guard");
const lexicon_controller_1 = require("./lexicon.controller");
const lexicon_editor_controller_1 = require("./lexicon-editor.controller");
const lexicon_admin_controller_1 = require("./lexicon-admin.controller");
const lexicon_volume_controller_1 = require("./lexicon-volume.controller");
const volume_content_entity_1 = require("./infrastructure/persistence/typeorm/entities/volume-content.entity");
const mark_entity_1 = require("./infrastructure/persistence/typeorm/entities/mark.entity");
const volume_service_1 = require("./application/services/volume.service");
let LexiconModule = class LexiconModule {
};
exports.LexiconModule = LexiconModule;
exports.LexiconModule = LexiconModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                dictionary_source_entity_1.DictionarySourceEntity,
                lexical_entry_entity_1.LexicalEntryEntity,
                headword_entity_1.HeadwordEntity,
                sense_entity_1.SenseEntity,
                grammatical_category_entity_1.GrammaticalCategoryEntity,
                semantic_category_entity_1.SemanticCategoryEntity,
                geographic_usage_entity_1.GeographicUsageEntity,
                cross_reference_entity_1.CrossReferenceEntity,
                user_entity_1.UserEntity,
                volume_entity_1.VolumeEntity,
                volume_content_entity_1.VolumeContentEntity,
                mark_entity_1.MarkEntity,
            ]),
        ],
        controllers: [lexicon_controller_1.LexiconController, lexicon_editor_controller_1.LexiconEditorController, lexicon_admin_controller_1.LexiconAdminController, lexicon_volume_controller_1.LexiconVolumeController],
        providers: [
            xdxf_parser_service_1.XdxfParserService,
            lexicon_import_service_1.LexiconImportService,
            lexicon_query_service_1.LexiconQueryService,
            lexicon_pdf_service_1.LexiconPdfService,
            lexicon_admin_service_1.LexiconAdminService,
            lexicon_write_service_1.LexiconWriteService,
            lexicon_export_service_1.LexiconExportService,
            catalog_service_1.CatalogService,
            volume_service_1.VolumeService,
            assigned_to_guard_1.AssignedToGuard,
        ],
        exports: [
            lexicon_import_service_1.LexiconImportService,
            lexicon_query_service_1.LexiconQueryService,
            lexicon_admin_service_1.LexiconAdminService,
            lexicon_write_service_1.LexiconWriteService,
            lexicon_export_service_1.LexiconExportService,
            volume_service_1.VolumeService,
        ],
    })
], LexiconModule);
//# sourceMappingURL=lexicon.module.js.map