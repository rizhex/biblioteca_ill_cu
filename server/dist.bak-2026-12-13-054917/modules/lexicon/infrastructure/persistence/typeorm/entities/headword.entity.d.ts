import { Headword } from '../../../../domain/models/headword.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
export declare class HeadwordEntity implements Headword {
    id: string;
    entryId: string;
    entry: LexicalEntryEntity;
    regForm: string | null;
    displayForm: string;
    position: number;
    createdAt: Date;
    updatedAt: Date;
}
