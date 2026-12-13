import { DictionarySource } from '../models/dictionary-source.model';
export interface DictionarySourceRepository {
    create(data: Omit<DictionarySource, 'id' | 'createdAt' | 'updatedAt'>): Promise<DictionarySource>;
    findById(id: string): Promise<DictionarySource | null>;
}
