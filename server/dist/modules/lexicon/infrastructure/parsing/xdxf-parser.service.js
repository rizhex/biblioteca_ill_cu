"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.XdxfParserService = void 0;
const common_1 = require("@nestjs/common");
const xmldom_1 = require("@xmldom/xmldom");
let XdxfParserService = class XdxfParserService {
    parse(xmlContent, fileName) {
        const doc = new xmldom_1.DOMParser().parseFromString(xmlContent, 'text/xml');
        if (!doc?.documentElement || doc.documentElement.nodeName === 'parsererror') {
            throw new Error(`XML inválido: no se pudo parsear "${fileName}"`);
        }
        const source = this.parseMeta(doc.documentElement);
        source.fileName = fileName;
        const entries = [];
        const lexicon = this.firstChildByTag(doc.documentElement, 'lexicon');
        if (lexicon) {
            let order = 0;
            for (const ar of this.childrenByTag(lexicon, 'ar')) {
                this.parseEntry(ar, null, entries, () => order++);
            }
        }
        return { source, entries };
    }
    parseMeta(root) {
        const meta = this.firstChildByTag(root, 'meta_info');
        if (!meta) {
            return {
                title: null, fullTitle: null, originalDateCent: null, publishingPlace: null,
                publisher: null, publishingDate: null, dictEdition: null, dictSrcUrl: null,
                geoIso: null, remarks: null, projectName: null, transcriptionAuthor: null,
                transcriptionDate: null, revisionAuthor: null, revisionDate: null,
                description: null, fileName: '',
            };
        }
        return {
            title: this.text(meta, 'title'),
            fullTitle: this.text(meta, 'full_title'),
            originalDateCent: this.attr(this.firstChildByTag(meta, 'original_date'), 'cent'),
            publishingPlace: this.text(meta, 'publishing_place'),
            publisher: this.text(meta, 'publisher'),
            publishingDate: this.text(meta, 'publishing_date'),
            dictEdition: this.text(meta, 'dict_edition'),
            dictSrcUrl: this.nestedTextOrHref(meta, 'dict_src_url', 'a'),
            geoIso: this.attr(this.firstChildByTag(meta, 'geo'), 'iso'),
            remarks: this.text(meta, 'remarks'),
            projectName: this.text(meta, 'project_name'),
            transcriptionAuthor: this.text(meta, 'transcription_author'),
            transcriptionDate: this.text(meta, 'transcription_date'),
            revisionAuthor: this.text(meta, 'revision_author'),
            revisionDate: this.text(meta, 'revision_date'),
            description: this.nestedTextOrHref(meta, 'description', 'a'),
            fileName: '',
        };
    }
    parseEntry(node, parentExternalId, out, nextOrder) {
        const externalId = node.getAttribute('id')?.trim();
        if (!externalId)
            return;
        const headwords = [];
        for (const k of this.childrenByTag(node, 'k')) {
            headwords.push({
                regForm: k.getAttribute('reg')?.trim() || null,
                displayForm: (k.textContent ?? '').trim(),
            });
        }
        const senses = [];
        for (const def of this.childrenByTag(node, 'def')) {
            const deftextEl = this.firstChildByTag(def, 'deftext');
            senses.push({
                externalId: def.getAttribute('id')?.trim() || null,
                senseNumber: this.parseInt(def.getAttribute('n'), 1),
                grammaticalCategory: this.attr(this.firstChildByTag(def, 'gr'), 'val'),
                semanticCategory: this.attr(this.firstChildByTag(def, 'categ'), 'val'),
                geographicUsage: this.attr(this.firstChildByTag(def, 'geo'), 'val'),
                definitionText: deftextEl ? this.cleanText(deftextEl.textContent) : null,
                etymology: this.attr(this.firstChildByTag(def, 'etym'), 'val'),
                crossReferences: this.collectKrefs(def),
            });
        }
        out.push({
            externalId, parentExternalId, sortOrder: nextOrder(),
            infoText: this.directText(node, 'info'),
            rawXml: this.serialize(node), headwords, senses,
        });
        for (const childAr of this.childrenByTag(node, 'ar')) {
            this.parseEntry(childAr, externalId, out, nextOrder);
        }
    }
    firstChildByTag(parent, tag) {
        if (!parent?.childNodes)
            return null;
        for (let i = 0; i < parent.childNodes.length; i++) {
            const n = parent.childNodes.item(i);
            if (n?.nodeType === 1 && n.tagName === tag)
                return n;
        }
        return null;
    }
    childrenByTag(parent, tag) {
        const out = [];
        if (!parent?.childNodes)
            return out;
        for (let i = 0; i < parent.childNodes.length; i++) {
            const n = parent.childNodes.item(i);
            if (n?.nodeType === 1 && n.tagName === tag)
                out.push(n);
        }
        return out;
    }
    text(parent, tag) {
        return this.cleanText(this.firstChildByTag(parent, tag)?.textContent);
    }
    directText(parent, tag) { return this.text(parent, tag); }
    nestedTextOrHref(parent, tag, inner) {
        const outer = this.firstChildByTag(parent, tag);
        if (!outer)
            return null;
        const innerEl = this.firstChildByTag(outer, inner);
        if (innerEl) {
            const href = innerEl.getAttribute('href');
            if (href && href.trim())
                return href.trim();
            return this.cleanText(innerEl.textContent);
        }
        return this.cleanText(outer.textContent);
    }
    attr(node, name) {
        const v = node?.getAttribute(name)?.trim();
        return v || null;
    }
    cleanText(text) {
        if (!text)
            return null;
        const cleaned = text.replace(/\s+/g, ' ').trim();
        return cleaned || null;
    }
    parseInt(v, fallback) {
        const n = parseInt(v ?? '', 10);
        return Number.isFinite(n) ? n : fallback;
    }
    collectKrefs(def) {
        const out = [];
        for (const kref of this.descendantsByTag(def, 'kref')) {
            const t = this.cleanText(kref.textContent);
            if (t)
                out.push(t);
        }
        return out;
    }
    descendantsByTag(parent, tag) {
        const out = [];
        const walk = (n) => {
            if (!n.childNodes)
                return;
            for (let i = 0; i < n.childNodes.length; i++) {
                const c = n.childNodes.item(i);
                if (!c || c.nodeType !== 1)
                    continue;
                const el = c;
                if (el.tagName === tag)
                    out.push(el);
                walk(el);
            }
        };
        walk(parent);
        return out;
    }
    serialize(node) {
        return new xmldom_1.XMLSerializer().serializeToString(node);
    }
};
exports.XdxfParserService = XdxfParserService;
exports.XdxfParserService = XdxfParserService = __decorate([
    (0, common_1.Injectable)()
], XdxfParserService);
//# sourceMappingURL=xdxf-parser.service.js.map