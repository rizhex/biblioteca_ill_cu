import { VolumeEntity } from './volume.entity';
export declare class VolumeContentEntity {
    id: string;
    volumeId: string;
    volume: VolumeEntity;
    type: string;
    title: string | null;
    content: string | null;
    position: number;
    createdAt: Date;
    updatedAt: Date;
}
