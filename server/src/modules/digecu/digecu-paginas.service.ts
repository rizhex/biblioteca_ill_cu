import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface PaginaHtml {
  codigo: string;
  titulo: string | null;
  contenido: string | null;
}

const DIGECU_CODIGOS = ['generalidades', 'caracteristicas', 'abreviaturas', 'acerca'];

@Injectable()
export class DigecuPaginasService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(): Promise<PaginaHtml[]> {
    return this.dataSource.query(
      `SELECT codigo, titulo, contenido
       FROM atlas.paginahtml
       WHERE codigo = ANY($1)
       ORDER BY array_position($1::text[], codigo)`,
      [DIGECU_CODIGOS],
    );
  }

  async findByCodigo(codigo: string): Promise<PaginaHtml | null> {
    const rows: PaginaHtml[] = await this.dataSource.query(
      `SELECT codigo, titulo, contenido FROM atlas.paginahtml WHERE codigo = $1`,
      [codigo],
    );
    return rows[0] ?? null;
  }

  async update(codigo: string, data: { contenido?: string; titulo?: string }): Promise<PaginaHtml | null> {
    const sets: string[] = [];
    const params: any[] = [];
    let i = 1;
    if (data.contenido !== undefined) { sets.push(`contenido = $${i++}`); params.push(data.contenido); }
    if (data.titulo !== undefined) { sets.push(`titulo = $${i++}`); params.push(data.titulo); }
    if (sets.length === 0) return this.findByCodigo(codigo);
    params.push(codigo);
    await this.dataSource.query(
      `UPDATE atlas.paginahtml SET ${sets.join(', ')} WHERE codigo = $${i}`,
      params,
    );
    return this.findByCodigo(codigo);
  }
}
