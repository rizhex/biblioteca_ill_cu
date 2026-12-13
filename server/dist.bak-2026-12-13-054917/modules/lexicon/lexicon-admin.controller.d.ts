import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
import { SetPublishedDto } from './application/dto/set-published.dto';
import { CreateVolumeDto, UpdateVolumeDto } from './application/dto/write/volume.dto';
import { VolumeService } from './application/services/volume.service';
interface UploadedXmlFile {
    fieldname: string;
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}
export declare class LexiconAdminController {
    private readonly importService;
    private readonly adminService;
    private readonly writeService;
    private readonly volumes;
    constructor(importService: LexiconImportService, adminService: LexiconAdminService, writeService: LexiconWriteService, volumes: VolumeService);
    import(file: UploadedXmlFile, volumeId?: string): Promise<ImportResult>;
    assignEditor(id: string, dto: AssignEditorDto): Promise<import("./application/services/lexicon-admin.service").AssignEditorResponse>;
    unassignEditor(id: string): Promise<import("./application/services/lexicon-admin.service").AssignEditorResponse>;
    setPublished(id: string, dto: SetPublishedDto): Promise<{
        sourceId: string;
        isPublished: boolean;
    }>;
    deleteSource(id: string): Promise<{
        deleted: boolean;
        sourceId: string;
    }>;
    createVolume(dto: CreateVolumeDto): Promise<import("./infrastructure/persistence/typeorm/entities/volume.entity").VolumeEntity>;
    updateVolume(id: string, dto: UpdateVolumeDto): Promise<import("./infrastructure/persistence/typeorm/entities/volume.entity").VolumeEntity>;
    deleteVolume(id: string): Promise<{
        deleted: boolean;
        volumeId: string;
    }>;
}
export {};
