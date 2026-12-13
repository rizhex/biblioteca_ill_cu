import type { Response } from 'express';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconPdfService } from './application/services/lexicon-pdf.service';
import { CatalogService } from './application/services/catalog.service';
import { CatalogsResponseDto, CreateSemanticCategoryDto, CreateGeographicUsageDto } from './application/dto/catalog.dto';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import { EntryDetailDto, PaginatedEntriesDto, SearchResultDto, SourceDetailDto, SourceListItemDto } from './application/dto/lexicon-response.dto';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
export declare class LexiconController {
    private readonly queryService;
    private readonly pdfService;
    private readonly catalogs;
    constructor(queryService: LexiconQueryService, pdfService: LexiconPdfService, catalogs: CatalogService);
    listSources(volumeId: string | undefined, user?: JwtPayload): Promise<SourceListItemDto[]>;
    getSource(id: string, user?: JwtPayload): Promise<SourceDetailDto>;
    listEntries(id: string, q: PaginationQueryDto, user?: JwtPayload): Promise<PaginatedEntriesDto>;
    exportPdf(id: string, res: Response, user?: JwtPayload): Promise<void>;
    getCatalogs(): Promise<CatalogsResponseDto>;
    getMarks(): Promise<{
        cssClass: string;
        name: string;
        styles: string | null;
        groupKind: string;
    }[]>;
    createSemantic(dto: CreateSemanticCategoryDto): Promise<import("./application/dto/catalog.dto").CatalogEntryDto>;
    createGeographic(dto: CreateGeographicUsageDto): Promise<import("./application/dto/catalog.dto").CatalogEntryDto>;
    getEntry(id: string, user?: JwtPayload): Promise<EntryDetailDto>;
    search(q: SearchQueryDto, user?: JwtPayload): Promise<SearchResultDto[]>;
    autocomplete(q: string, limit: number, user?: JwtPayload): Promise<{
        id: string;
        displayForm: string;
        entryId: string;
    }[]>;
}
