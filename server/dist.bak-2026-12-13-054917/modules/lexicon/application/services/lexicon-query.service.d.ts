import { DataSource } from 'typeorm';
import { EntryDetailDto, PaginatedEntriesDto, SearchResultDto, SourceDetailDto, SourceListItemDto } from '../dto/lexicon-response.dto';
export declare class LexiconQueryService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    listSources(volumeId?: string, includeUnpublished?: boolean): Promise<SourceListItemDto[]>;
    getSource(id: string, includeUnpublished?: boolean): Promise<SourceDetailDto>;
    listEntries(sourceId: string, page: number, limit: number, q?: string, includeUnpublished?: boolean): Promise<PaginatedEntriesDto>;
    getEntry(entryId: string, includeUnpublished?: boolean): Promise<EntryDetailDto>;
    search(q: string, limit?: number, includeUnpublished?: boolean): Promise<SearchResultDto[]>;
    autocomplete(q: string, limit?: number, includeUnpublished?: boolean): Promise<{
        id: string;
        displayForm: string;
        entryId: string;
    }[]>;
    listMarks(): Promise<Array<{
        cssClass: string;
        name: string;
        styles: string | null;
        groupKind: string;
    }>>;
}
