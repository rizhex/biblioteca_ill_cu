import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  ASSIGNED_TO_KEY, AssignedToMetadata,
} from '../decorators/assigned-to.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { DictionarySourceEntity } from '../../../lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity';

@Injectable()
export class AssignedToGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = this.reflector.get<AssignedToMetadata | undefined>(
      ASSIGNED_TO_KEY,
      context.getHandler(),
    );
    if (!meta) return true;

    const req = context.switchToHttp().getRequest();
    const user: JwtPayload | undefined = req.user;
    if (!user) throw new ForbiddenException('No autenticado');
    if (user.role === UserRole.Admin) return true;

    const id = req.params?.[meta.paramName];
    if (!id) throw new ForbiddenException(`Falta el parámetro "${meta.paramName}" en la ruta`);

    const sourceId = await this.resolveSourceId(meta.kind, id);
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (source.assignedEditorId !== user.sub) {
      throw new ForbiddenException('No tienes acceso a este diccionario');
    }
    return true;
  }

  private async resolveSourceId(kind: string, id: string): Promise<string> {
    if (kind === 'source') return id;

    const query = {
      entry: `SELECT source_id FROM lexical_entries WHERE id = $1`,
      sense: `SELECT e.source_id FROM senses s
              JOIN lexical_entries e ON e.id = s.entry_id WHERE s.id = $1`,
      headword: `SELECT e.source_id FROM headwords h
                 JOIN lexical_entries e ON e.id = h.entry_id WHERE h.id = $1`,
      crossReference: `SELECT e.source_id FROM cross_references c
                       JOIN senses s ON s.id = c.sense_id
                       JOIN lexical_entries e ON e.id = s.entry_id
                       WHERE c.id = $1`,
    }[kind];

    if (!query) {
      throw new ForbiddenException(`Tipo de recurso desconocido: ${kind}`);
    }
    const rows: { source_id: string }[] = await this.dataSource.query(query, [id]);
    if (!rows[0]?.source_id) {
      throw new NotFoundException(`Recurso ${kind}/${id} no encontrado`);
    }
    return rows[0].source_id;
  }
}
