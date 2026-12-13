import { VolumeService } from './application/services/volume.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
export declare class LexiconVolumeController {
    private readonly volumes;
    private readonly query;
    constructor(volumes: VolumeService, query: LexiconQueryService);
    list(user?: JwtPayload): Promise<import("./application/services/volume.service").VolumeDto[]>;
    get(idOrSlug: string, user?: JwtPayload): Promise<import("./application/services/volume.service").VolumeDto>;
    listSources(idOrSlug: string, user?: JwtPayload): Promise<import("./application/dto/lexicon-response.dto").SourceListItemDto[]>;
    listContents(idOrSlug: string): Promise<{
        id: string;
        type: string;
        title: string | null;
        position: number;
        content: string | null;
        updatedAt: Date;
    }[]>;
    getContentByType(idOrSlug: string, type: string): Promise<import("./infrastructure/persistence/typeorm/entities/volume-content.entity").VolumeContentEntity[]>;
}
