import { DataSource, Repository } from 'typeorm';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from '../../infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from '../../infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from '../../infrastructure/persistence/typeorm/entities/sense.entity';
import { CrossReferenceEntity } from '../../infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';
export declare class LexiconExportService {
    private readonly dataSource;
    private readonly sourcesRepo;
    private readonly entriesRepo;
    private readonly headwordsRepo;
    private readonly sensesRepo;
    private readonly refsRepo;
    private readonly gramRepo;
    private readonly semRepo;
    private readonly geoRepo;
    constructor(dataSource: DataSource, sourcesRepo: Repository<DictionarySourceEntity>, entriesRepo: Repository<LexicalEntryEntity>, headwordsRepo: Repository<HeadwordEntity>, sensesRepo: Repository<SenseEntity>, refsRepo: Repository<CrossReferenceEntity>, gramRepo: Repository<GrammaticalCategoryEntity>, semRepo: Repository<SemanticCategoryEntity>, geoRepo: Repository<GeographicUsageEntity>);
    exportSource(sourceId: string): Promise<{
        filename: string;
        xml: string;
    }>;
    private needsRegeneration;
    private regenerateTree;
    private buildSenseXml;
    private wrapKrefs;
    private buildMetaXml;
    private escText;
    private escAttr;
}
