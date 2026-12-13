export interface Volume {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    methodology: string | null;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}
