export interface SourceListItem {
  id: string;
  title: string | null;
  fullTitle: string | null;
  fileName: string | null;
  assignedEditorId: string | null;
  volumeId: string | null;
  volumeSlug: string | null;
  volumeTitle: string | null;
  isPublished: boolean;
  entryCount: number;
  headwordCount: number;
  senseCount: number;
  createdAt: string;
  authorName: string | null;
  publishingDate: string | null;
  publishingPlace: string | null;
  publisher: string | null;
  dictEdition: string | null;
  originalDateCent: string | null;
  coverFilename: string | null;
  authorPhotoFilename: string | null;
}

export interface SourceDetail extends SourceListItem {
  dictSrcUrl: string | null;
  geoIso: string | null;
  remarks: string | null;
  description: string | null;
  projectName: string | null;
  transcriptionAuthor: string | null;
  transcriptionDate: string | null;
  revisionAuthor: string | null;
  revisionDate: string | null;
  externalId: string | null;
}

export interface EntryListItem {
  id: string;
  externalId: string | null;
  parentId: string | null;
  headwords: string[];
  infoText: string | null;
  senseCount: number;
  manuallyEdited: boolean;
  childrenCount: number;
  definitionPreview: string | null;
}

export interface PaginatedEntries {
  data: EntryListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HeadwordDto {
  id: string;
  displayForm: string;
  regForm: string | null;
}

export interface CrossReferenceDto {
  id: string;
  text: string;
  targetHeadwordId: string | null;
  targetEntryId: string | null;
}

export interface SenseDto {
  id: string;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  definitionHtml: string | null;
  usageNotes: string | null;
  etymology: string | null;
  crossReferences: CrossReferenceDto[];
}

export interface ChildEntryDto {
  id: string;
  displayForm: string;
  senseCount: number;
}

export interface EntryDetail {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  parentHeadword: string | null;
  headwords: HeadwordDto[];
  infoText: string | null;
  senses: SenseDto[];
  children: ChildEntryDto[];
  manuallyEdited: boolean;
}

export interface SearchResult {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
  parentId: string | null;
  parentHeadword: string | null;
  sourceId: string;
  sourceTitle: string | null;
  sourceFileName: string | null;
  sourcePublishingDate?: string | null;
  definitionPreview: string | null;
}

export interface VolumeListItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  methodology: string | null;
  sortOrder: number;
  sourceCount: number;
  entryCount: number;
  senseCount: number;
}

export type VolumeDetail = VolumeListItem;


export interface Mark {
  cssClass: string;
  name: string;
  styles: string | null;
  groupKind: 'grammatical' | 'geographic' | 'usage' | 'reference' | 'structural' | 'inline';
}
