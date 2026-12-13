import { LexicalEntry } from '../../../../domain/models/lexical-entry.model';
import { DictionarySourceEntity } from './dictionary-source.entity';
import { HeadwordEntity } from './headword.entity';
import { SenseEntity } from './sense.entity';
export declare class LexicalEntryEntity implements LexicalEntry {
    id: string;
    sourceId: string;
    source: DictionarySourceEntity;
    externalId: string | null;
    parentId: string | null;
    parent: LexicalEntryEntity | null;
    children: LexicalEntryEntity[];
    sortOrder: number;
    infoText: string | null;
    rawXml: string | null;
    manuallyEdited: boolean;
    legacyId: string | null;
    headwords: HeadwordEntity[];
    senses: SenseEntity[];
    createdAt: Date;
    updatedAt: Date;
}
