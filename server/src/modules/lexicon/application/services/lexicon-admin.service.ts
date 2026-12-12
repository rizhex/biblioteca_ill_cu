import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { UserEntity } from '../../../auth/infrastructure/persistence/typeorm/entities/user.entity';
import { UserRole } from '../../../auth/infrastructure/persistence/typeorm/entities/user.model';

export interface AssignEditorResponse {
  sourceId: string;
  assignedEditor: { id: string; email: string } | null;
}

@Injectable()
export class LexiconAdminService {
  constructor(
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
  ) {}

  async assignEditor(sourceId: string, userId: string): Promise<AssignEditorResponse> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);

    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User ${userId} no encontrado`);
    if (user.role !== UserRole.Editor) {
      throw new BadRequestException('Solo se puede asignar usuarios con rol "editor"');
    }
    if (!user.isActive) throw new BadRequestException('El usuario está desactivado');

    source.assignedEditorId = userId;
    await this.sourcesRepo.save(source);
    return {
      sourceId,
      assignedEditor: { id: user.id, email: user.email },
    };
  }

  async unassignEditor(sourceId: string): Promise<AssignEditorResponse> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    source.assignedEditorId = null;
    await this.sourcesRepo.save(source);
    return { sourceId, assignedEditor: null };
  }

  async myAssignments(userId: string): Promise<DictionarySourceEntity[]> {
    return this.sourcesRepo.find({
      where: { assignedEditorId: userId },
      order: { createdAt: 'DESC' },
    });
  }

  async setSourcePublished(sourceId: string, isPublished: boolean): Promise<{ sourceId: string; isPublished: boolean }> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    source.isPublished = isPublished;
    await this.sourcesRepo.save(source);
    return { sourceId, isPublished };
  }
}
