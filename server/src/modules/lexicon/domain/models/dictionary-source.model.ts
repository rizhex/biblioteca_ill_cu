export interface DictionarySource {
  id: string;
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
  fileName: string | null;
  assignedEditorId: string | null;
  volumeId: string | null;
  externalId: string | null;
  authorName: string | null;
  coverFilename: string | null;
  authorPhotoFilename: string | null;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}
