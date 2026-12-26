import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FoneticaPreguntaEntity, GramaticaPreguntaEntity } from '../entities';
import { FoneticaPregunta, GramaticaPregunta } from '../../domain/entities';
import {
  Paginated,
  PreguntaFilter,
  PreguntaRepository,
} from '../../domain/repositories';

@Injectable()
export class PreguntaTypeOrmRepository implements PreguntaRepository {
  constructor(
    @InjectRepository(FoneticaPreguntaEntity)
    private readonly foneticaRepo: Repository<FoneticaPreguntaEntity>,
    @InjectRepository(GramaticaPreguntaEntity)
    private readonly gramaticaRepo: Repository<GramaticaPreguntaEntity>,
  ) {}

  async listFonetica(filter: PreguntaFilter): Promise<Paginated<FoneticaPregunta>> {
    const page = Number(filter.page) > 0 ? Number(filter.page) : 1;
    const limit = Number(filter.limit) > 0 ? Number(filter.limit) : 50;
    const qb = this.foneticaRepo.createQueryBuilder('p');
    if (filter.temaId) qb.andWhere('p.tema_idTema = :temaId', { temaId: filter.temaId });
    if (filter.q) qb.andWhere('p.pregunta ILIKE :q', { q: `%${filter.q}%` });
    qb.orderBy('p.orden', 'ASC', 'NULLS LAST').addOrderBy('p.idPregunta', 'ASC');
    qb.skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: data as unknown as FoneticaPregunta[], total, page, limit };
  }

  async listGramatica(filter: PreguntaFilter): Promise<Paginated<GramaticaPregunta>> {
    const page = Number(filter.page) > 0 ? Number(filter.page) : 1;
    const limit = Number(filter.limit) > 0 ? Number(filter.limit) : 50;
    const qb = this.gramaticaRepo.createQueryBuilder('p');
    if (filter.temaId) qb.andWhere('p.tema_idTema = :temaId', { temaId: filter.temaId });
    if (filter.q) qb.andWhere('p.pregunta ILIKE :q', { q: `%${filter.q}%` });
    qb.orderBy('p.orden', 'ASC', 'NULLS LAST').addOrderBy('p.idPregunta', 'ASC');
    qb.skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: data as unknown as GramaticaPregunta[], total, page, limit };
  }

  async findFoneticaById(id: string): Promise<FoneticaPregunta | null> {
    const row = await this.foneticaRepo.findOne({ where: { idPregunta: id } });
    return (row as FoneticaPregunta) ?? null;
  }

  async findGramaticaById(id: string): Promise<GramaticaPregunta | null> {
    const row = await this.gramaticaRepo.findOne({ where: { idPregunta: id } });
    return (row as GramaticaPregunta) ?? null;
  }
}
