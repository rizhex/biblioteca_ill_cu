import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FoneticaRespuestaEntity,
  GramaticaRespuestaEntity,
  InformanteEntity,
  LexicoRespuestaEntity,
} from '../entities';
import {
  FoneticaRespuesta,
  GramaticaRespuesta,
  LexicoRespuesta,
} from '../../domain/entities';
import {
  Paginated,
  RespuestaFilter,
  RespuestaRepository,
} from '../../domain/repositories';

type WithInf<T> = T & { informante_nombre?: string | null };

@Injectable()
export class RespuestaTypeOrmRepository implements RespuestaRepository {
  constructor(
    @InjectRepository(FoneticaRespuestaEntity)
    private readonly foneticaRepo: Repository<FoneticaRespuestaEntity>,
    @InjectRepository(GramaticaRespuestaEntity)
    private readonly gramaticaRepo: Repository<GramaticaRespuestaEntity>,
    @InjectRepository(LexicoRespuestaEntity)
    private readonly lexicoRepo: Repository<LexicoRespuestaEntity>,
  ) {}

  private async listWithInf<T extends { idRespuesta: string }>(
    repo: Repository<any>,
    filter: RespuestaFilter,
  ): Promise<Paginated<WithInf<T>>> {
    const page = Number(filter.page) > 0 ? Number(filter.page) : 1;
    const limit = Number(filter.limit) > 0 ? Number(filter.limit) : 50;

    const qb = repo
      .createQueryBuilder('r')
      .leftJoin(InformanteEntity, 'inf', 'inf."idInformante" = r."informante_idInformante"')
      .addSelect('inf.nombre', 'informante_nombre');

    if (filter.informanteId) {
      qb.andWhere('r.informante_idInformante = :i', { i: filter.informanteId });
    }
    if (filter.preguntaId) {
      qb.andWhere('r.pregunta_idPregunta = :p', { p: filter.preguntaId });
    }
    qb.orderBy('r.idRespuesta', 'ASC');
    qb.skip((page - 1) * limit).take(limit);

    const { entities, raw } = await qb.getRawAndEntities();
    const total = await qb.getCount();

    const data = entities.map((e, idx) => ({
      ...(e as any),
      informante_nombre: (raw[idx] as any)?.informante_nombre ?? null,
    }));

    return { data: data as any, total, page, limit };
  }

  listFonetica(filter: RespuestaFilter): Promise<Paginated<WithInf<FoneticaRespuesta>>> {
    return this.listWithInf<FoneticaRespuesta>(this.foneticaRepo, filter);
  }
  listGramatica(filter: RespuestaFilter): Promise<Paginated<WithInf<GramaticaRespuesta>>> {
    return this.listWithInf<GramaticaRespuesta>(this.gramaticaRepo, filter);
  }
  listLexico(filter: RespuestaFilter): Promise<Paginated<WithInf<LexicoRespuesta>>> {
    return this.listWithInf<LexicoRespuesta>(this.lexicoRepo, filter);
  }

  // ---- create ----
  async createFonetica(data: Partial<FoneticaRespuesta>): Promise<FoneticaRespuesta> {
    const e = this.foneticaRepo.create(data as any);
    return (await this.foneticaRepo.save(e)) as unknown as FoneticaRespuesta;
  }
  async createGramatica(data: Partial<GramaticaRespuesta>): Promise<GramaticaRespuesta> {
    const e = this.gramaticaRepo.create(data as any);
    return (await this.gramaticaRepo.save(e)) as unknown as GramaticaRespuesta;
  }
  async createLexico(data: Partial<LexicoRespuesta>): Promise<LexicoRespuesta> {
    const e = this.lexicoRepo.create(data as any);
    return (await this.lexicoRepo.save(e)) as unknown as LexicoRespuesta;
  }

  // ---- update ----
  async updateFonetica(id: string, data: Partial<FoneticaRespuesta>): Promise<FoneticaRespuesta> {
    await this.foneticaRepo.update(id, data as any);
    return (await this.foneticaRepo.findOneOrFail({ where: { idRespuesta: id } })) as unknown as FoneticaRespuesta;
  }
  async updateGramatica(id: string, data: Partial<GramaticaRespuesta>): Promise<GramaticaRespuesta> {
    await this.gramaticaRepo.update(id, data as any);
    return (await this.gramaticaRepo.findOneOrFail({ where: { idRespuesta: id } })) as unknown as GramaticaRespuesta;
  }
  async updateLexico(id: string, data: Partial<LexicoRespuesta>): Promise<LexicoRespuesta> {
    await this.lexicoRepo.update(id, data as any);
    return (await this.lexicoRepo.findOneOrFail({ where: { idRespuesta: id } })) as unknown as LexicoRespuesta;
  }

  // ---- delete ----
  deleteFonetica(id: string): Promise<void> { return this.foneticaRepo.delete(id).then(() => undefined); }
  deleteGramatica(id: string): Promise<void> { return this.gramaticaRepo.delete(id).then(() => undefined); }
  deleteLexico(id: string): Promise<void> { return this.lexicoRepo.delete(id).then(() => undefined); }
}
