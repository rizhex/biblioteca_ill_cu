#!/usr/bin/env bash
set -euo pipefail

echo "================================================================"
echo "  Hardening: isActive check + change-password + rate-limit"
echo "================================================================"

AUTH="src/modules/auth"

# ------------------------------------------------------------------
echo "[1/5] Instalando @nestjs/throttler..."
npm install @nestjs/throttler

# ------------------------------------------------------------------
echo "[2/5] JwtAuthGuard con chequeo isActive + caché 60s"
# ------------------------------------------------------------------
cat > "$AUTH/infrastructure/guards/jwt-auth.guard.ts" <<'EOF'
import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';
import { UsersService } from '../../application/services/users.service';

interface ActiveCacheEntry {
  isActive: boolean;
  expiresAt: number;
}

const ACTIVE_CACHE_TTL_MS = 60_000;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  /**
   * Caché en memoria del estado isActive por userId.
   * Trade-off: hasta 60s de staleness al desactivar/reactivar.
   * Evita un SELECT por cada request.
   */
  private readonly activeCache = new Map<string, ActiveCacheEntry>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Falta el token Bearer');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) throw new UnauthorizedException('Token vacío');

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    // Defensa: el token puede ser válido pero el usuario pudo ser desactivado.
    const isActive = await this.isUserActive(payload.sub);
    if (!isActive) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    req.user = payload;
    return true;
  }

  private async isUserActive(userId: string): Promise<boolean> {
    const now = Date.now();
    const cached = this.activeCache.get(userId);
    if (cached && cached.expiresAt > now) return cached.isActive;

    const user = await this.users.findById(userId);
    const isActive = !!user?.isActive;
    this.activeCache.set(userId, {
      isActive,
      expiresAt: now + ACTIVE_CACHE_TTL_MS,
    });
    return isActive;
  }
}
EOF

# ------------------------------------------------------------------
echo "[3/5] ChangePasswordDto + método en UsersService"
# ------------------------------------------------------------------
cat > "$AUTH/application/dto/change-password.dto.ts" <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty()
  @IsString() @MinLength(6)
  currentPassword!: string;

  @ApiProperty()
  @IsString() @MinLength(6)
  newPassword!: string;
}
EOF

