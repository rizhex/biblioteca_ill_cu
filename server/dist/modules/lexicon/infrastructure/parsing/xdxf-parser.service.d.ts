import { ParsedDocument } from '../../application/dto/parsed-entry.dto';
export declare class XdxfParserService {
    parse(xmlContent: string, fileName: string): ParsedDocument;
    private parseMeta;
    private parseEntry;
    private firstChildByTag;
    private childrenByTag;
    private text;
    private directText;
    private nestedTextOrHref;
    private attr;
    private cleanText;
    private parseInt;
    private collectKrefs;
    private descendantsByTag;
    private serialize;
}
