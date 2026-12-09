import { DataSource } from 'typeorm';
import { EntryDetailDto, PaginatedEntriesDto, SearchResultDto, SourceDetailDto, SourceListItemDto } from '../dto/lexicon-response.dto';
export declare class LexiconQueryService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    listSources(): Promise<SourceListItemDto[]>;
    getSource(id: string): Promise<SourceDetailDto>;
    listEntries(sourceId: string, page: number, limit: number, q?: string): Promise<PaginatedEntriesDto>;
    getEntry(entryId: string): Promise<EntryDetailDto>;
    search(q: string, limit?: number): Promise<SearchResultDto[]>;
    autocomplete(q: string, limit?: number): Promise<{
        id: string;
        displayForm: string;
        entryId: string;
    }[]>;
}
