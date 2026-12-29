import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';

const ALLOWED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_SIZE = 5 * 1024 * 1024;

export type PhotoKind = 'cover' | 'author';

@Injectable()
export class SourcePhotoService {
  private readonly photosDir: string;

  constructor(
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
  ) {
    this.photosDir =
      process.env.SOURCE_PHOTOS_DIR ||
      path.resolve(process.cwd(), '..', 'static', 'source-photos');
  }

  private ensureDir() {
    if (!fs.existsSync(this.photosDir)) {
      fs.mkdirSync(this.photosDir, { recursive: true });
    }
  }

  listBank(): string[] {
    this.ensureDir();
    return fs
      .readdirSync(this.photosDir)
      .filter((f) => {
        const ext = f.split('.').pop()?.toLowerCase() ?? '';
        return ALLOWED_EXT.has(ext);
      })
      .sort();
  }

  async uploadAndAssign(
    sourceId: string,
    kind: PhotoKind,
    buffer: Buffer,
    originalName: string,
  ): Promise<{ filename: string }> {
    const ext = originalName.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXT.has(ext)) {
      throw new BadRequestException(
        `Extensión no permitida: .${ext}. Permitidas: ${[...ALLOWED_EXT].join(', ')}`,
      );
    }
    if (buffer.length > MAX_SIZE) {
      throw new BadRequestException(
        `Archivo demasiado grande (${(buffer.length / 1024 / 1024).toFixed(1)} MB). Máximo 5 MB`,
      );
    }
    this.ensureDir();
    const filename = `${randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(this.photosDir, filename), buffer);
    await this.setField(sourceId, kind, filename);
    return { filename };
  }

  async assignFromBank(
    sourceId: string,
    kind: PhotoKind,
    filename: string,
  ): Promise<{ filename: string }> {
    if (!filename || filename.includes('/') || filename.includes('..')) {
      throw new BadRequestException('Nombre de archivo inválido');
    }
    if (!fs.existsSync(path.join(this.photosDir, filename))) {
      throw new NotFoundException(`Archivo ${filename} no encontrado en el banco`);
    }
    await this.setField(sourceId, kind, filename);
    return { filename };
  }

  async removePhoto(sourceId: string, kind: PhotoKind): Promise<{ ok: true }> {
    await this.setField(sourceId, kind, null);
    return { ok: true };
  }

  private async setField(
    sourceId: string,
    kind: PhotoKind,
    filename: string | null,
  ): Promise<void> {
    const src = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!src) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (kind === 'cover') src.coverFilename = filename;
    else src.authorPhotoFilename = filename;
    await this.sourcesRepo.save(src);
  }
}
