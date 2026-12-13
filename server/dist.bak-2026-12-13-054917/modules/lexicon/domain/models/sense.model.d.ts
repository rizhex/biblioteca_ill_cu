export interface Sense {
    id: string;
    entryId: string;
    externalId: string | null;
    senseNumber: number;
    grammaticalCategoryId: string | null;
    semanticCategoryId: string | null;
    geographicUsageId: string | null;
    definitionText: string | null;
    etymology: string | null;
    createdAt: Date;
    updatedAt: Date;
}
