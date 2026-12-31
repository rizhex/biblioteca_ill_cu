import { Module } from '@nestjs/common';
import { DigecuModule } from './modules/digecu/digecu.module';
import { Vol1LexiconModule } from './modules/vol1-lexicon/vol1-lexicon.module';
import { AtlasModule } from './modules/atlas/atlas.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LexiconModule } from './modules/lexicon/lexicon.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/infrastructure/guards/roles.guard';
import { ProjectGuard } from './modules/auth/infrastructure/guards/project.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // Rate-limit global: 300 req/min por IP. Login se restringe aparte a 10/min.
    // En producción detrás de proxy, configurar app.set('trust proxy', 1)
    // en main.ts para que el identificador sea la IP real, no la del proxy.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'postgres',
        host: c.get('DB_HOST'),
        port: Number(c.get('DB_PORT') ?? 5432),
        username: c.get('DB_USER'),
        password: c.get('DB_PASSWORD'),
        database: c.get('DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    AuthModule,
    LexiconModule,
    DigecuModule,
    Vol1LexiconModule,
    AtlasModule,
  ],
  providers: [
    // Orden importante: Throttler va primero para que aplique antes que auth/roles.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ProjectGuard },
  ],
})
export class AppModule {}
