import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import PdfPrinter from 'pdfmake/src/printer';

interface LemaRow { id: string; texto: string; orden: number; }
interface DefinicionRow { id: string; lema_id: string; sense_number: number; definition_html: string; }
interface MarcaRow { css_class: string; nombre: string; styles: string | null; inner_tag: string | null; }
interface SourceRow {
  id: string; title: string | null; fullTitle: string | null;
  publishingDate: string | null; publishingPlace: string | null;
  dictEdition: string | null; publisher: string | null; authorName: string | null;
}
interface TextRun { text: string; bold?: boolean; italics?: boolean; color?: string; }

export interface Vol1PdfResult { buffer: Buffer; filename: string; }

@Injectable()
export class Vol1PdfService {
  private readonly printer: PdfPrinter;

  constructor(@InjectDataSource() private readonly ds: DataSource) {
    this.printer = new PdfPrinter({
      Helvetica: {
        normal: 'Helvetica', bold: 'Helvetica-Bold',
        italics: 'Helvetica-Oblique', bolditalics: 'Helvetica-BoldOblique',
      },
      Times: {
        normal: 'Times-Roman', bold: 'Times-Bold',
        italics: 'Times-Italic', bolditalics: 'Times-BoldItalic',
      },
    });
  }

  async generate(sourceId: string): Promise<Vol1PdfResult> {
    const [source] = await this.ds.query(
      `SELECT ds.id, ds.title, ds."fullTitle" AS "fullTitle",
              ds.publishing_date AS "publishingDate",
              ds.publishing_place AS "publishingPlace",
              ds.dict_edition AS "dictEdition",
              ds.publisher, ds.author_name AS "authorName"
         FROM dictionary_sources ds
         JOIN volumes v ON v.id = ds.volume_id
        WHERE ds.id = $1 AND v.slug = 'volumen-1'`,
      [sourceId],
    ) as SourceRow[];
    if (!source) throw new NotFoundException('Diccionario no encontrado en Vol I');

    const marcas: MarcaRow[] = await this.ds.query(
      `SELECT css_class, nombre, styles, inner_tag FROM vol1.marca`,
    );
    const marcasByClass = new Map<string, MarcaRow>();
    for (const m of marcas) {
      const css = m.css_class ?? '';
      marcasByClass.set(css, m);
      if (css.startsWith('mark-')) marcasByClass.set(css.substring(5), m);
      else marcasByClass.set('mark-' + css, m);
    }

    const lemas: LemaRow[] = await this.ds.query(
      `SELECT id, texto, orden FROM vol1.lema
        WHERE source_id = $1
        ORDER BY texto NULLS LAST, orden, id`,
      [sourceId],
    );

    const definiciones: DefinicionRow[] = await this.ds.query(
      `SELECT d.id, d.lema_id, d.sense_number, d.definition_html
         FROM vol1.definicion d
         JOIN vol1.lema l ON l.id = d.lema_id
        WHERE l.source_id = $1
        ORDER BY d.sense_number, d.id`,
      [sourceId],
    );

    const defsByLema = new Map<string, DefinicionRow[]>();
    for (const d of definiciones) {
      const arr = defsByLema.get(d.lema_id) ?? [];
      arr.push(d);
      defsByLema.set(d.lema_id, arr);
    }

    const content: any[] = [];

    content.push({ text: source.title ?? 'Diccionario', style: 'coverTitle' });
    if (source.fullTitle) content.push({ text: source.fullTitle, style: 'coverSubtitle' });
    const infoParts = [source.authorName, source.publisher, source.publishingPlace, source.publishingDate, source.dictEdition].filter(Boolean) as string[];
    if (infoParts.length) content.push({ text: infoParts.join(' · '), style: 'coverInfo' });
    content.push({ text: '', pageBreak: 'after' });

    if (lemas.length === 0) {
      content.push({ text: 'Este diccionario aún no tiene lemas.', italics: true, alignment: 'center', margin: [0, 100, 0, 0] });
    } else {
      for (const lema of lemas) {
        content.push({ text: lema.texto, style: 'lema' });
        const defs = defsByLema.get(lema.id) ?? [];
        for (const def of defs) {
          const runs = this.htmlToRuns(def.definition_html, marcasByClass);
          if (defs.length > 1) {
            content.push({
              columns: [
                { text: `${def.sense_number}.`, style: 'senseNumber', width: 22 },
                { width: '*', text: runs, style: 'definition' },
              ],
              columnGap: 4, margin: [0, 2, 0, 4],
            });
          } else {
            content.push({ text: runs, style: 'definition', margin: [0, 2, 0, 4] });
          }
        }
      }
    }

    const styles: Record<string, any> = {
      coverTitle: { fontSize: 26, bold: true, alignment: 'center', margin: [0, 200, 0, 20], font: 'Times', color: '#3b2f63' },
      coverSubtitle: { fontSize: 12, italics: true, alignment: 'center', margin: [0, 0, 0, 10], font: 'Times' },
      coverInfo: { fontSize: 10, alignment: 'center', margin: [0, 20, 0, 0], font: 'Helvetica', color: '#666' },
      lema: { fontSize: 14, bold: true, font: 'Times', margin: [0, 14, 0, 2], color: '#3b2f63' },
      definition: { fontSize: 11, font: 'Times', alignment: 'justify' },
      senseNumber: { fontSize: 10, bold: true, font: 'Helvetica', color: '#6b5bd9' },
      header: { fontSize: 9, italics: true, font: 'Helvetica', color: '#aaa', alignment: 'right' },
      footer: { fontSize: 9, font: 'Helvetica', color: '#aaa' },
    };

    const docDefinition: any = {
      pageSize: 'A4', pageMargins: [60, 70, 60, 70],
      info: { title: source.title ?? undefined, author: source.authorName ?? source.publisher ?? undefined, subject: source.fullTitle ?? undefined, creator: 'Biblioteca ILL' },
      header: (currentPage: number) => currentPage === 1 ? { text: '' } : { text: source.title ?? '', style: 'header', margin: [60, 25, 60, 0] },
      footer: (currentPage: number, pageCount: number) => ({ text: `${currentPage} / ${pageCount}`, style: 'footer', alignment: 'center', margin: [60, 0, 60, 25] }),
      content, styles, defaultStyle: { font: 'Times', fontSize: 11 },
    };

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      try {
        const pdfDoc = this.printer.createPdfKitDocument(docDefinition);
        const chunks: Buffer[] = [];
        pdfDoc.on('data', (c: Buffer) => chunks.push(c));
        pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
        pdfDoc.on('error', reject);
        pdfDoc.end();
      } catch (e) { reject(e); }
    });

    const filename = this.slug(source.title ?? 'diccionario') + '.pdf';
    return { buffer, filename };
  }

  private htmlToRuns(html: string, marcas: Map<string, MarcaRow>): TextRun[] {
    if (!html) return [];
    const tokens = html.match(/<[^>]+>|[^<]+/g) ?? [];
    const runs: TextRun[] = [];
    const stack: Array<{ type: string; markKey?: string }> = [];

    for (const token of tokens) {
      if (token.startsWith('</')) { stack.pop(); continue; }
      if (token.startsWith('<')) {
        if (/^<br\s*\/?>/i.test(token)) { runs.push({ text: '\n' }); continue; }
        const markMatch = /data-mark=["']([^"']+)["']/.exec(token);
        if (markMatch) stack.push({ type: 'mark', markKey: markMatch[1] });
        else if (/^<(b|strong)\b/i.test(token)) stack.push({ type: 'bold' });
        else if (/^<(i|em)\b/i.test(token)) stack.push({ type: 'italic' });
        else stack.push({ type: 'other' });
        continue;
      }
      const text = this.decodeHtml(token);
      if (!text) continue;
      const run: TextRun = { text };
      if (stack.some((s) => s.type === 'bold')) run.bold = true;
      if (stack.some((s) => s.type === 'italic')) run.italics = true;
      const activeMark = [...stack].reverse().find((s) => s.type === 'mark');
      if (activeMark?.markKey && marcas.has(activeMark.markKey)) {
        const marca = marcas.get(activeMark.markKey)!;
        const css = marca.styles ?? '';
        const colorMatch = /color\s*:\s*([^;]+)/i.exec(css);
        if (colorMatch) run.color = this.cssColorToHex(colorMatch[1].trim());
        if (/font-weight\s*:\s*(bold|[7-9]00)/i.test(css)) run.bold = true;
        if (/font-style\s*:\s*italic/i.test(css)) run.italics = true;
      }
      runs.push(run);
    }
    return runs;
  }

  private decodeHtml(s: string): string {
    return s.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z]+));/g, (m, dec, hex, named) => {
      if (dec) return String.fromCharCode(parseInt(dec, 10));
      if (hex) return String.fromCharCode(parseInt(hex, 16));
      const map: Record<string, string> = {
        amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
        aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
        Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
        ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü',
        iexcl: '¡', iquest: '¿', laquo: '«', raquo: '»',
        copy: '©', reg: '®', trade: '™',
      };
      return map[named] ?? m;
    });
  }

  private cssColorToHex(c: string): string {
    const named: Record<string, string> = {
      black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000',
      blue: '#0000ff', yellow: '#ffff00', brown: '#a52a2a', gray: '#808080',
      grey: '#808080', purple: '#800080', orange: '#ffa500',
    };
    const lower = c.toLowerCase().trim();
    if (named[lower]) return named[lower];
    if (lower.startsWith('#')) return lower;
    const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(c);
    if (rgb) return '#' + [rgb[1], rgb[2], rgb[3]].map((n) => parseInt(n, 10).toString(16).padStart(2, '0')).join('');
    return '#000000';
  }

  private slug(text: string): string {
    const s = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').toLowerCase()
      .slice(0, 60).replace(/^-+|-+$/g, '');
    return s || 'diccionario';
  }
}
