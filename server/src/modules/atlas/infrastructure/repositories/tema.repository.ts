import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FoneticaTemaEntity, GramaticaTemaEntity } from '../entities';
import { FoneticaTema, GramaticaTema, LexicoTema } from '../../domain/entities';
import { TemaRepository } from '../../domain/repositories';

@Injectable()
export class TemaTypeOrmRepository implements TemaRepository {
  constructor(
    @InjectRepository(FoneticaTemaEntity)
    private readonly foneticaRepo: Repository<FoneticaTemaEntity>,
    @InjectRepository(GramaticaTemaEntity)
    private readonly gramaticaRepo: Repository<GramaticaTemaEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async listFonetica(): Promise<FoneticaTema[]> {
    const rows = await this.foneticaRepo.find({
      order: { orden: 'ASC', nombre: 'ASC' },
    });
    return rows as FoneticaTema[];
  }

  async listGramatica(): Promise<GramaticaTema[]> {
    const rows = await this.gramaticaRepo.find({
      order: { orden: 'ASC', nombre: 'ASC' },
    });
    return rows as GramaticaTema[];
  }

  async listLexica(): Promise<LexicoTema[]> {
    const rows: any[] = await this.dataSource.query(
      `SELECT id_tema AS "idTema", nombre, orden
       FROM digecu.lexicotema
       ORDER BY orden ASC NULLS LAST, nombre ASC`,
    );
    return rows.map((r) => ({
      idTema: String(r.idTema),
      nombre: r.nombre,
      orden: r.orden,
    }));
  }

  async findFoneticaById(id: string): Promise<FoneticaTema | null> {
    const row = await this.foneticaRepo.findOne({ where: { idTema: id } });
    return (row as FoneticaTema) ?? null;
  }

  async findGramaticaById(id: string): Promise<GramaticaTema | null> {
    const row = await this.gramaticaRepo.findOne({ where: { idTema: id } });
    return (row as GramaticaTema) ?? null;
  }

  async listLocalidadesMapa(): Promise<
    Array<{
      idLocalidad: string;
      nombre: string | null;
      tipo: string | null;
      orden: number | null;
      informantes: number;
    }>
  > {
    const rows: any[] = await this.dataSource.query(
      `SELECT
        l.id_localidad::text AS "idLocalidad",
        l.nombre,
        l.tipo,
        l.orden,
        COUNT(DISTINCT i."idInformante")::int AS informantes
       FROM digecu.localidad l
       JOIN atlas.informante i ON i."localidad_idLocalidad"::bigint = l.id_localidad
       GROUP BY l.id_localidad, l.nombre, l.tipo, l.orden
       ORDER BY l.tipo, l.orden`,
    );
    return rows.map((r) => ({
      idLocalidad: String(r.idLocalidad),
      nombre: r.nombre,
      tipo: r.tipo,
      orden: r.orden,
      informantes: Number(r.informantes),
    }));
  }

  async listByInformante(
    informanteId: string,
    tipo: 'fonetica' | 'gramatica' | 'lexica',
  ): Promise<Array<{ idTema: string; nombre: string | null; orden: number | null }>> {
    if (tipo === 'fonetica') {
      return this.dataSource.query(
        `SELECT ft."idTema" AS "idTema", ft.nombre, ft.orden
         FROM atlas.informante_foneticatema ift
         JOIN atlas.foneticatema ft ON ft."idTema" = ift."foneticaTemas_idTema"
         WHERE ift."informante_idInformante" = $1
         ORDER BY ft.orden ASC NULLS LAST, ft.nombre ASC`,
        [informanteId],
      );
    }
    if (tipo === 'gramatica') {
      return this.dataSource.query(
        `SELECT gt."idTema" AS "idTema", gt.nombre, gt.orden
         FROM atlas.informante_gramaticatema igt
         JOIN atlas.gramaticatema gt ON gt."idTema" = igt."gramaticaTemas_idTema"
         WHERE igt."informante_idInformante" = $1
         ORDER BY gt.orden ASC NULLS LAST, gt.nombre ASC`,
        [informanteId],
      );
    }
    return this.dataSource.query(
      `SELECT lt.id_tema AS "idTema", lt.nombre, lt.orden
       FROM atlas.informante_lexicotema ilt
       JOIN digecu.lexicotema lt ON lt.id_tema = ilt."lexicoTemas_idTema"
       WHERE ilt."informante_idInformante" = $1
       ORDER BY lt.orden ASC NULLS LAST, lt.nombre ASC`,
      [informanteId],
    );
  }
}
