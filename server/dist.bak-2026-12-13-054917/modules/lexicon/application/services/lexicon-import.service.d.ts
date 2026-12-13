import { DataSource } from 'typeorm';
import { XdxfParserService } from '../../infrastructure/parsing/xdxf-parser.service';
export interface ImportResult {
    sourceId: string;
    entriesCreated: number;
    entriesUpdated: number;
    entriesSkipped: number;
    headwords: number;
    senses: number;
    crossReferences: number;
    crossReferencesResolved: number;
    durationMs: number;
}
export declare class LexiconImportService {
    private readonly dataSource;
    private readonly parser;
    private readonly logger;
    constructor(dataSource: DataSource, parser: XdxfParserService);
    importXml(xmlContent: string, fileName: string, volumeId?: string | null): Promise<ImportResult>;
    private upsertSource;
    private upsertCatalog;
    private topologicalOrder;
    private resolveCrossReferences;
}
