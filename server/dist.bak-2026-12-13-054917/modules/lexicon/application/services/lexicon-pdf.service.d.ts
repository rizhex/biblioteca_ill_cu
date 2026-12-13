import { DataSource } from 'typeorm';
export interface PdfResult {
    buffer: Buffer;
    filename: string;
}
export declare class LexiconPdfService {
    private readonly dataSource;
    private readonly printer;
    constructor(dataSource: DataSource);
    generate(sourceId: string): Promise<PdfResult>;
    private renderEntry;
    private slug;
}
