import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

@Injectable()
export class AuthSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthSeedService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = this.config.get<string>('ADMIN_EMAIL')?.toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn('ADMIN_EMAIL/ADMIN_PASSWORD no configurados. No se siembra admin.');
      return;
    }
    const existing = await this.repo.findOne({ where: { email } });
    if (existing) {
      this.logger.log(`Admin ya existe: ${email}`);
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await this.repo.save(
      this.repo.create({ email, passwordHash, role: UserRole.SuperAdmin, isActive: true }),
    );
    this.logger.warn(`Admin sembrado: ${email}. CAMBIA LA CONTRASEÑA en producción.`);
  }
}
