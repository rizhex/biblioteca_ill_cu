export interface ParsedHeadword {
    regForm: string | null;
    displayForm: string;
}
export interface ParsedSense {
    externalId: string | null;
    senseNumber: number;
    grammaticalCategory: string | null;
    semanticCategory: string | null;
    geographicUsage: string | null;
    definitionText: string | null;
    etymology: string | null;
    crossReferences: string[];
}
export interface ParsedEntry {
    externalId: string;
    parentExternalId: string | null;
    sortOrder: number;
    infoText: string | null;
    rawXml: string;
    headwords: ParsedHeadword[];
    senses: ParsedSense[];
}
export interface ParsedSource {
    title: string | null;
    fullTitle: string | null;
    originalDateCent: string | null;
    publishingPlace: string | null;
    publisher: string | null;
    publishingDate: string | null;
    dictEdition: string | null;
    dictSrcUrl: string | null;
    geoIso: string | null;
    remarks: string | null;
    projectName: string | null;
    transcriptionAuthor: string | null;
    transcriptionDate: string | null;
    revisionAuthor: string | null;
    revisionDate: string | null;
    description: string | null;
    fileName: string;
}
export interface ParsedDocument {
    source: ParsedSource;
    entries: ParsedEntry[];
}
