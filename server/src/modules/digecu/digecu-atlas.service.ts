import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface AtlasRespuestasForLema {
  total: number;
  preguntas: Array<{
    idPregunta: string;
    pregunta: string | null;
    total: number;
  }>;
}

@Injectable()
export class DigecuAtlasService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async getAtlasRespuestasForLema(lemaId: string): Promise<AtlasRespuestasForLema> {
    const rows: Array<{ idPregunta: string; pregunta: string | null; total: number }> =
      await this.dataSource.query(
        `
        SELECT
          p.id_pregunta::text AS "idPregunta",
          p.pregunta,
          COUNT(r."idRespuesta")::int AS total
        FROM digecu.definicion d
        JOIN digecu.lexicopregunta p ON p.id_pregunta = d.pregunta_id_pregunta
        LEFT JOIN atlas.lexicorespuesta r ON r."pregunta_idPregunta" = p.id_pregunta
        WHERE d.lema_id_lema = $1 AND d.pregunta_id_pregunta IS NOT NULL
        GROUP BY p.id_pregunta, p.pregunta
        ORDER BY total DESC, p.id_pregunta ASC
        `,
        [lemaId],
      );

    const total = rows.reduce((acc, r) => acc + (r.total ?? 0), 0);
    return { total, preguntas: rows };
  }
}
