import { OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
export declare class AuthSeedService implements OnApplicationBootstrap {
    private readonly repo;
    private readonly config;
    private readonly logger;
    constructor(repo: Repository<UserEntity>, config: ConfigService);
    onApplicationBootstrap(): Promise<void>;
}
