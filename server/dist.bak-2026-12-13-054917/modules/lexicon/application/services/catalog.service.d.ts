import { Repository } from 'typeorm';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CatalogEntryDto, CatalogsResponseDto } from '../dto/catalog.dto';
export declare class CatalogService {
    private readonly gramRepo;
    private readonly semRepo;
    private readonly geoRepo;
    constructor(gramRepo: Repository<GrammaticalCategoryEntity>, semRepo: Repository<SemanticCategoryEntity>, geoRepo: Repository<GeographicUsageEntity>);
    upsertGrammatical(code: string | null): Promise<string | null>;
    upsertSemantic(code: string | null): Promise<string | null>;
    upsertGeographic(code: string | null): Promise<string | null>;
    listAll(): Promise<CatalogsResponseDto>;
    createSemanticCategory(code: string): Promise<CatalogEntryDto>;
    createGeographicUsage(code: string): Promise<CatalogEntryDto>;
}
