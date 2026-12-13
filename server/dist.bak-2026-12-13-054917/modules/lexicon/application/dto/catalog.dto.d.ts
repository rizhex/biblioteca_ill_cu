export interface CatalogEntryDto {
    id: string;
    code: string;
    label: string;
}
export interface CatalogsResponseDto {
    grammatical: CatalogEntryDto[];
    semantic: CatalogEntryDto[];
    geographic: CatalogEntryDto[];
}
export declare class CreateSemanticCategoryDto {
    code: string;
}
export declare class CreateGeographicUsageDto {
    code: string;
}
