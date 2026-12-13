import { CrossReference } from '../../../../domain/models/cross-reference.model';
import { SenseEntity } from './sense.entity';
import { HeadwordEntity } from './headword.entity';
export declare class CrossReferenceEntity implements CrossReference {
    id: string;
    senseId: string;
    sense: SenseEntity;
    targetText: string;
    targetHeadwordId: string | null;
    targetHeadword: HeadwordEntity | null;
    createdAt: Date;
}
