import { LexiconWriteService } from './application/services/lexicon-write.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconExportService } from './application/services/lexicon-export.service';
import { CreateEntryDto } from './application/dto/write/create-entry.dto';
import { UpdateEntryDto } from './application/dto/write/update-entry.dto';
import { CreateHeadwordDto } from './application/dto/write/create-headword.dto';
import { UpdateHeadwordDto } from './application/dto/write/update-headword.dto';
import { CreateSenseDto } from './application/dto/write/create-sense.dto';
import { UpdateSenseDto } from './application/dto/write/update-sense.dto';
import { CreateCrossReferenceDto } from './application/dto/write/create-cross-reference.dto';
import { UpdateSourceDto } from './application/dto/write/update-source.dto';
import type { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import type { Response } from 'express';
export declare class LexiconEditorController {
    private readonly write;
    private readonly admin;
    private readonly exporter;
    constructor(write: LexiconWriteService, admin: LexiconAdminService, exporter: LexiconExportService);
    myAssignments(user: JwtPayload): Promise<{
        id: string;
        title: string | null;
        fullTitle: string | null;
        fileName: string | null;
        assignedEditorId: string | null;
        createdAt: Date;
    }[]>;
    updateSource(id: string, dto: UpdateSourceDto): Promise<import("./infrastructure/persistence/typeorm/entities/dictionary-source.entity").DictionarySourceEntity>;
    exportSource(id: string, res: Response): Promise<void>;
    createEntry(sourceId: string, dto: CreateEntryDto): Promise<import("./infrastructure/persistence/typeorm/entities/lexical-entry.entity").LexicalEntryEntity>;
    updateEntry(entryId: string, dto: UpdateEntryDto): Promise<import("./infrastructure/persistence/typeorm/entities/lexical-entry.entity").LexicalEntryEntity>;
    deleteEntry(entryId: string): Promise<{
        deleted: boolean;
        entryId: string;
    }>;
    createHeadword(entryId: string, dto: CreateHeadwordDto): Promise<import("./infrastructure/persistence/typeorm/entities/headword.entity").HeadwordEntity>;
    updateHeadword(headwordId: string, dto: UpdateHeadwordDto): Promise<import("./infrastructure/persistence/typeorm/entities/headword.entity").HeadwordEntity>;
    deleteHeadword(headwordId: string): Promise<{
        deleted: boolean;
        headwordId: string;
    }>;
    createSense(entryId: string, dto: CreateSenseDto): Promise<import("./infrastructure/persistence/typeorm/entities/sense.entity").SenseEntity>;
    updateSense(senseId: string, dto: UpdateSenseDto): Promise<import("./infrastructure/persistence/typeorm/entities/sense.entity").SenseEntity>;
    deleteSense(senseId: string): Promise<{
        deleted: boolean;
        senseId: string;
    }>;
    createRef(senseId: string, dto: CreateCrossReferenceDto): Promise<import("./infrastructure/persistence/typeorm/entities/cross-reference.entity").CrossReferenceEntity>;
    deleteRef(refId: string): Promise<{
        deleted: boolean;
        refId: string;
    }>;
}
