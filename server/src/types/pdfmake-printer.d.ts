declare module 'pdfmake/src/printer' {
  interface TFontFamilyTypes {
    normal?: string;
    bold?: string;
    italics?: string;
    bolditalics?: string;
  }

  interface PdfKitDocument extends NodeJS.ReadableStream {
    on(event: 'data', listener: (chunk: Buffer) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    end(): void;
  }

  class PdfPrinter {
    constructor(fonts: Record<string, TFontFamilyTypes>);
    createPdfKitDocument(docDefinition: any): PdfKitDocument;
  }

  export = PdfPrinter;
}
