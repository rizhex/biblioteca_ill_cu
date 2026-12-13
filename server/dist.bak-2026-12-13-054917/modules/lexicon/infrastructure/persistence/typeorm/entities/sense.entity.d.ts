import { Sense } from '../../../../domain/models/sense.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { GrammaticalCategoryEntity } from './grammatical-category.entity';
import { SemanticCategoryEntity } from './semantic-category.entity';
import { GeographicUsageEntity } from './geographic-usage.entity';
import { CrossReferenceEntity } from './cross-reference.entity';
export declare class SenseEntity implements Sense {
    id: string;
    entryId: string;
    entry: LexicalEntryEntity;
    externalId: string | null;
    senseNumber: number;
    grammaticalCategoryId: string | null;
    grammaticalCategory: GrammaticalCategoryEntity | null;
    semanticCategoryId: string | null;
    semanticCategory: SemanticCategoryEntity | null;
    geographicUsageId: string | null;
    geographicUsage: GeographicUsageEntity | null;
    definitionText: string | null;
    etymology: string | null;
    definitionHtml: string | null;
    usageNotes: string | null;
    legacyId: string | null;
    crossReferences: CrossReferenceEntity[];
    createdAt: Date;
    updatedAt: Date;
}
