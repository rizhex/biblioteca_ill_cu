import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { SourcePhotoEntity } from './infrastructure/persistence/typeorm/entities/source-photo.entity';
import { VolumeEntity } from './infrastructure/persistence/typeorm/entities/volume.entity';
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
import { LexiconVolumeController } from './lexicon-volume.controller';
import { VolumeContentEntity } from './infrastructure/persistence/typeorm/entities/volume-content.entity';
import { MarkEntity } from './infrastructure/persistence/typeorm/entities/mark.entity';
import { VolumeService } from './application/services/volume.service';
import { SourcePhotoService } from './application/services/source-photo.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DictionarySourceEntity,
      SourcePhotoEntity,
      LexicalEntryEntity,
      HeadwordEntity,
      SenseEntity,
      GrammaticalCategoryEntity,
      SemanticCategoryEntity,
      GeographicUsageEntity,
      CrossReferenceEntity,
      UserEntity,
      VolumeEntity,
      VolumeContentEntity,
      MarkEntity,
    ]),
  ],
  controllers: [LexiconController, LexiconEditorController, LexiconAdminController, LexiconVolumeController],
  providers: [
    XdxfParserService,
    LexiconImportService,
    LexiconQueryService,
    LexiconPdfService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
    CatalogService,
    VolumeService,
    SourcePhotoService,
    AssignedToGuard,
  ],
  exports: [
    LexiconImportService,
    LexiconQueryService,
    LexiconAdminService,
    LexiconWriteService,
    LexiconExportService,
    VolumeService,
  ],
})
export class LexiconModule {}
