import { Repository } from 'typeorm';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { UserEntity } from '../../../auth/infrastructure/persistence/typeorm/entities/user.entity';
export interface AssignEditorResponse {
    sourceId: string;
    assignedEditor: {
        id: string;
        email: string;
    } | null;
}
export declare class LexiconAdminService {
    private readonly sourcesRepo;
    private readonly usersRepo;
    constructor(sourcesRepo: Repository<DictionarySourceEntity>, usersRepo: Repository<UserEntity>);
    assignEditor(sourceId: string, userId: string): Promise<AssignEditorResponse>;
    unassignEditor(sourceId: string): Promise<AssignEditorResponse>;
    myAssignments(userId: string): Promise<DictionarySourceEntity[]>;
    setSourcePublished(sourceId: string, isPublished: boolean): Promise<{
        sourceId: string;
        isPublished: boolean;
    }>;
}
