import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginaHtmlEntity } from '../entities';
import { PaginaHtml } from '../../domain/entities';
import { PaginaHtmlRepository } from '../../domain/repositories';

@Injectable()
export class PaginaHtmlTypeOrmRepository implements PaginaHtmlRepository {
  constructor(
    @InjectRepository(PaginaHtmlEntity)
    private readonly repo: Repository<PaginaHtmlEntity>,
  ) {}

  async list(): Promise<PaginaHtml[]> {
    return (await this.repo.find({ order: { codigo: 'ASC' } })) as unknown as PaginaHtml[];
  }

  async findByCodigo(codigo: string): Promise<PaginaHtml | null> {
    const row = await this.repo.findOne({ where: { codigo } });
    return (row as unknown as PaginaHtml) ?? null;
  }

  async create(data: Partial<PaginaHtml>): Promise<PaginaHtml> {
    const entity = this.repo.create(data as any);
    return (await this.repo.save(entity)) as unknown as PaginaHtml;
  }

  async update(codigo: string, data: Partial<PaginaHtml>): Promise<PaginaHtml> {
    await this.repo.update({ codigo }, data as any);
    return (await this.repo.findOneOrFail({ where: { codigo } })) as unknown as PaginaHtml;
  }

  async delete(codigo: string): Promise<void> {
    await this.repo.delete({ codigo });
  }
}
