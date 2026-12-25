import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class DigecuService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  private q<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    return this.ds.query(sql, params);
  }

  async searchLemas(q?: string, page = 1, limit = 20) {
    const p = Math.max(1, Math.min(page | 0, 1000));
    const l = Math.max(1, Math.min(limit | 0, 100));
    const term = (q ?? '').trim();
    const params: any[] = [];
    let where = '';
    if (term) { where = 'WHERE l.lema ILIKE $1'; params.push(`%${term}%`); }
    const [{ n }] = await this.q<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM digecu.lema l ${where}`, params,
    );
    const items = await this.q(
      `SELECT l.id_lema, l.lema, l.exclamacion,
              (SELECT COUNT(*)::int FROM digecu.definicion d
                 WHERE d.lema_id_lema = l.id_lema) AS definiciones
         FROM digecu.lema l ${where}
        ORDER BY l.lema NULLS LAST, l.id_lema
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, l, (p - 1) * l],
    );
    return { total: n, page: p, limit: l, items };
  }

  async getLemaFicha(id: string) {
    const [lema] = await this.q(
      `SELECT id_lema, lema, exclamacion FROM digecu.lema WHERE id_lema = $1`, [id],
    );
    if (!lema) throw new NotFoundException('Lema no encontrado');

    const defs = await this.q(
      `SELECT d.*,
              m.marca AS marca, m.descripcion AS marca_desc,
              c.compuesto AS compuesto_txt, u.unidad AS unidad_txt,
              p.pregunta, p.subcampo, p.cientifico,
              t.id_tema AS tema_id, t.nombre AS tema_nombre,
              lr.lema AS ref_lema
         FROM digecu.definicion d
         LEFT JOIN digecu.marcagramatical m ON m.id_marca = d.marca_gramatical_id_marca
         LEFT JOIN digecu.compuesto c ON c.id_compuesto = d.compuesto_id_compuesto
         LEFT JOIN digecu.unidad u ON u.id_unidad = d.unidad_id_unidad
         LEFT JOIN digecu.lexicopregunta p ON p.id_pregunta = d.pregunta_id_pregunta
         LEFT JOIN digecu.lexicotema t ON t.id_tema = p.lexicotema_id_tema
         LEFT JOIN digecu.lema lr ON lr.id_lema = d.referencia_lema_id_lema
        WHERE d.lema_id_lema = $1
        ORDER BY d.orden NULLS LAST, d.id_definicion`, [id],
    );
    const ids = defs.map((d: any) => d.id_definicion);
    const empty: [any[], any[], any[]] = [[], [], []];
    const [geos, vars, locs] = ids.length
      ? await Promise.all([
          this.q(`SELECT dg.definicion_id_definicion AS def,
                         g.id_geosinonimo AS id, g.geosinonimo_texto AS txt
                    FROM digecu.definicion_geosinonimo dg
                    JOIN digecu.geosinonimo g
                      ON g.id_geosinonimo = dg.geosinonimo_id_geosinonimo
                   WHERE dg.definicion_id_definicion = ANY($1::bigint[])`, [ids]),
          this.q(`SELECT dv.definicion_id_definicion AS def,
                         v.id_variante AS id, v.variantes_texto AS txt
                    FROM digecu.definicion_variante dv
                    JOIN digecu.variante v ON v.id_variante = dv.variante_id_variante
                   WHERE dv.definicion_id_definicion = ANY($1::bigint[])`, [ids]),
          this.q(`SELECT dl.definicion_id_definicion AS def,
                         l.id_localidad AS id, l.nombre, l.municipio, l.zona,
                         l.tipo, l.provincia_id_provincia, l.pos_x, l.pos_y,
                         l.latitud, l.longitud
                    FROM digecu.definicion_localidad dl
                    JOIN digecu.localidad l ON l.id_localidad = dl.localidad_id_localidad
                   WHERE dl.definicion_id_definicion = ANY($1::bigint[])
                   ORDER BY l.nombre`, [ids]),
        ])
      : empty;
    const group = (rows: any[]) => {
      const m: Record<string, any[]> = {};
      for (const r of rows) (m[String(r.def)] ??= []).push(r);
      return m;
    };
    const gGeo = group(geos), gVar = group(vars), gLoc = group(locs);
    const [comp, varL, geoL, uniL] = await Promise.all([
      this.q(`SELECT id_compuesto, compuesto FROM digecu.compuesto
                 WHERE lema_id_lema = $1 ORDER BY compuesto`, [id]),
      this.q(`SELECT id_variante, variantes_texto FROM digecu.variante
                 WHERE lema_id_lema = $1 ORDER BY variantes_texto`, [id]),
      this.q(`SELECT id_geosinonimo, geosinonimo_texto FROM digecu.geosinonimo
                 WHERE lema_id_lema = $1 ORDER BY geosinonimo_texto`, [id]),
      this.q(`SELECT id_unidad, unidad FROM digecu.unidad WHERE lema_id_lema = $1`, [id]),
    ]);
    return {
      lema,
      definiciones: defs.map((d: any) => ({
        id: d.id_definicion, definicion: d.definicion, observacion: d.observacion,
        orden: d.orden, respuesta: d.respuesta, noMostrar: d.no_mostrar,
        marca: d.marca_gramatical_id_marca
          ? { id: d.marca_gramatical_id_marca, marca: d.marca, descripcion: d.marca_desc }
          : null,
        compuesto: d.compuesto_id_compuesto
          ? { id: d.compuesto_id_compuesto, compuesto: d.compuesto_txt } : null,
        unidad: d.unidad_id_unidad
          ? { id: d.unidad_id_unidad, unidad: d.unidad_txt } : null,
        pregunta: d.pregunta_id_pregunta ? {
          id: d.pregunta_id_pregunta, pregunta: d.pregunta,
          subcampo: d.subcampo, cientifico: d.cientifico,
          tema: d.tema_id ? { id: d.tema_id, nombre: d.tema_nombre } : null,
        } : null,
        referenciaLema: d.referencia_lema_id_lema
          ? { id: d.referencia_lema_id_lema, lema: d.ref_lema } : null,
        geosinonimos: (gGeo[String(d.id_definicion)] ?? []).map((x: any) => ({ id: x.id, texto: x.txt })),
        variantes: (gVar[String(d.id_definicion)] ?? []).map((x: any) => ({ id: x.id, texto: x.txt })),
        localidades: (gLoc[String(d.id_definicion)] ?? []).map((x: any) => ({
          id: x.id, nombre: x.nombre, municipio: x.municipio,
          zona: x.zona, tipo: x.tipo, provinciaId: x.provincia_id_provincia,
          posX: x.pos_x, posY: x.pos_y, latitud: x.latitud, longitud: x.longitud,
        })),
      })),
      compuestos: comp, variantes: varL, geosinonimos: geoL, unidades: uniL,
    };
  }

  async getLocalidadesPorLema(id: string) {
    const [lema] = await this.q(
      `SELECT id_lema, lema FROM digecu.lema WHERE id_lema = $1`, [id]);
    if (!lema) throw new NotFoundException('Lema no encontrado');
    const rows = await this.q(
      `SELECT l.id_localidad AS id, l.nombre, l.municipio, l.zona, l.tipo,
              l.provincia_id_provincia AS provincia_id, p.nombre AS provincia,
              l.pos_x, l.pos_y, l.latitud, l.longitud,
              COUNT(DISTINCT dl.definicion_id_definicion)::int AS definiciones
         FROM digecu.definicion_localidad dl
         JOIN digecu.definicion d ON d.id_definicion = dl.definicion_id_definicion
         JOIN digecu.localidad l ON l.id_localidad = dl.localidad_id_localidad
         LEFT JOIN digecu.provincia p ON p.id_provincia = l.provincia_id_provincia
        WHERE d.lema_id_lema = $1
        GROUP BY l.id_localidad, p.nombre
        ORDER BY definiciones DESC, l.nombre`, [id],
    );
    return { lema, localidades: rows };
  }

  listProvincias() {
    return this.q(
      `SELECT id_provincia, nombre, nombre_antes_76, orden
         FROM digecu.provincia ORDER BY orden NULLS LAST, nombre`);
  }

  listLocalidades(provinciaId?: string) {
    const params: any[] = [];
    const where = provinciaId ? 'WHERE provincia_id_provincia = $1' : '';
    if (provinciaId) params.push(provinciaId);
    return this.q(
      `SELECT id_localidad, nombre, municipio, zona, tipo,
              provincia_id_provincia, pos_x, pos_y, latitud, longitud
         FROM digecu.localidad ${where}
        ORDER BY nombre NULLS LAST`, params);
  }

  listTemas() {
    return this.q(
      `SELECT id_tema, nombre, orden FROM digecu.lexicotema
        ORDER BY orden NULLS LAST, nombre`);
  }

  async searchPreguntas(q?: string, page = 1, limit = 50) {
    const p = Math.max(1, page | 0);
    const l = Math.max(1, Math.min(limit | 0, 200));
    const params: any[] = [];
    let where = '';
    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      where = `WHERE pregunta ILIKE $1`;
    }
    const [{ n }] = await this.q<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM digecu.lexicopregunta ${where}`, params,
    );
    params.push(l, (p - 1) * l);
    const items = await this.q(
      `SELECT id_pregunta, LEFT(pregunta, 140) AS pregunta, lexicotema_id_tema
         FROM digecu.lexicopregunta ${where}
        ORDER BY id_pregunta
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return { total: n, page: p, limit: l, items };
  }

  listMarcas() {
    return this.q(
      `SELECT id_marca, marca, descripcion, orden FROM digecu.marcagramatical
        ORDER BY orden NULLS LAST, marca`);
  }

  async getVisibility(): Promise<{ isPublic: boolean }> {
    const [row] = await this.q<{ is_public: boolean }>(
      `SELECT is_public FROM digecu.settings WHERE id = 1`,
    );
    return { isPublic: !!row?.is_public };
  }

  async setVisibility(isPublic: boolean): Promise<{ isPublic: boolean }> {
    await this.q(
      `INSERT INTO digecu.settings (id, is_public) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET is_public = EXCLUDED.is_public, updated_at = now()`,
      [isPublic],
    );
    return { isPublic };
  }
}
