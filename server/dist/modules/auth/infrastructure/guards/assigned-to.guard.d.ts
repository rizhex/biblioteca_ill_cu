import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource, Repository } from 'typeorm';
import { DictionarySourceEntity } from '../../../lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity';
export declare class AssignedToGuard implements CanActivate {
    private readonly reflector;
    private readonly dataSource;
    private readonly sourcesRepo;
    constructor(reflector: Reflector, dataSource: DataSource, sourcesRepo: Repository<DictionarySourceEntity>);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private resolveSourceId;
}
