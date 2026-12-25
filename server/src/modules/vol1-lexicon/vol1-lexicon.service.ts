import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class Vol1LexiconService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  private q<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    return this.ds.query(sql, params);
  }

  private extractRow<T = any>(res: any): T | undefined {
    if (!res) return undefined;
    if (Array.isArray(res)) {
      if (res.length === 0) return undefined;
      if (Array.isArray(res[0])) return res[0][0];
      return res[0];
    }
    return res;
  }

  async getSourceInfo(id: string) {
    const [row] = await this.q(
      `SELECT ds.id, ds.title, ds.is_published, ds.volume_id
         FROM dictionary_sources ds
         JOIN volumes v ON v.id = ds.volume_id
        WHERE ds.id = $1 AND v.slug = 'volumen-1'`,
      [id],
    );
    if (!row) throw new NotFoundException('Diccionario no encontrado en Vol I');
    return row;
  }

  async listLemas(sourceId: string, q?: string, page = 1, limit = 50) {
    await this.getSourceInfo(sourceId);
    const p = Math.max(1, page | 0);
    const l = Math.max(1, Math.min(limit | 0, 200));
    const params: any[] = [sourceId];
    let where = 'WHERE l.source_id = $1';
    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      where += ` AND l.texto ILIKE $${params.length}`;
    }
    const [{ n }] = await this.q<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM vol1.lema l ${where}`, params,
    );
    const [{ defens }] = await this.q<{ defens: number }>(
      `SELECT COUNT(*)::int AS defens
         FROM vol1.definicion d
         JOIN vol1.lema l ON l.id = d.lema_id ${where}`,
      params,
    );
    params.push(l, (p - 1) * l);
    const items = await this.q(
      `SELECT l.id, l.texto, l.orden,
              (SELECT count(*)::int FROM vol1.definicion d WHERE d.lema_id = l.id) AS definiciones,
              (SELECT d.definition_html FROM vol1.definicion d
                WHERE d.lema_id = l.id
                ORDER BY d.sense_number, d.id LIMIT 1) AS "definitionPreview"
         FROM vol1.lema l ${where}
        ORDER BY l.texto NULLS LAST, l.orden, l.id
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return { total: n, page: p, limit: l, items, definicionesTotal: defens };
  }

  async getLema(id: string) {
    const [lema] = await this.q(
      `SELECT l.id, l.texto, l.orden, l.source_id, ds.title AS source_title
         FROM vol1.lema l
         JOIN dictionary_sources ds ON ds.id = l.source_id
        WHERE l.id = $1`,
      [id],
    );
    if (!lema) throw new NotFoundException('Lema no encontrado');
    const definiciones = await this.q(
      `SELECT id, sense_number, definition_html
         FROM vol1.definicion
        WHERE lema_id = $1
        ORDER BY sense_number, id`,
      [id],
    );
    return { lema, definiciones };
  }

  async createLema(sourceId: string, texto: string, orden?: number) {
    await this.getSourceInfo(sourceId);
    const [row] = await this.q(
      `INSERT INTO vol1.lema (source_id, texto, orden)
       VALUES ($1, $2, $3) RETURNING id, texto, orden, source_id`,
      [sourceId, texto, orden ?? 0],
    );
    return row;
  }

  async updateLema(id: string, patch: { texto?: string; orden?: number }) {
    const fields: string[] = [];
    const params: any[] = [id];
    if (patch.texto !== undefined) { params.push(patch.texto); fields.push(`texto = $${params.length}`); }
    if (patch.orden !== undefined) { params.push(patch.orden); fields.push(`orden = $${params.length}`); }
    if (!fields.length) return this.getLema(id);
    const res = await this.q(
      `UPDATE vol1.lema SET ${fields.join(', ')} WHERE id = $1
       RETURNING id, texto, orden, source_id`,
      params,
    );
    const row = this.extractRow(res);
    if (!row) throw new NotFoundException('Lema no encontrado');
    return row;
  }

  async deleteLema(id: string) {
    const r = await this.q(`DELETE FROM vol1.lema WHERE id = $1 RETURNING id`, [id]);
    if (!r.length) throw new NotFoundException('Lema no encontrado');
    return { deleted: true };
  }

  async createDefinicion(lemaId: string, senseNumber: number, definitionHtml: string) {
    const [lema] = await this.q(`SELECT id FROM vol1.lema WHERE id = $1`, [lemaId]);
    if (!lema) throw new NotFoundException('Lema no encontrado');
    const [row] = await this.q(
      `INSERT INTO vol1.definicion (lema_id, sense_number, definition_html)
       VALUES ($1, $2, $3) RETURNING id, lema_id, sense_number, definition_html`,
      [lemaId, senseNumber, definitionHtml],
    );
    return row;
  }

  async updateDefinicion(id: string, patch: { sense_number?: number; definition_html?: string }) {
    const fields: string[] = [];
    const params: any[] = [id];
    if (patch.sense_number !== undefined) { params.push(patch.sense_number); fields.push(`sense_number = $${params.length}`); }
    if (patch.definition_html !== undefined) { params.push(patch.definition_html); fields.push(`definition_html = $${params.length}`); }
    if (!fields.length) throw new NotFoundException('Nada que actualizar');
    const res = await this.q(
      `UPDATE vol1.definicion SET ${fields.join(', ')} WHERE id = $1
       RETURNING id, lema_id, sense_number, definition_html`,
      params,
    );
    const row = this.extractRow(res);
    if (!row) throw new NotFoundException('Definición no encontrada');
    return row;
  }

  async deleteDefinicion(id: string) {
    const r = await this.q(`DELETE FROM vol1.definicion WHERE id = $1 RETURNING id`, [id]);
    if (!r.length) throw new NotFoundException('Definición no encontrada');
    return { deleted: true };
  }

  listMarcas() {
    return this.q(
      `SELECT id_marca, css_class, nombre, opciones_data, styles, inner_tag
         FROM vol1.marca ORDER BY id_marca`,
    );
  }

  listTextoEstatico() {
    return this.q(
      `SELECT id, titulo, tipo, posicion, length(contenido) AS len
         FROM vol1.texto_estatico
        ORDER BY posicion NULLS LAST, id`,
    );
  }

  async getTextoEstatico(id: number) {
    const [row] = await this.q(
      `SELECT id, titulo, tipo, posicion, contenido
         FROM vol1.texto_estatico WHERE id = $1`,
      [id],
    );
    if (!row) throw new NotFoundException('Texto no encontrado');
    return row;
  }
}
