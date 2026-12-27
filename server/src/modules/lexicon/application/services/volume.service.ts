import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VolumeEntity } from '../../infrastructure/persistence/typeorm/entities/volume.entity';
import { VolumeContentEntity } from '../../infrastructure/persistence/typeorm/entities/volume-content.entity';

export interface VolumeDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  methodology: string | null;
  sortOrder: number;
  sourceCount: number;
  entryCount: number;
  senseCount: number;
}

@Injectable()
export class VolumeService {
  constructor(
    @InjectRepository(VolumeEntity)
    private readonly volumesRepo: Repository<VolumeEntity>,
    @InjectRepository(VolumeContentEntity)
    private readonly contentsRepo: Repository<VolumeContentEntity>,
  ) {}

  async list(includeUnpublished = false): Promise<VolumeDto[]> {
    const publishedFilter = includeUnpublished ? '' : 'AND ds.is_published = true';
    const rows: any[] = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id ${publishedFilter}
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       GROUP BY v.id
       ORDER BY v.sort_order ASC, v.title ASC
    `);
    return rows.map((r) => this.mapRow(r));
  }

  async getByIdOrSlug(idOrSlug: string, includeUnpublished = false): Promise<VolumeDto> {
    const publishedFilter = includeUnpublished ? '' : 'AND ds.is_published = true';
    const rows: any[] = await this.volumesRepo.query(`
      SELECT v.id, v.title, v.slug, v.description, v.methodology,
             v.sort_order AS "sortOrder",
             COUNT(DISTINCT ds.id)::int AS "sourceCount",
             COUNT(DISTINCT le.id)::int AS "entryCount",
             COUNT(DISTINCT s.id)::int  AS "senseCount"
        FROM volumes v
        LEFT JOIN dictionary_sources ds ON ds.volume_id = v.id ${publishedFilter}
        LEFT JOIN lexical_entries le   ON le.source_id = ds.id
        LEFT JOIN senses s             ON s.entry_id  = le.id
       WHERE v.id::text = $1 OR v.slug = $1
       GROUP BY v.id
    `, [idOrSlug]);
    if (!rows[0]) throw new NotFoundException(`Volume ${idOrSlug} no encontrado`);
    return this.mapRow(rows[0]);
  }

  async create(dto: {
    title: string; slug: string;
    description?: string | null; methodology?: string | null; sortOrder?: number;
  }): Promise<VolumeEntity> {
    const exists = await this.volumesRepo.findOne({ where: { slug: dto.slug } });
    if (exists) throw new BadRequestException(`Ya existe un volumen con slug "${dto.slug}"`);
    return this.volumesRepo.save(this.volumesRepo.create({
      title: dto.title.trim(),
      slug: dto.slug.trim(),
      description: dto.description ?? null,
      methodology: dto.methodology ?? null,
      sortOrder: dto.sortOrder ?? 0,
    }));
  }

  async update(id: string, dto: Partial<{
    title: string; slug: string;
    description: string | null; methodology: string | null; sortOrder: number;
  }>): Promise<VolumeEntity> {
    const v = await this.volumesRepo.findOne({ where: { id } });
    if (!v) throw new NotFoundException(`Volume ${id} no encontrado`);
    if (dto.title !== undefined) v.title = dto.title.trim();
    if (dto.slug !== undefined) v.slug = dto.slug.trim();
    if (dto.description !== undefined) v.description = dto.description;
    if (dto.methodology !== undefined) v.methodology = dto.methodology;
    if (dto.sortOrder !== undefined) v.sortOrder = dto.sortOrder;
    return this.volumesRepo.save(v);
  }

  async delete(id: string): Promise<void> {
    const v = await this.volumesRepo.findOne({ where: { id } });
    if (!v) throw new NotFoundException(`Volume ${id} no encontrado`);
    await this.volumesRepo.remove(v);
  }

  private mapRow(r: any): VolumeDto {
    return {
      id: r.id, title: r.title, slug: r.slug,
      description: r.description, methodology: r.methodology,
      sortOrder: r.sortOrder,
      sourceCount: Number(r.sourceCount),
      entryCount: Number(r.entryCount),
      senseCount: Number(r.senseCount),
    };
  }

  async listContents(idOrSlug: string): Promise<Array<{
    id: string;
    type: string;
    title: string | null;
    position: number;
    content: string | null;
    updatedAt: Date;
  }>> {
    const v = await this.getByIdOrSlug(idOrSlug);
    return this.contentsRepo.find({
      where: { volumeId: v.id, visible: true },
      order: { position: 'ASC' },
    });
  }

  async getContentByType(idOrSlug: string, type: string) {
    const v = await this.getByIdOrSlug(idOrSlug);
    const items = await this.contentsRepo.find({
      where: { volumeId: v.id, type, visible: true },
      order: { position: 'ASC' },
    });
    if (items.length === 0) {
      throw new NotFoundException(`Contenido "${type}" no encontrado en ${idOrSlug}`);
    }
    return items;
  }

  async listAllContents(idOrSlug: string): Promise<VolumeContentEntity[]> {
    const v = await this.getByIdOrSlug(idOrSlug);
    return this.contentsRepo.find({
      where: { volumeId: v.id },
      order: { position: 'ASC' },
    });
  }

  async updateContent(
    idOrSlug: string,
    contentId: string,
    patch: { title?: string | null; content?: string | null; visible?: boolean },
  ): Promise<VolumeContentEntity> {
    const v = await this.getByIdOrSlug(idOrSlug);
    const item = await this.contentsRepo.findOne({
      where: { id: contentId, volumeId: v.id },
    });
    if (!item) {
      throw new NotFoundException(`Contenido ${contentId} no encontrado en ${idOrSlug}`);
    }
    if (patch.title !== undefined) item.title = patch.title;
    if (patch.content !== undefined) item.content = patch.content;
    if (patch.visible !== undefined) item.visible = patch.visible;
    return this.contentsRepo.save(item);
  }
}
