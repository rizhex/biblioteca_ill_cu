import { LexicalEntry } from '../models/lexical-entry.model';
export interface LexicalEntryRepository {
    createMany(entries: Omit<LexicalEntry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<LexicalEntry[]>;
    findBySource(sourceId: string): Promise<LexicalEntry[]>;
}
