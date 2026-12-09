import { LexiconQueryService } from './application/services/lexicon-query.service';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import { EntryDetailDto, PaginatedEntriesDto, SearchResultDto, SourceDetailDto, SourceListItemDto } from './application/dto/lexicon-response.dto';
export declare class LexiconController {
    private readonly queryService;
    constructor(queryService: LexiconQueryService);
    listSources(): Promise<SourceListItemDto[]>;
    getSource(id: string): Promise<SourceDetailDto>;
    listEntries(id: string, q: PaginationQueryDto): Promise<PaginatedEntriesDto>;
    getEntry(id: string): Promise<EntryDetailDto>;
    search(q: SearchQueryDto): Promise<SearchResultDto[]>;
    autocomplete(q: string, limit?: string): Promise<{
        id: string;
        displayForm: string;
        entryId: string;
    }[]>;
}
