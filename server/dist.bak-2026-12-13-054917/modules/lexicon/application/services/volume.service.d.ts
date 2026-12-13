import { Repository } from 'typeorm';
import { VolumeEntity } from '../../infrastructure/persistence/typeorm/entities/volume.entity';
import { VolumeContentEntity } from '../../infrastructure/persistence/typeorm/entities/volume-content.entity';
export interface VolumeDto {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    methodology: string | null;
    sortOrder: number;
    sourceCount: number;
    entryCount: number;
    senseCount: number;
}
export declare class VolumeService {
    private readonly volumesRepo;
    private readonly contentsRepo;
    constructor(volumesRepo: Repository<VolumeEntity>, contentsRepo: Repository<VolumeContentEntity>);
    list(includeUnpublished?: boolean): Promise<VolumeDto[]>;
    getByIdOrSlug(idOrSlug: string, includeUnpublished?: boolean): Promise<VolumeDto>;
    create(dto: {
        title: string;
        slug: string;
        description?: string | null;
        methodology?: string | null;
        sortOrder?: number;
    }): Promise<VolumeEntity>;
    update(id: string, dto: Partial<{
        title: string;
        slug: string;
        description: string | null;
        methodology: string | null;
        sortOrder: number;
    }>): Promise<VolumeEntity>;
    delete(id: string): Promise<void>;
    private mapRow;
    listContents(idOrSlug: string): Promise<Array<{
        id: string;
        type: string;
        title: string | null;
        position: number;
        content: string | null;
        updatedAt: Date;
    }>>;
    getContentByType(idOrSlug: string, type: string): Promise<VolumeContentEntity[]>;
}
