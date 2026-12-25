import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class DigecuWriteService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  private q<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    return this.ds.query(sql, params);
  }

  private async safe<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    try {
      return await this.q(sql, params);
    } catch (e: any) {
      if (e?.code === '23503') throw new BadRequestException('Referencia inválida');
      if (e?.code === '23505') throw new BadRequestException('Ya existe ese valor');
      throw e;
    }
  }

  private pick(body: any, allowed: string[]) {
    const out: Record<string, any> = {};
    for (const k of allowed) if (k in body) out[k] = body[k];
    return out;
  }

  // ---------- LEMA ----------
  async createLema(body: { lema: string; exclamacion?: boolean }) {
    const [row] = await this.safe(
      `INSERT INTO digecu.lema (lema, exclamacion) VALUES ($1, $2)
       RETURNING id_lema, lema, exclamacion`,
      [body.lema, body.exclamacion ?? false],
    );
    return row;
  }

  async updateLema(id: number, body: { lema?: string; exclamacion?: boolean }) {
    const b = this.pick(body, ['lema', 'exclamacion']);
    const keys = Object.keys(b);
    if (!keys.length) throw new BadRequestException('Sin campos a actualizar');
    const sets = keys.map((k, i) => `${k} = $${i + 2}`);
    const params = [id, ...keys.map((k) => b[k])];
    const res = await this.safe(
      `UPDATE digecu.lema SET ${sets.join(', ')} WHERE id_lema = $1
       RETURNING id_lema, lema, exclamacion`,
      params,
    );
    const row = Array.isArray(res[0]) ? res[0][0] : res[0];
    if (!row) throw new NotFoundException('Lema no encontrado');
    return row;
  }

  async deleteLema(id: number) {
    return this.ds.transaction(async (em) => {
      // 1) M:N links of this lema's definiciones
      for (const t of ['definicion_geosinonimo', 'definicion_variante', 'definicion_localidad']) {
        const col = t === 'definicion_geosinonimo'
          ? 'definicion_id_definicion'
          : t === 'definicion_variante'
            ? 'definicion_id_definicion'
            : 'definicion_id_definicion';
        await em.query(
          `DELETE FROM digecu.${t}
            WHERE ${col} IN (SELECT id_definicion FROM digecu.definicion WHERE lema_id_lema = $1)`,
          [id],
        );
      }
      // 2) Nullify references from OTHER lemas' definiciones
      await em.query(
        `UPDATE digecu.definicion SET referencia_lema_id_lema = NULL
          WHERE referencia_lema_id_lema = $1`, [id],
      );
      await em.query(
        `UPDATE digecu.definicion SET compuesto_id_compuesto = NULL
          WHERE compuesto_id_compuesto IN (SELECT id_compuesto FROM digecu.compuesto WHERE lema_id_lema = $1)`,
        [id],
      );
      await em.query(
        `UPDATE digecu.definicion SET unidad_id_unidad = NULL
          WHERE unidad_id_unidad IN (SELECT id_unidad FROM digecu.unidad WHERE lema_id_lema = $1)`,
        [id],
      );
      // 3) Delete own definiciones + children
      await em.query(`DELETE FROM digecu.definicion WHERE lema_id_lema = $1`, [id]);
      await em.query(`DELETE FROM digecu.compuesto WHERE lema_id_lema = $1`, [id]);
      await em.query(`DELETE FROM digecu.variante WHERE lema_id_lema = $1`, [id]);
      await em.query(`DELETE FROM digecu.geosinonimo WHERE lema_id_lema = $1`, [id]);
      await em.query(`DELETE FROM digecu.unidad WHERE lema_id_lema = $1`, [id]);
      // 4) Delete the lema itself
      const res = await em.query(
        `DELETE FROM digecu.lema WHERE id_lema = $1 RETURNING id_lema`, [id],
      );
      if (!res.length) throw new NotFoundException('Lema no encontrado');
      return { deleted: true };
    });
  }

  // ---------- DEFINICION ----------
  async createDefinicion(lemaId: number, body: any) {
    const [lema] = await this.q(`SELECT id_lema FROM digecu.lema WHERE id_lema = $1`, [lemaId]);
    if (!lema) throw new NotFoundException('Lema no encontrado');
    const fields = this.pick(body, [
      'definicion', 'observacion', 'orden', 'respuesta',
      'compuesto_id_compuesto', 'marca_gramatical_id_marca',
      'pregunta_id_pregunta', 'unidad_id_unidad',
      'referencia_lema_id_lema', 'no_mostrar',
    ]);
    const cols = ['lema_id_lema', ...Object.keys(fields)];
    const vals = [lemaId, ...Object.values(fields)];
    const ph = vals.map((_, i) => `$${i + 1}`);
    const [row] = await this.safe(
      `INSERT INTO digecu.definicion (${cols.join(', ')}) VALUES (${ph.join(', ')}) RETURNING *`,
      vals,
    );
    return row;
  }

  async updateDefinicion(id: number, body: any) {
    const b = this.pick(body, [
      'definicion', 'observacion', 'orden', 'respuesta',
      'compuesto_id_compuesto', 'marca_gramatical_id_marca',
      'pregunta_id_pregunta', 'unidad_id_unidad',
      'referencia_lema_id_lema', 'no_mostrar',
    ]);
    const keys = Object.keys(b);
    if (!keys.length) throw new BadRequestException('Sin campos a actualizar');
    const sets = keys.map((k, i) => `${k} = $${i + 2}`);
    const params = [id, ...keys.map((k) => b[k])];
    const res = await this.safe(
      `UPDATE digecu.definicion SET ${sets.join(', ')} WHERE id_definicion = $1 RETURNING *`,
      params,
    );
    const row = Array.isArray(res[0]) ? res[0][0] : res[0];
    if (!row) throw new NotFoundException('Definición no encontrada');
    return row;
  }

  async deleteDefinicion(id: number) {
    return this.ds.transaction(async (em) => {
      for (const t of ['definicion_geosinonimo', 'definicion_variante', 'definicion_localidad']) {
        await em.query(`DELETE FROM digecu.${t} WHERE definicion_id_definicion = $1`, [id]);
      }
      const res = await em.query(
        `DELETE FROM digecu.definicion WHERE id_definicion = $1 RETURNING id_definicion`, [id],
      );
      if (!res.length) throw new NotFoundException('Definición no encontrada');
      return { deleted: true };
    });
  }

  // ---------- COMPUESTO / VARIANTE / GEOSINONIMO / UNIDAD ----------
  async createHijo(
    kind: 'compuesto' | 'variante' | 'geosinonimo' | 'unidad',
    lemaId: number, body: any,
  ) {
    const [lema] = await this.q(`SELECT id_lema FROM digecu.lema WHERE id_lema = $1`, [lemaId]);
    if (!lema) throw new NotFoundException('Lema no encontrado');

    const map = {
      compuesto: { table: 'compuesto', col: 'compuesto', txt: 'compuesto', extra: ['exclamacion'] },
      variante: { table: 'variante', col: 'variantes_texto', txt: 'variantes_texto', extra: [] },
      geosinonimo: { table: 'geosinonimo', col: 'geosinonimo_texto', txt: 'geosinonimo_texto', extra: [] },
      unidad: { table: 'unidad', col: 'unidad', txt: 'unidad', extra: ['exclamacion'] },
    } as const;

    const def = map[kind];
    const texto = body[def.txt];
    if (!texto) throw new BadRequestException(`Falta ${def.txt}`);
    const cols = [def.col, 'lema_id_lema'];
    const vals: any[] = [texto, lemaId];
    for (const k of def.extra) {
      if (k in body) { cols.push(k); vals.push(body[k]); }
    }
    const ph = vals.map((_, i) => `$${i + 1}`);
    const [row] = await this.safe(
      `INSERT INTO digecu.${def.table} (${cols.join(', ')}) VALUES (${ph.join(', ')}) RETURNING *`,
      vals,
    );
    return row;
  }

  async updateHijo(
    kind: 'compuesto' | 'variante' | 'geosinonimo' | 'unidad',
    id: number, body: any,
  ) {
    const map = {
      compuesto: { table: 'compuesto', idCol: 'id_compuesto', txt: 'compuesto', extra: ['exclamacion'] },
      variante: { table: 'variante', idCol: 'id_variante', txt: 'variantes_texto', extra: [] },
      geosinonimo: { table: 'geosinonimo', idCol: 'id_geosinonimo', txt: 'geosinonimo_texto', extra: [] },
      unidad: { table: 'unidad', idCol: 'id_unidad', txt: 'unidad', extra: ['exclamacion'] },
    } as const;
    const def = map[kind];
    const allowed = [def.txt, ...def.extra];
    const b = this.pick(body, allowed);
    const keys = Object.keys(b);
    if (!keys.length) throw new BadRequestException('Sin campos a actualizar');
    const sets = keys.map((k, i) => `${k} = $${i + 2}`);
    const params = [id, ...keys.map((k) => b[k])];
    const res = await this.safe(
      `UPDATE digecu.${def.table} SET ${sets.join(', ')} WHERE ${def.idCol} = $1 RETURNING *`,
      params,
    );
    const row = Array.isArray(res[0]) ? res[0][0] : res[0];
    if (!row) throw new NotFoundException(`${kind} no encontrado`);
    return row;
  }

  async deleteHijo(
    kind: 'compuesto' | 'variante' | 'geosinonimo' | 'unidad',
    id: number,
  ) {
    return this.ds.transaction(async (em) => {
      const cfg = {
        compuesto: {
          table: 'compuesto', idCol: 'id_compuesto',
          mnTable: null, mnCol: null,
          nullCols: ['compuesto_id_compuesto'],
        },
        variante: {
          table: 'variante', idCol: 'id_variante',
          mnTable: 'definicion_variante', mnCol: 'variante_id_variante',
          nullCols: [],
        },
        geosinonimo: {
          table: 'geosinonimo', idCol: 'id_geosinonimo',
          mnTable: 'definicion_geosinonimo', mnCol: 'geosinonimo_id_geosinonimo',
          nullCols: [],
        },
        unidad: {
          table: 'unidad', idCol: 'id_unidad',
          mnTable: null, mnCol: null,
          nullCols: ['unidad_id_unidad'],
        },
      } as const;
      const c = cfg[kind];
      if (c.mnTable && c.mnCol) {
        await em.query(`DELETE FROM digecu.${c.mnTable} WHERE ${c.mnCol} = $1`, [id]);
      }
      for (const col of c.nullCols) {
        await em.query(`UPDATE digecu.definicion SET ${col} = NULL WHERE ${col} = $1`, [id]);
      }
      const res = await em.query(
        `DELETE FROM digecu.${c.table} WHERE ${c.idCol} = $1 RETURNING ${c.idCol}`, [id],
      );
      if (!res.length) throw new NotFoundException(`${kind} no encontrado`);
      return { deleted: true };
    });
  }

  // ---------- M:N ----------
  async addMn(
    definicionId: number, kind: 'geosinonimo' | 'variante' | 'localidad', targetId: number,
  ) {
    const cfg = {
      geosinonimo: { table: 'definicion_geosinonimo', col: 'geosinonimo_id_geosinonimo' },
      variante: { table: 'definicion_variante', col: 'variante_id_variante' },
      localidad: { table: 'definicion_localidad', col: 'localidad_id_localidad' },
    } as const;
    const c = cfg[kind];
    await this.safe(
      `INSERT INTO digecu.${c.table} (definicion_id_definicion, ${c.col})
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [definicionId, targetId],
    );
    return { added: true };
  }

  async removeMn(
    definicionId: number, kind: 'geosinonimo' | 'variante' | 'localidad', targetId: number,
  ) {
    const cfg = {
      geosinonimo: { table: 'definicion_geosinonimo', col: 'geosinonimo_id_geosinonimo' },
      variante: { table: 'definicion_variante', col: 'variante_id_variante' },
      localidad: { table: 'definicion_localidad', col: 'localidad_id_localidad' },
    } as const;
    const c = cfg[kind];
    const res = await this.q(
      `DELETE FROM digecu.${c.table}
        WHERE definicion_id_definicion = $1 AND ${c.col} = $2
        RETURNING definicion_id_definicion`,
      [definicionId, targetId],
    );
    if (!res.length) throw new NotFoundException('Relación no encontrada');
    return { removed: true };
  }

  // ---------- CATÁLOGOS (admin) ----------
  async createMarca(body: { marca: string; descripcion?: string; orden?: number }) {
    const [row] = await this.safe(
      `INSERT INTO digecu.marcagramatical (marca, descripcion, orden) VALUES ($1, $2, $3)
       RETURNING id_marca, marca, descripcion, orden`,
      [body.marca, body.descripcion, body.orden],
    );
    return row;
  }
  async updateMarca(id: number, body: any) {
    const b = this.pick(body, ['marca', 'descripcion', 'orden']);
    const keys = Object.keys(b);
    if (!keys.length) throw new BadRequestException('Sin cambios');
    const sets = keys.map((k, i) => `${k} = $${i + 2}`);
    const res = await this.safe(
      `UPDATE digecu.marcagramatical SET ${sets.join(', ')} WHERE id_marca = $1 RETURNING *`,
      [id, ...keys.map((k) => b[k])],
    );
    const row = Array.isArray(res[0]) ? res[0][0] : res[0];
    if (!row) throw new NotFoundException('Marca no encontrada');
    return row;
  }
  async deleteMarca(id: number) {
    const [{ n }] = await this.q<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM digecu.definicion WHERE marca_gramatical_id_marca = $1`, [id],
    );
    if (n > 0) throw new BadRequestException(`${n} definición(es) usan esta marca`);
    await this.q(`DELETE FROM digecu.marcagramatical WHERE id_marca = $1`, [id]);
    return { deleted: true };
  }

  async createTema(body: { nombre: string; orden?: number }) {
    const [row] = await this.safe(
      `INSERT INTO digecu.lexicotema (nombre, orden) VALUES ($1, $2) RETURNING id_tema, nombre, orden`,
      [body.nombre, body.orden],
    );
    return row;
  }
  async updateTema(id: number, body: any) {
    const b = this.pick(body, ['nombre', 'orden']);
    const keys = Object.keys(b);
    if (!keys.length) throw new BadRequestException('Sin cambios');
    const sets = keys.map((k, i) => `${k} = $${i + 2}`);
    const res = await this.safe(
      `UPDATE digecu.lexicotema SET ${sets.join(', ')} WHERE id_tema = $1 RETURNING *`,
      [id, ...keys.map((k) => b[k])],
    );
    const row = Array.isArray(res[0]) ? res[0][0] : res[0];
    if (!row) throw new NotFoundException('Tema no encontrado');
    return row;
  }
  async deleteTema(id: number) {
    const [{ n }] = await this.q<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM digecu.lexicopregunta WHERE lexicotema_id_tema = $1`, [id],
    );
    if (n > 0) throw new BadRequestException(`${n} pregunta(s) usan este tema`);
    await this.q(`DELETE FROM digecu.lexicotema WHERE id_tema = $1`, [id]);
    return { deleted: true };
  }
}
