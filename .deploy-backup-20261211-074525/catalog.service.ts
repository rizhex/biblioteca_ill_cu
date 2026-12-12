import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GrammaticalCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from '../../infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from '../../infrastructure/persistence/typeorm/entities/geographic-usage.entity';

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
}