cat > "$AUTH/application/services/users.service.ts" <<'EOF'
import {
  ConflictException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const email = dto.email.toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email ya registrado');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.repo.save(
      this.repo.create({ email, passwordHash, role: dto.role, isActive: true }),
    );
    return this.toDto(user);
  }

  async list(): Promise<UserResponseDto[]> {
    const users = await this.repo.find({ order: { createdAt: 'DESC' } });
    return users.map((u) => this.toDto(u));
  }

  async toggleActive(id: string): Promise<UserResponseDto> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} no encontrado`);
    user.isActive = !user.isActive;
    await this.repo.save(user);
    return this.toDto(user);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.repo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Contraseña actual incorrecta');

    if (currentPassword === newPassword) {
      throw new ConflictException('La nueva contraseña debe ser distinta');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await this.repo.save(user);
  }

  private toDto(u: UserEntity): UserResponseDto {
    return { id: u.id, email: u.email, role: u.role, isActive: u.isActive };
  }
}
EOF

# ------------------------------------------------------------------
echo "[4/5] AuthController: PATCH /me/password + throttle en /login"
# ------------------------------------------------------------------
cat > "$AUTH/auth.controller.ts" <<'EOF'
import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './application/services/auth.service';
import { UsersService } from './application/services/users.service';
import { LoginDto } from './application/dto/login.dto';
import { CreateUserDto } from './application/dto/create-user.dto';
import { ChangePasswordDto } from './application/dto/change-password.dto';
import { UserResponseDto } from './application/dto/user-response.dto';
import { AuthResponseDto } from './application/dto/auth-response.dto';
import { Public } from './infrastructure/decorators/public.decorator';
import { Roles } from './infrastructure/decorators/roles.decorator';
import { CurrentUser } from './infrastructure/decorators/current-user.decorator';
import type { JwtPayload } from './infrastructure/jwt/jwt-payload.interface';
import { UserRole } from './infrastructure/persistence/typeorm/entities/user.model';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @ApiOperation({ summary: 'Login y obtención de JWT (máx 10 intentos/min por IP)' })
  login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.auth.login(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Datos del usuario autenticado' })
  me(@CurrentUser() user: JwtPayload) {
    return { id: user.sub, email: user.email, role: user.role };
  }

  @Patch('me/password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar la propia contraseña' })
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ changed: true }> {
    await this.users.changePassword(user.sub, dto.currentPassword, dto.newPassword);
    return { changed: true };
  }

  @Roles(UserRole.Admin)
  @Get('users')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar usuarios (admin)' })
  listUsers(): Promise<UserResponseDto[]> {
    return this.users.list();
  }

  @Roles(UserRole.Admin)
  @Post('users')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear usuario (admin)' })
  createUser(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    return this.users.create(dto);
  }

  @Roles(UserRole.Admin)
  @Patch('users/:id/toggle-active')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activar/desactivar usuario (admin)' })
  toggleActive(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponseDto> {
    return this.users.toggleActive(id);
  }
}
EOF

# ------------------------------------------------------------------
echo "[5/5] app.module.ts: ThrottlerModule + ThrottlerGuard"
# ------------------------------------------------------------------
cp src/app.module.ts "src/app.module.ts.bak.$(date +%s)"

cat > src/app.module.ts <<'EOF'
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LexiconModule } from './modules/lexicon/lexicon.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/infrastructure/guards/roles.guard';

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
  ],
  providers: [
    // Orden importante: Throttler va primero para que aplique antes que auth/roles.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
EOF

# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  LISTO"
echo "================================================================"
cat <<'EOF'

Reinicia el server:
  npm run start:dev

Pruebas de humo:

  1) Rate-limit en login (10/min):
       for i in $(seq 1 12); do
         curl -s -o /dev/null -w "%{http_code}\n" \
           -X POST http://localhost:3000/api/auth/login \
           -H "Content-Type: application/json" \
           -d '{"email":"admin@ill.cu","password":"wrong"}'
       done
     Deberías ver: 401, 401, ..., 401 (hasta 10), y luego 429 a partir del 11.

     ⚠️ Si estás probando desde localhost y hay otros devs, comparten
     el mismo "IP" para el throttler → 10/min para todos. Si molesta,
     sube el límite temporalmente o reinicia el server (el throttler
     es en memoria).

  2) Cambio de contraseña:
       TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
         -H "Content-Type: application/json" \
         -d '{"email":"admin@ill.cu","password":"admin123"}' | jq -r .accessToken)

       curl -X PATCH http://localhost:3000/api/auth/me/password \
         -H "Authorization: Bearer $TOKEN" \
         -H "Content-Type: application/json" \
         -d '{"currentPassword":"admin123","newPassword":"nuevo123"}'
       # → {"changed":true}

       # Login con la nueva:
       curl -X POST http://localhost:3000/api/auth/login \
         -H "Content-Type: application/json" \
         -d '{"email":"admin@ill.cu","password":"nuevo123"}'
       # → 200 + token

       # Contraseña incorrecta:
       curl -X PATCH http://localhost:3000/api/auth/me/password \
         -H "Authorization: Bearer $TOKEN" \
         -H "Content-Type: application/json" \
         -d '{"currentPassword":"mala","newPassword":"otra123"}'
       # → 401

  3) isActive check:
       # Admin crea editor y le asigna un source
       # Editor se loguea → EDITOR_TOKEN
       # Verifica que funciona:
       curl -H "Authorization: Bearer $EDITOR_TOKEN" \
         http://localhost:3000/api/lexicon/me/assignments

       # Admin desactiva editor:
       curl -X PATCH http://localhost:3000/api/auth/users/$EDITOR_ID/toggle-active \
         -H "Authorization: Bearer $TOKEN"

       # Espera 61s (por la caché). Luego:
       curl -H "Authorization: Bearer $EDITOR_TOKEN" \
         http://localhost:3000/api/lexicon/me/assignments
       # → 401 "Usuario desactivado"

     Si quieres saltarte la espera para probar: reinicia el server
     (la caché es en memoria).

Notas de operación:

  • El caché de isActive es POR PROCESO. Con múltiples réplicas,
    cada una tiene la suya. Para dev/uso interno con 1 instancia, OK.
  • El throttler también es en memoria. Mismo trade-off: 1 instancia OK.
  • Para producción multiréplica → Redis como storage compartido
    (ThrottlerModule con ThrottlerStorageRedisService y un UserCache
    respaldado por Redis). Fuera del alcance de este sprint.
  • El rate-limit del login es por IP. Detrás de proxy en producción,
    añadir en main.ts: app.getHttpAdapter().getInstance().set('trust proxy', 1)
    para que req.ip sea la del cliente real.

Siguiente: arrancar el frontend. Backend listo para eso.

EOF