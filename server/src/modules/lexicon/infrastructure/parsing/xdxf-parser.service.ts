import { Injectable } from '@nestjs/common';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import type { Element as XmlElement, Node as XmlNode } from '@xmldom/xmldom';
import {
  ParsedDocument, ParsedEntry, ParsedHeadword, ParsedSense, ParsedSource,
} from '../../application/dto/parsed-entry.dto';

@Injectable()
export class XdxfParserService {
  parse(xmlContent: string, fileName: string): ParsedDocument {
    const doc = new DOMParser().parseFromString(xmlContent, 'text/xml');
    if (!doc?.documentElement || doc.documentElement.nodeName === 'parsererror') {
      throw new Error(`XML inválido: no se pudo parsear "${fileName}"`);
    }
    const source = this.parseMeta(doc.documentElement);
    source.fileName = fileName;
    const entries: ParsedEntry[] = [];
    const lexicon = this.firstChildByTag(doc.documentElement, 'lexicon');
    if (lexicon) {
      let order = 0;
      for (const ar of this.childrenByTag(lexicon, 'ar')) {
        this.parseEntry(ar, null, entries, () => order++);
      }
    }
    return { source, entries };
  }

  private parseMeta(root: XmlElement): ParsedSource {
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

  private parseEntry(
    node: XmlElement, parentExternalId: string | null,
    out: ParsedEntry[], nextOrder: () => number,
  ): void {
    const externalId = node.getAttribute('id')?.trim();
    if (!externalId) return;
    const headwords: ParsedHeadword[] = [];
    for (const k of this.childrenByTag(node, 'k')) {
      headwords.push({
        regForm: k.getAttribute('reg')?.trim() || null,
        displayForm: (k.textContent ?? '').trim(),
      });
    }
    const senses: ParsedSense[] = [];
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

  private firstChildByTag(parent: XmlNode | null, tag: string): XmlElement | null {
    if (!parent?.childNodes) return null;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const n = parent.childNodes.item(i);
      if (n?.nodeType === 1 && (n as XmlElement).tagName === tag) return n as XmlElement;
    }
    return null;
  }
  private childrenByTag(parent: XmlNode | null, tag: string): XmlElement[] {
    const out: XmlElement[] = [];
    if (!parent?.childNodes) return out;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const n = parent.childNodes.item(i);
      if (n?.nodeType === 1 && (n as XmlElement).tagName === tag) out.push(n as XmlElement);
    }
    return out;
  }
  private text(parent: XmlElement, tag: string): string | null {
    return this.cleanText(this.firstChildByTag(parent, tag)?.textContent);
  }
  private directText(parent: XmlElement, tag: string): string | null { return this.text(parent, tag); }
  private nestedTextOrHref(parent: XmlElement, tag: string, inner: string): string | null {
    const outer = this.firstChildByTag(parent, tag);
    if (!outer) return null;
    const innerEl = this.firstChildByTag(outer, inner);
    if (innerEl) {
      const href = innerEl.getAttribute('href');
      if (href && href.trim()) return href.trim();
      return this.cleanText(innerEl.textContent);
    }
    return this.cleanText(outer.textContent);
  }
  private attr(node: XmlElement | null, name: string): string | null {
    const v = node?.getAttribute(name)?.trim();
    return v || null;
  }
  private cleanText(text: string | null | undefined): string | null {
    if (!text) return null;
    const cleaned = text.replace(/\s+/g, ' ').trim();
    return cleaned || null;
  }
  private parseInt(v: string | null, fallback: number): number {
    const n = parseInt(v ?? '', 10);
    return Number.isFinite(n) ? n : fallback;
  }
  private collectKrefs(def: XmlElement): string[] {
    const out: string[] = [];
    for (const kref of this.descendantsByTag(def, 'kref')) {
      const t = this.cleanText(kref.textContent);
      if (t) out.push(t);
    }
    return out;
  }
  private descendantsByTag(parent: XmlNode, tag: string): XmlElement[] {
    const out: XmlElement[] = [];
    const walk = (n: XmlNode) => {
      if (!n.childNodes) return;
      for (let i = 0; i < n.childNodes.length; i++) {
        const c = n.childNodes.item(i);
        if (!c || c.nodeType !== 1) continue;
        const el = c as XmlElement;
        if (el.tagName === tag) out.push(el);
        walk(el);
      }
    };
    walk(parent);
    return out;
  }
  private serialize(node: XmlElement): string {
    return new XMLSerializer().serializeToString(node);
  }
}
