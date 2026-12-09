export interface CrossReference {
    id: string;
    senseId: string;
    targetText: string;
    targetHeadwordId: string | null;
    createdAt: Date;
}
