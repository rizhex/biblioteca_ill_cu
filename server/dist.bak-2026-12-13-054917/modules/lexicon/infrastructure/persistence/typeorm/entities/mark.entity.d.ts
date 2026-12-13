export type MarkGroupKind = 'grammatical' | 'geographic' | 'usage' | 'reference' | 'structural' | 'inline';
export declare class MarkEntity {
    id: string;
    cssClass: string;
    name: string;
    styles: string | null;
    innerTag: string | null;
    groupKind: MarkGroupKind;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}
