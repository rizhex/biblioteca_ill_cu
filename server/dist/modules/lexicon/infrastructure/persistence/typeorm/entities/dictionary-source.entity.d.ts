import { DictionarySource } from '../../../../domain/models/dictionary-source.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { UserEntity } from '../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity';
export declare class DictionarySourceEntity implements DictionarySource {
    id: string;
    title: string | null;
    fullTitle: string | null;
    originalDateCent: string | null;
    publishingPlace: string | null;
    publisher: string | null;
    publishingDate: string | null;
    dictEdition: string | null;
    dictSrcUrl: string | null;
    geoIso: string | null;
    remarks: string | null;
    projectName: string | null;
    transcriptionAuthor: string | null;
    transcriptionDate: string | null;
    revisionAuthor: string | null;
    revisionDate: string | null;
    description: string | null;
    fileName: string | null;
    assignedEditorId: string | null;
    assignedEditor: UserEntity | null;
    entries: LexicalEntryEntity[];
    createdAt: Date;
    updatedAt: Date;
}
