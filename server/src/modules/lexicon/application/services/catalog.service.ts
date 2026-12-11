import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CatalogEntryDto, CatalogsResponseDto } from '../dto/catalog.dto';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(GrammaticalCategoryEntity)
    private readonly gramRepo: Repository<GrammaticalCategoryEntity>,
    @InjectRepository(SemanticCategoryEntity)
    private readonly semRepo: Repository<SemanticCategoryEntity>,
    @InjectRepository(GeographicUsageEntity)
    private readonly geoRepo: Repository<GeographicUsageEntity>,
  ) {}

  // ---- upserts (usados por import y write) ----

  async upsertGrammatical(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.gramRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.gramRepo.save(
      this.gramRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }

  async upsertSemantic(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.semRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.semRepo.save(
      this.semRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }

  async upsertGeographic(code: string | null): Promise<string | null> {
    if (!code) return null;
    const trimmed = code.trim();
    if (!trimmed) return null;
    const existing = await this.geoRepo.findOne({ where: { code: trimmed } });
    if (existing) return existing.id;
    const saved = await this.geoRepo.save(
      this.geoRepo.create({ code: trimmed, label: trimmed }),
    );
    return saved.id;
  }

  // ---- catálogos ----

  async listAll(): Promise<CatalogsResponseDto> {
    const [g, s, geo] = await Promise.all([
      this.gramRepo.find({ order: { code: 'ASC' } }),
      this.semRepo.find({ order: { code: 'ASC' } }),
      this.geoRepo.find({ order: { code: 'ASC' } }),
    ]);
    const map = (r: GrammaticalCategoryEntity | SemanticCategoryEntity | GeographicUsageEntity): CatalogEntryDto => ({
      id: r.id,
      code: r.code,
      label: r.label,
    });
    return {
      grammatical: g.map(map),
      semantic: s.map(map),
      geographic: geo.map(map),
    };
  }

  async createSemanticCategory(code: string): Promise<CatalogEntryDto> {
    const trimmed = code.trim();
    if (!trimmed) throw new Error('El código no puede estar vacío');
    const existing = await this.semRepo.findOne({ where: { code: trimmed } });
    if (existing) return { id: existing.id, code: existing.code, label: existing.label };
    const saved = await this.semRepo.save(
      this.semRepo.create({ code: trimmed, label: trimmed }),
    );
    return { id: saved.id, code: saved.code, label: saved.label };
  }

  async createGeographicUsage(code: string): Promise<CatalogEntryDto> {
    const trimmed = code.trim();
    if (!trimmed) throw new Error('El código no puede estar vacío');
    const existing = await this.geoRepo.findOne({ where: { code: trimmed } });
    if (existing) return { id: existing.id, code: existing.code, label: existing.label };
    const saved = await this.geoRepo.save(
      this.geoRepo.create({ code: trimmed, label: trimmed }),
    );
    return { id: saved.id, code: saved.code, label: saved.label };
  }
}
