import { InjectDataSource } from '@nestjs/typeorm';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface MapaDinamicoLocalidad {
  localidadId: string;
  nombre: string | null;
  lon: number;
  lat: number;
  orden: number | null;
  count: number;
}

export interface MapaDinamicoVariante {
  label: string;
  color: string;
  total: number;
  localidades: MapaDinamicoLocalidad[];
}

export interface MapaDinamicoResponse {
  preguntaId: string;
  pregunta: string | null;
  total: number;
  variantes: MapaDinamicoVariante[];
  otras: MapaDinamicoVariante | null;
}

const COLORS = ['#2F7CF9', '#E92C32', '#3CD468', '#FBB203', '#32D4E5'];
const OTRAS_COLOR = '#999999';
const TOP_N = 5;
const GRUPO_MAP: Record<string, string> = {
  '1': '1er Grupo',
  '2': '2do Grupo',
  '3': '3er Grupo',
};

@Injectable()
export class AtlasMapaDinamicoService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async getMapa(preguntaId: string, grupo: string, clase: string): Promise<MapaDinamicoResponse> {
    if (clase !== 'Rural' && clase !== 'Urbano') clase = 'Rural';
    const grupoFilter = GRUPO_MAP[grupo] ?? null;

    const preguntaRows: Array<{ pregunta: string | null }> = await this.dataSource.query(
      `SELECT pregunta FROM digecu.lexicopregunta WHERE id_pregunta = $1`,
      [preguntaId],
    );
    const pregunta = preguntaRows[0]?.pregunta ?? null;

    const rows: Array<{
      variante: string;
      localidad_id: string;
      nombre: string | null;
      lon: number;
      lat: number;
      orden: number | null;
      count: number;
    }> = await this.dataSource.query(
      `
      SELECT
        COALESCE(NULLIF(r."respuestaLexico", ''), NULLIF(r."respuestaOriginal", '')) AS variante,
        l.id_localidad::text AS localidad_id,
        l.nombre,
        l.pos_x::float8 AS lon,
        (-l.pos_y)::float8 AS lat,
        l.orden,
        COUNT(*)::int AS count
      FROM atlas.lexicorespuesta r
      JOIN atlas.informante i ON i."idInformante" = r."informante_idInformante"
      JOIN digecu.localidad l ON l.id_localidad = i."localidad_idLocalidad"
      WHERE r."pregunta_idPregunta" = $1
        AND l.tipo = $2
        AND ($3::text IS NULL OR i."grupoEtario" = $3)
        AND COALESCE(NULLIF(r."respuestaLexico", ''), NULLIF(r."respuestaOriginal", '')) IS NOT NULL
      GROUP BY variante, l.id_localidad, l.nombre, l.pos_x, l.pos_y, l.orden
      ORDER BY count DESC
      `,
      [preguntaId, clase, grupoFilter],
    );

    const byVariante = new Map<string, { total: number; localidades: MapaDinamicoLocalidad[] }>();
    for (const r of rows) {
      if (!byVariante.has(r.variante)) byVariante.set(r.variante, { total: 0, localidades: [] });
      const e = byVariante.get(r.variante)!;
      e.total += r.count;
      e.localidades.push({
        localidadId: r.localidad_id,
        nombre: r.nombre,
        lon: r.lon,
        lat: r.lat,
        orden: r.orden,
        count: r.count,
      });
    }

    const sorted = Array.from(byVariante.entries()).sort((a, b) => b[1].total - a[1].total);
    const topN = sorted.slice(0, TOP_N);
    const rest = sorted.slice(TOP_N);

    const variantes: MapaDinamicoVariante[] = topN.map(([label, data], i) => ({
      label,
      color: COLORS[i] ?? OTRAS_COLOR,
      total: data.total,
      localidades: data.localidades,
    }));

    let otras: MapaDinamicoVariante | null = null;
    if (rest.length > 0) {
      const totalOtras = rest.reduce((a, [, d]) => a + d.total, 0);
      const locMap = new Map<string, MapaDinamicoLocalidad>();
      for (const [, d] of rest) {
        for (const loc of d.localidades) {
          const ex = locMap.get(loc.localidadId);
          if (ex) ex.count += loc.count;
          else locMap.set(loc.localidadId, { ...loc });
        }
      }
      otras = {
        label: 'Otras',
        color: OTRAS_COLOR,
        total: totalOtras,
        localidades: Array.from(locMap.values()),
      };
    }

    const total = variantes.reduce((a, v) => a + v.total, 0) + (otras?.total ?? 0);
    return { preguntaId, pregunta, total, variantes, otras };
  }
}
