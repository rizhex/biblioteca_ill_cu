import { CreateSenseDto } from './create-sense.dto';
export declare class CreateEntryDto {
    headword: string;
    regForm?: string;
    infoText?: string;
    parentId?: string;
    senses?: CreateSenseDto[];
}
