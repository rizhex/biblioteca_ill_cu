import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AtlasSettingsEntity } from '../entities';
import { AtlasSettings } from '../../domain/entities';
import { SettingsRepository } from '../../domain/repositories';

@Injectable()
export class SettingsTypeOrmRepository implements SettingsRepository {
  constructor(
    @InjectRepository(AtlasSettingsEntity)
    private readonly repo: Repository<AtlasSettingsEntity>,
  ) {}

  async get(): Promise<AtlasSettings> {
    const row = await this.repo.findOne({ where: { id: 1 } });
    if (!row) {
      throw new Error('atlas.settings singleton (id=1) no existe. Corre la migración.');
    }
    return { isPublic: row.isPublic, updatedAt: row.updatedAt };
  }

  async setPublic(isPublic: boolean): Promise<AtlasSettings> {
    await this.repo.update({ id: 1 }, { isPublic, updatedAt: new Date() });
    return this.get();
  }
}
