"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LexiconPdfService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const printer_1 = __importDefault(require("pdfmake/src/printer"));
let LexiconPdfService = class LexiconPdfService {
    dataSource;
    printer;
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.printer = new printer_1.default({
            Helvetica: {
                normal: 'Helvetica',
                bold: 'Helvetica-Bold',
                italics: 'Helvetica-Oblique',
                bolditalics: 'Helvetica-BoldOblique',
            },
            Times: {
                normal: 'Times-Roman',
                bold: 'Times-Bold',
                italics: 'Times-Italic',
                bolditalics: 'Times-BoldItalic',
            },
        });
    }
    async generate(sourceId) {
        const [source] = (await this.dataSource.query(`SELECT id, title, "fullTitle", file_name, publisher,
              publishing_place, publishing_date, geo_iso
         FROM dictionary_sources WHERE id = $1`, [sourceId]));
        if (!source)
            throw new common_1.NotFoundException(`Source ${sourceId} no encontrado`);
        const entries = await this.dataSource.query(`SELECT id, parent_id, external_id, info_text, sort_order
         FROM lexical_entries WHERE source_id = $1
         ORDER BY sort_order`, [sourceId]);
        const headwords = await this.dataSource.query(`SELECT h.entry_id, h.display_form
         FROM headwords h
         JOIN lexical_entries e ON e.id = h.entry_id
        WHERE e.source_id = $1
        ORDER BY h.position`, [sourceId]);
        const senses = await this.dataSource.query(`SELECT s.id, s.entry_id, s.sense_number, s.definition_text, s.etymology,
              gc.code AS gram, sc.code AS semantic, gu.code AS geo
         FROM senses s
         JOIN lexical_entries e ON e.id = s.entry_id
         LEFT JOIN grammatical_categories gc ON gc.id = s.grammatical_category_id
         LEFT JOIN semantic_categories sc ON sc.id = s.semantic_category_id
         LEFT JOIN geographic_usages gu ON gu.id = s.geographic_usage_id
        WHERE e.source_id = $1
        ORDER BY s.sense_number`, [sourceId]);
        const refs = await this.dataSource.query(`SELECT cr.sense_id, cr.target_text
         FROM cross_references cr
         JOIN senses s ON s.id = cr.sense_id
         JOIN lexical_entries e ON e.id = s.entry_id
        WHERE e.source_id = $1`, [sourceId]);
        const refsBySense = new Map();
        for (const r of refs) {
            const list = refsBySense.get(r.sense_id) ?? [];
            list.push(r.target_text);
            refsBySense.set(r.sense_id, list);
        }
        const sensesByEntry = new Map();
        for (const s of senses) {
            const list = sensesByEntry.get(s.entry_id) ?? [];
            list.push(s);
            sensesByEntry.set(s.entry_id, list);
        }
        const headwordsByEntry = new Map();
        for (const h of headwords) {
            const list = headwordsByEntry.get(h.entry_id) ?? [];
            list.push(h.display_form);
            headwordsByEntry.set(h.entry_id, list);
        }
        const nodes = new Map();
        for (const e of entries) {
            nodes.set(e.id, {
                id: e.id,
                parentId: e.parent_id,
                infoText: e.info_text,
                headwords: headwordsByEntry.get(e.id) ?? [],
                senses: (sensesByEntry.get(e.id) ?? []).map((s) => ({
                    senseNumber: s.sense_number,
                    gram: s.gram,
                    semantic: s.semantic,
                    geo: s.geo,
                    definitionText: s.definition_text,
                    etymology: s.etymology,
                    crossReferences: refsBySense.get(s.id) ?? [],
                })),
                children: [],
            });
        }
        const roots = [];
        for (const node of nodes.values()) {
            if (node.parentId) {
                nodes.get(node.parentId)?.children.push(node);
            }
            else {
                roots.push(node);
            }
        }
        const content = [];
        content.push({ text: source.title ?? source.file_name ?? 'Diccionario', style: 'coverTitle' }, ...(source.full_title
            ? [{ text: source.full_title, style: 'coverSubtitle' }]
            : []), ...(source.publisher || source.publishing_place || source.publishing_date
            ? [
                {
                    text: [source.publisher, source.publishing_place, source.publishing_date]
                        .filter(Boolean)
                        .join(' · '),
                    style: 'coverInfo',
                },
            ]
            : []), { text: '', pageBreak: 'after' });
        if (roots.length === 0) {
            content.push({
                text: 'Este diccionario aún no tiene entradas.',
                italics: true,
                alignment: 'center',
                margin: [0, 100, 0, 0],
            });
        }
        else {
            for (const root of roots) {
                this.renderEntry(root, content, 0);
            }
        }
        const styles = {
            coverTitle: {
                fontSize: 26,
                bold: true,
                alignment: 'center',
                margin: [0, 200, 0, 20],
                font: 'Times',
                color: '#3b2f63',
            },
            coverSubtitle: {
                fontSize: 12,
                italics: true,
                alignment: 'center',
                margin: [0, 0, 0, 10],
                font: 'Times',
            },
            coverInfo: {
                fontSize: 10,
                alignment: 'center',
                margin: [0, 20, 0, 0],
                font: 'Helvetica',
                color: '#666',
            },
            headword: {
                fontSize: 14,
                bold: true,
                font: 'Times',
                margin: [0, 14, 0, 2],
                color: '#3b2f63',
            },
            subheadword: {
                fontSize: 12,
                bold: true,
                font: 'Times',
                margin: [0, 8, 0, 2],
                color: '#5a4bc4',
            },
            infoText: {
                fontSize: 10,
                italics: true,
                font: 'Times',
                margin: [0, 0, 0, 2],
                color: '#888',
            },
            senseNumber: {
                fontSize: 10,
                bold: true,
                font: 'Helvetica',
                color: '#6b5bd9',
            },
            gramCat: { fontSize: 9, italics: true, font: 'Helvetica', color: '#4a3880' },
            geo: { fontSize: 9, italics: true, font: 'Helvetica', color: '#2d6b4a' },
            definition: { fontSize: 11, font: 'Times', alignment: 'justify' },
            etymology: { fontSize: 9, italics: true, font: 'Times', color: '#888' },
            crossRef: { fontSize: 10, italics: true, font: 'Times', color: '#7a3752' },
            header: {
                fontSize: 9,
                italics: true,
                font: 'Helvetica',
                color: '#aaa',
                alignment: 'right',
            },
            footer: { fontSize: 9, font: 'Helvetica', color: '#aaa' },
        };
        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [60, 70, 60, 70],
            info: {
                title: source.title ?? undefined,
                author: source.publisher ?? undefined,
                subject: source.full_title ?? undefined,
                creator: 'Biblioteca ILL',
            },
            header: (currentPage) => {
                if (currentPage === 1)
                    return { text: '' };
                return {
                    text: source.title ?? source.file_name ?? '',
                    style: 'header',
                    margin: [60, 25, 60, 0],
                };
            },
            footer: (currentPage, pageCount) => ({
                text: `${currentPage} / ${pageCount}`,
                style: 'footer',
                alignment: 'center',
                margin: [60, 0, 60, 25],
            }),
            content,
            styles,
            defaultStyle: { font: 'Times', fontSize: 11 },
        };
        const buffer = await new Promise((resolve, reject) => {
            try {
                const pdfDoc = this.printer.createPdfKitDocument(docDefinition);
                const chunks = [];
                pdfDoc.on('data', (chunk) => chunks.push(chunk));
                pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
                pdfDoc.on('error', reject);
                pdfDoc.end();
            }
            catch (err) {
                reject(err);
            }
        });
        const filename = this.slug(source.title ?? source.file_name ?? 'diccionario') + '.pdf';
        return { buffer, filename };
    }
    renderEntry(node, out, depth) {
        const headword = node.headwords.join(', ') || '—';
        const isChild = depth > 0;
        out.push({
            text: headword,
            style: isChild ? 'subheadword' : 'headword',
            margin: isChild ? [depth * 16, 8, 0, 2] : [0, 14, 0, 2],
        });
        if (node.infoText && !isChild) {
            out.push({ text: node.infoText, style: 'infoText' });
        }
        for (const sense of node.senses) {
            const catLine = [];
            if (sense.gram)
                catLine.push({ text: sense.gram, style: 'gramCat' });
            if (sense.geo) {
                if (catLine.length)
                    catLine.push({ text: ' · ', style: 'gramCat' });
                catLine.push({ text: sense.geo, style: 'geo' });
            }
            if (sense.semantic) {
                if (catLine.length)
                    catLine.push({ text: ' · ', style: 'gramCat' });
                catLine.push({ text: sense.semantic, style: 'gramCat' });
            }
            const stack = [];
            if (catLine.length > 0) {
                stack.push({ text: catLine, margin: [0, 0, 0, 2] });
            }
            if (sense.definitionText) {
                stack.push({ text: sense.definitionText, style: 'definition' });
            }
            if (sense.etymology) {
                stack.push({ text: `Etim.: ${sense.etymology}`, style: 'etymology' });
            }
            if (sense.crossReferences.length > 0) {
                stack.push({
                    text: `Ver también: ${sense.crossReferences.join(', ')}`,
                    style: 'crossRef',
                });
            }
            out.push({
                columns: [
                    { text: `${sense.senseNumber}.`, style: 'senseNumber', width: 24 },
                    { width: '*', stack },
                ],
                columnGap: 4,
                margin: isChild ? [depth * 16, 2, 0, 4] : [0, 2, 0, 4],
            });
        }
        for (const child of node.children) {
            this.renderEntry(child, out, depth + 1);
        }
    }
    slug(text) {
        const s = text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .toLowerCase()
            .slice(0, 60)
            .replace(/^-+|-+$/g, '');
        return s || 'diccionario';
    }
};
exports.LexiconPdfService = LexiconPdfService;
exports.LexiconPdfService = LexiconPdfService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], LexiconPdfService);
//# sourceMappingURL=lexicon-pdf.service.js.map