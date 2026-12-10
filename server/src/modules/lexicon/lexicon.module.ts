import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from './infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from './infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from './infrastructure/persistence/typeorm/entities/sense.entity';
import { GrammaticalCategoryEntity } from './infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from './infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from './infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CrossReferenceEntity } from './infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { UserEntity } from '../auth/infrastructure/persistence/typeorm/entities/user.entity';
import { XdxfParserService } from './infrastructure/parsing/xdxf-parser.service';
import { LexiconImportService } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconPdfService } from './application/services/lexicon-pdf.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { LexiconExportService } from './application/services/lexicon-export.service';
import { CatalogService } from './application/services/catalog.service';
import { AssignedToGuard } from '../auth/infrastructure/guards/assigned-to.guard';
import { LexiconController } from './lexicon.controller';
import { LexiconEditorController } from './lexicon-editor.controller';
import { LexiconAdminController } from './lexicon-admin.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DictionarySourceEntity,
      LexicalEntryEntity,
      HeadwordEntity,
      SenseEntity,
      GrammaticalCategoryEntity,
      SemanticCategoryEntity,
      GeographicUsageEntity,
      CrossReferenceEntity,
      UserEntity,
    ]),
  ],
  controllers: [LexiconController, LexiconEditorController, LexiconAdminController],
  providers: [
    XdxfParserService,
    LexiconImportService,
    LexiconQueryService,
    LexiconPdfService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
    CatalogService,
    AssignedToGuard,
  ],
  exports: [
    LexiconImportService,
    LexiconQueryService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
  ],
})
export class LexiconModule {}
