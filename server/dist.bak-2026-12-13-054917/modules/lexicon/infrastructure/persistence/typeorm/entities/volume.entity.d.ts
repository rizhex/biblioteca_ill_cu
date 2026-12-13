import { Volume } from '../../../../domain/models/volume.model';
import { DictionarySourceEntity } from './dictionary-source.entity';
export declare class VolumeEntity implements Volume {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    methodology: string | null;
    sortOrder: number;
    sources: DictionarySourceEntity[];
    createdAt: Date;
    updatedAt: Date;
}
