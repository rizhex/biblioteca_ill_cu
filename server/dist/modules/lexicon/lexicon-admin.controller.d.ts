import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { LexiconWriteService } from './application/services/lexicon-write.service';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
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
    constructor(importService: LexiconImportService, adminService: LexiconAdminService, writeService: LexiconWriteService);
    import(file: UploadedXmlFile): Promise<ImportResult>;
    assignEditor(id: string, dto: AssignEditorDto): Promise<import("./application/services/lexicon-admin.service").AssignEditorResponse>;
    unassignEditor(id: string): Promise<import("./application/services/lexicon-admin.service").AssignEditorResponse>;
    deleteSource(id: string): Promise<{
        deleted: boolean;
        sourceId: string;
    }>;
}
export {};
