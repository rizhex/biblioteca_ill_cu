import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FoneticaRespuestaEntity,
  GramaticaRespuestaEntity,
  InformanteEntity,
  LexicoRespuestaEntity,
} from '../entities';
import { Informante } from '../../domain/entities';
import {
  InformanteFilter,
  InformanteRepository,
  Paginated,
} from '../../domain/repositories';

@Injectable()
export class InformanteTypeOrmRepository implements InformanteRepository {
  constructor(
    @InjectRepository(InformanteEntity)
    private readonly repo: Repository<InformanteEntity>,
    @InjectRepository(FoneticaRespuestaEntity)
    private readonly foneticaRespuestaRepo: Repository<FoneticaRespuestaEntity>,
    @InjectRepository(GramaticaRespuestaEntity)
    private readonly gramaticaRespuestaRepo: Repository<GramaticaRespuestaEntity>,
    @InjectRepository(LexicoRespuestaEntity)
    private readonly lexicoRespuestaRepo: Repository<LexicoRespuestaEntity>,
  ) {}

  async list(filter: InformanteFilter): Promise<Paginated<Informante>> {
    const page = Number(filter.page) > 0 ? Number(filter.page) : 1;
    const limit = Number(filter.limit) > 0 ? Number(filter.limit) : 50;
    const qb = this.repo.createQueryBuilder('i');
    if (filter.q) {
      qb.andWhere(
        '(i.nombre ILIKE :q OR i.entrevistador ILIKE :q OR i.lenguaHabla ILIKE :q)',
        { q: `%${filter.q}%` },
      );
    }
    if (filter.localidadId) {
      qb.andWhere('i.localidad_idLocalidad = :lid', { lid: filter.localidadId });
    }
    qb.orderBy('i.orden', 'ASC', 'NULLS LAST').addOrderBy('i.nombre', 'ASC', 'NULLS LAST');
    qb.skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: data as unknown as Informante[], total, page, limit };
  }

  async findById(id: string): Promise<Informante | null> {
    const row = await this.repo.findOne({ where: { idInformante: id } });
    return (row as unknown as Informante) ?? null;
  }

  async countRespuestas(
    informanteId: string,
  ): Promise<{ fonetica: number; gramatica: number; lexico: number }> {
    const [fonetica, gramatica, lexico] = await Promise.all([
      this.foneticaRespuestaRepo.count({ where: { informante_idInformante: informanteId } }),
      this.gramaticaRespuestaRepo.count({ where: { informante_idInformante: informanteId } }),
      this.lexicoRespuestaRepo.count({ where: { informante_idInformante: informanteId } }),
    ]);
    return { fonetica, gramatica, lexico };
  }

  async create(data: Partial<Informante>): Promise<Informante> {
    const entity = this.repo.create(data as any);
    const saved = await this.repo.save(entity);
    return saved as unknown as Informante;
  }

  async update(id: string, data: Partial<Informante>): Promise<Informante> {
    await this.repo.update(id, data as any);
    const updated = await this.repo.findOneOrFail({ where: { idInformante: id } });
    return updated as unknown as Informante;
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
