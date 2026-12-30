import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { SourcePhotoEntity } from '../../infrastructure/persistence/typeorm/entities/source-photo.entity';

const ALLOWED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_SIZE = 5 * 1024 * 1024;

export type PhotoKind = 'cover' | 'author';

function contentTypeForExt(ext: string): string {
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'application/octet-stream';
}

@Injectable()
export class SourcePhotoService {
  constructor(
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
    @InjectRepository(SourcePhotoEntity)
    private readonly photosRepo: Repository<SourcePhotoEntity>,
  ) {}

  async listBank(): Promise<string[]> {
    const rows = await this.photosRepo.find({
      order: { filename: 'ASC' },
    });
    return rows.map((r) => r.filename);
  }

  async getPhotoData(filename: string): Promise<{ data: Buffer; contentType: string } | null> {
    const photo = await this.photosRepo.findOne({ where: { filename } });
    if (!photo) return null;
    return { data: photo.data, contentType: photo.contentType };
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
    const filename = `${randomUUID()}.${ext}`;
    const photo = this.photosRepo.create({
      filename,
      contentType: contentTypeForExt(ext),
      sizeBytes: buffer.length,
      data: buffer,
    });
    await this.photosRepo.save(photo);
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
    const exists = await this.photosRepo.exists({ where: { filename } });
    if (!exists) {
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
