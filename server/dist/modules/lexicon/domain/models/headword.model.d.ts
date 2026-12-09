export interface Headword {
    id: string;
    entryId: string;
    regForm: string | null;
    displayForm: string;
    position: number;
    createdAt: Date;
    updatedAt: Date;
}
