export interface LexicalEntry {
    id: string;
    sourceId: string;
    externalId: string | null;
    parentId: string | null;
    sortOrder: number;
    infoText: string | null;
    rawXml: string | null;
    manuallyEdited: boolean;
    createdAt: Date;
    updatedAt: Date;
}
