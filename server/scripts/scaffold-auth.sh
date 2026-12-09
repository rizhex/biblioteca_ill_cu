#!/usr/bin/env bash
set -euo pipefail

echo "================================================================"
echo "  F1 (auth) + F3 (asignaciones)"
echo "================================================================"

# ------------------------------------------------------------------
echo "[1/6] Instalando dependencias..."
npm install @nestjs/jwt bcryptjs

# ------------------------------------------------------------------
echo "[2/6] Configurando .env"
if ! grep -q '^JWT_SECRET=' .env 2>/dev/null; then
  SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
  {
    echo ""
    echo "# Auth (F1)"
    echo "JWT_SECRET=${SECRET}"
    echo "JWT_EXPIRES_IN=7d"
    echo "ADMIN_EMAIL=admin@ill.cu"
    echo "ADMIN_PASSWORD=admin123"
  } >> .env
  echo "  → vars de auth añadidas a .env"
  echo "  ⚠️  CAMBIA ADMIN_PASSWORD antes de producción"
else
  echo "  → .env ya tiene JWT_SECRET"
fi

# ------------------------------------------------------------------
echo "[3/6] Creando módulo auth"
AUTH="src/modules/auth"
rm -rf "$AUTH"
mkdir -p \
  "$AUTH/application/dto" \
  "$AUTH/application/services" \
  "$AUTH/infrastructure/decorators" \
  "$AUTH/infrastructure/guards" \
  "$AUTH/infrastructure/jwt" \
  "$AUTH/infrastructure/persistence/typeorm/entities"

# ---------- MODEL + ENTITY ----------
cat > "$AUTH/infrastructure/persistence/typeorm/entities/user.model.ts" <<'EOF'
export enum UserRole {
  Admin = 'admin',
  Editor = 'editor',
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
EOF

cat > "$AUTH/infrastructure/persistence/typeorm/entities/user.entity.ts" <<'EOF'
import {
  Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { User, UserRole } from './user.model';

@Entity('users')
@Index('uq_users_email', ['email'], { unique: true })
export class UserEntity implements User {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ type: 'varchar', length: 255 }) email: string;
  @Column({ name: 'password_hash', type: 'varchar', length: 255 }) passwordHash: string;
  @Column({ type: 'enum', enum: UserRole, default: UserRole.Editor }) role: UserRole;
  @Column({ name: 'is_active', type: 'boolean', default: true }) isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
EOF

# ---------- JWT PAYLOAD ----------
cat > "$AUTH/infrastructure/jwt/jwt-payload.interface.ts" <<'EOF'
import { UserRole } from '../persistence/typeorm/entities/user.model';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
}
EOF

# ---------- DECORADORES ----------
cat > "$AUTH/infrastructure/decorators/public.decorator.ts" <<'EOF'
import { SetMetadata } from '@nestjs/common';
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
EOF

cat > "$AUTH/infrastructure/decorators/roles.decorator.ts" <<'EOF'
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../persistence/typeorm/entities/user.model';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
EOF

cat > "$AUTH/infrastructure/decorators/current-user.decorator.ts" <<'EOF'
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../jwt/jwt-payload.interface';

export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    const user: JwtPayload | undefined = req.user;
    return data ? user?.[data] : user;
  },
);
EOF

cat > "$AUTH/infrastructure/decorators/assigned-to.decorator.ts" <<'EOF'
import { SetMetadata } from '@nestjs/common';
export const ASSIGNED_TO_KEY = 'assignedToParam';
/**
 * Marca un endpoint como accesible por admin o por el editor asignado
 * al diccionario cuyo id venga en el parámetro indicado.
 *   @AssignedTo('id')           → GET /sources/:id/...
 *   @AssignedTo('sourceId')     → PATCH /sources/:sourceId/...
 */
export const AssignedTo = (paramName: string) =>
  SetMetadata(ASSIGNED_TO_KEY, paramName);
EOF

# ---------- GUARDS ----------
cat > "$AUTH/infrastructure/guards/jwt-auth.guard.ts" <<'EOF'
import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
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

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }
}
EOF

cat > "$AUTH/infrastructure/guards/roles.guard.ts" <<'EOF'
import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { JwtPayload } from '../jwt/jwt-payload.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const user: JwtPayload | undefined = context.switchToHttp().getRequest().user;
    if (!user) throw new ForbiddenException('No autenticado');
    if (!required.includes(user.role)) {
      throw new ForbiddenException(`Requiere rol: ${required.join(', ')}`);
    }
    return true;
  }
}
EOF

cat > "$AUTH/infrastructure/guards/assigned-to.guard.ts" <<'EOF'
import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ASSIGNED_TO_KEY } from '../decorators/assigned-to.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { DictionarySourceEntity } from '../../../../lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity';

/**
 * Aplica: admin pasa siempre; editor sólo si assignedEditorId coincide.
 * Requiere que @AssignedTo('paramName') indique dónde está el sourceId.
 */
@Injectable()
export class AssignedToGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const paramName = this.reflector.get<string>(
      ASSIGNED_TO_KEY,
      context.getHandler(),
    );
    if (!paramName) return true;

    const req = context.switchToHttp().getRequest();
    const user: JwtPayload | undefined = req.user;
    if (!user) throw new ForbiddenException('No autenticado');
    if (user.role === UserRole.Admin) return true;

    const sourceId = req.params?.[paramName];
    if (!sourceId) {
      throw new ForbiddenException(`Falta el parámetro "${paramName}" en la ruta`);
    }

    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (source.assignedEditorId !== user.sub) {
      throw new ForbiddenException('No tienes acceso a este diccionario');
    }
    return true;
  }
}
EOF

# ---------- DTOs ----------
cat > "$AUTH/application/dto/login.dto.ts" <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@ill.cu' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'admin123' })
  @IsString()
  @MinLength(6)
  password!: string;
}
EOF

cat > "$AUTH/application/dto/create-user.dto.ts" <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

export class CreateUserDto {
  @ApiProperty({ example: 'editor@ill.cu' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'editor123' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.Editor })
  @IsEnum(UserRole)
  role!: UserRole;
}
EOF

cat > "$AUTH/application/dto/user-response.dto.ts" <<'EOF'
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

export interface UserResponseDto {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}
EOF

cat > "$AUTH/application/dto/auth-response.dto.ts" <<'EOF'
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

export interface AuthResponseDto {
  accessToken: string;
  user: { id: string; email: string; role: UserRole };
}
EOF

# ---------- SERVICES ----------
cat > "$AUTH/application/services/users.service.ts" <<'EOF'
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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

  private toDto(u: UserEntity): UserResponseDto {
    return { id: u.id, email: u.email, role: u.role, isActive: u.isActive };
  }
}
EOF

cat > "$AUTH/application/services/auth.service.ts" <<'EOF'
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from './users.service';
import { LoginDto } from '../dto/login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { JwtPayload } from '../../infrastructure/jwt/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Credenciales inválidas');

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }
}
EOF

cat > "$AUTH/application/services/auth-seed.service.ts" <<'EOF'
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
      this.repo.create({ email, passwordHash, role: UserRole.Admin, isActive: true }),
    );
    this.logger.warn(`Admin sembrado: ${email}. CAMBIA LA CONTRASEÑA en producción.`);
  }
}
EOF

# ---------- CONTROLLER ----------
cat > "$AUTH/auth.controller.ts" <<'EOF'
import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './application/services/auth.service';
import { UsersService } from './application/services/users.service';
import { LoginDto } from './application/dto/login.dto';
import { CreateUserDto } from './application/dto/create-user.dto';
import { UserResponseDto } from './application/dto/user-response.dto';
import { AuthResponseDto } from './application/dto/auth-response.dto';
import { Public } from './infrastructure/decorators/public.decorator';
import { Roles } from './infrastructure/decorators/roles.decorator';
import { CurrentUser } from './infrastructure/decorators/current-user.decorator';
import { JwtPayload } from './infrastructure/jwt/jwt-payload.interface';
import { UserRole } from './infrastructure/persistence/typeorm/entities/user.model';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login y obtención de JWT' })
  login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.auth.login(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Datos del usuario autenticado' })
  me(@CurrentUser() user: JwtPayload) {
    return { id: user.sub, email: user.email, role: user.role };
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

# ---------- MÓDULO ----------
cat > "$AUTH/auth.module.ts" <<'EOF'
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from './infrastructure/persistence/typeorm/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './application/services/auth.service';
import { UsersService } from './application/services/users.service';
import { AuthSeedService } from './application/services/auth-seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, UsersService, AuthSeedService],
  exports: [JwtModule, UsersService, TypeOrmModule],
})
export class AuthModule {}
EOF

echo "  → auth module listo"

# ------------------------------------------------------------------
echo "[4/6] Actualizando lexicon (decoradores + endpoints F3)"

LEX="src/modules/lexicon"
mkdir -p "$LEX/application/dto"

cat > "$LEX/application/dto/assign-editor.dto.ts" <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignEditorDto {
  @ApiProperty({ description: 'UUID del usuario con rol editor' })
  @IsUUID()
  userId!: string;
}
EOF

cat > "$LEX/application/services/lexicon-admin.service.ts" <<'EOF'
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
}
EOF

# ---------- REESCRITURA DEL CONTROLLER ----------
cat > "$LEX/lexicon.controller.ts" <<'EOF'
import {
  BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe,
  Post, Query, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags,
} from '@nestjs/swagger';
import { LexiconImportService, ImportResult } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { PaginationQueryDto, SearchQueryDto } from './application/dto/query.dto';
import { AssignEditorDto } from './application/dto/assign-editor.dto';
import {
  EntryDetailDto, PaginatedEntriesDto, SearchResultDto,
  SourceDetailDto, SourceListItemDto,
} from './application/dto/lexicon-response.dto';
import { Public } from '../auth/infrastructure/decorators/public.decorator';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { CurrentUser } from '../auth/infrastructure/decorators/current-user.decorator';
import { JwtPayload } from '../auth/infrastructure/jwt/jwt-payload.interface';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';

interface UploadedXmlFile {
  fieldname: string; originalname: string; mimetype: string; size: number; buffer: Buffer;
}

@ApiTags('lexicon')
@Controller('lexicon')
export class LexiconController {
  constructor(
    private readonly importService: LexiconImportService,
    private readonly queryService: LexiconQueryService,
    private readonly adminService: LexiconAdminService,
  ) {}

  // ================== LECTURA (pública) ==================
  @Public()
  @Get('sources')
  @ApiOperation({ summary: 'Lista de diccionarios' })
  listSources(): Promise<SourceListItemDto[]> {
    return this.queryService.listSources();
  }

  @Public()
  @Get('sources/:id')
  @ApiOperation({ summary: 'Detalle de un diccionario' })
  getSource(@Param('id', ParseUUIDPipe) id: string): Promise<SourceDetailDto> {
    return this.queryService.getSource(id);
  }

  @Public()
  @Get('sources/:id/entries')
  @ApiOperation({ summary: 'Entradas paginadas de un diccionario' })
  listEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: PaginationQueryDto,
  ): Promise<PaginatedEntriesDto> {
    return this.queryService.listEntries(id, q.page ?? 1, q.limit ?? 50, q.q);
  }

  @Public()
  @Get('entries/:id')
  @ApiOperation({ summary: 'Detalle de una entrada' })
  getEntry(@Param('id', ParseUUIDPipe) id: string): Promise<EntryDetailDto> {
    return this.queryService.getEntry(id);
  }

  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Búsqueda fuzzy sobre lemas' })
  search(@Query() q: SearchQueryDto): Promise<SearchResultDto[]> {
    return this.queryService.search(q.q, q.limit ?? 20);
  }

  @Public()
  @Get('autocomplete')
  @ApiOperation({ summary: 'Autocompletado de lemas' })
  autocomplete(@Query('q') q: string, @Query('limit') limit?: string) {
    const n = limit ? Math.min(50, Math.max(1, Number(limit))) : 10;
    return this.queryService.autocomplete(q ?? '', n);
  }

  // ================== EDITOR (protegido) ==================
  @Get('me/assignments')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Diccionarios asignados a mí' })
  async myAssignments(@CurrentUser() user: JwtPayload) {
    const rows = await this.adminService.myAssignments(user.sub);
    return rows.map((s) => ({
      id: s.id, title: s.title, fullTitle: s.fullTitle,
      fileName: s.fileName, assignedEditorId: s.assignedEditorId,
      createdAt: s.createdAt,
    }));
  }

  // ================== ADMIN ==================
  @Roles(UserRole.Admin)
  @Post('import')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Importar XDXF (admin)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  async import(@UploadedFile() file: UploadedXmlFile): Promise<ImportResult> {
    if (!file) throw new BadRequestException('Falta el archivo "file"');
    if (!/\.xml$/i.test(file.originalname)) {
      throw new BadRequestException('El archivo debe ser .xml');
    }
    return this.importService.importXml(file.buffer.toString('utf-8'), file.originalname);
  }

  @Roles(UserRole.Admin)
  @Post('sources/:id/assign')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Asignar editor a un diccionario (admin)' })
  assignEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignEditorDto,
  ) {
    return this.adminService.assignEditor(id, dto.userId);
  }

  @Roles(UserRole.Admin)
  @Delete('sources/:id/assign')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Quitar editor asignado (admin)' })
  unassignEditor(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.unassignEditor(id);
  }
}
EOF

cat > "$LEX/lexicon.module.ts" <<'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DictionarySourceEntity } from './infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { LexicalEntryEntity } from './infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from './infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from './infrastructure/persistence/typeorm/entities/sense.entity';
import { GrammaticalCategoryEntity } from './infrastructure/persistence/typeorm/entities/grammatical-category.entity';
import { SemanticCategoryEntity } from './infrastructure/persistence/typeorm/entities/semantic-category.entity';
import { GeographicUsageEntity } from './infrastructure/persistence/typeorm/entities/geographic-usage.entity';
import { CrossReferenceEntity } from './infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { UserEntity } from '../auth/infrastructure/persistence/typeorm/entities/user.entity';
import { XdxfParserService } from './infrastructure/parsing/xdxf-parser.service';
import { LexiconImportService } from './application/services/lexicon-import.service';
import { LexiconQueryService } from './application/services/lexicon-query.service';
import { LexiconAdminService } from './application/services/lexicon-admin.service';
import { AssignedToGuard } from '../auth/infrastructure/guards/assigned-to.guard';
import { LexiconController } from './lexicon.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DictionarySourceEntity,
      LexicalEntryEntity,
      HeadwordEntity,
      SenseEntity,
      GrammaticalCategoryEntity,
      SemanticCategoryEntity,
      GeographicUsageEntity,
      CrossReferenceEntity,
      UserEntity,
    ]),
  ],
  controllers: [LexiconController],
  providers: [
    XdxfParserService,
    LexiconImportService,
    LexiconQueryService,
    LexiconAdminService,
    AssignedToGuard,
  ],
  exports: [LexiconImportService, LexiconQueryService, LexiconAdminService],
})
export class LexiconModule {}
EOF

echo "  → lexicon actualizado"

# ------------------------------------------------------------------
echo "[5/6] Actualizando app.module.ts y main.ts"
cp src/app.module.ts "src/app.module.ts.bak.$(date +%s)"

cat > src/app.module.ts <<'EOF'
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LexiconModule } from './modules/lexicon/lexicon.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/infrastructure/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
EOF

cat > src/main.ts <<'EOF'
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: ['http://localhost:5173'] });

  SwaggerModule.setup('docs', app,
    SwaggerModule.createDocument(app,
      new DocumentBuilder()
        .setTitle('Biblioteca Virtual ILL')
        .setVersion('0.1')
        .addBearerAuth()
        .build()));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
EOF

echo "  → app.module.ts (backup creado) y main.ts actualizados"

# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  [6/6] LISTO"
echo "================================================================"
cat <<'EOF'

Pasos siguientes:

  1) Verifica que tsconfig.json incluye "multer" en "types":
       "types": ["node", "jest", "multer"]

  2) Arranca el server:
       npm run start:dev

     En los logs deberías ver:
       [AuthSeedService] Admin sembrado: admin@ill.cu
       [RoutesResolver] AuthController {/api/auth}:
       [RoutesResolver] LexiconController {/api/lexicon}:

  3) Prueba el login (en otra terminal):
       curl -X POST http://localhost:3000/api/auth/login \
         -H "Content-Type: application/json" \
         -d '{"email":"admin@ill.cu","password":"admin123"}'

     Guarda el accessToken en una variable:
       export TOKEN="<pega-el-token>"

  4) Verifica /me:
       curl -H "Authorization: Bearer $TOKEN" \
         http://localhost:3000/api/auth/me

  5) Crea un editor:
       curl -X POST http://localhost:3000/api/auth/users \
         -H "Authorization: Bearer $TOKEN" \
         -H "Content-Type: application/json" \
         -d '{"email":"editor@ill.cu","password":"editor123","role":"editor"}'

  6) Lista sources (público, sin token):
       curl http://localhost:3000/api/lexicon/sources | jq

     Toma un sourceId.

  7) Asigna el editor al source:
       export SOURCE_ID="<uuid>"
       export EDITOR_ID="<uuid-del-editor>"
       curl -X POST http://localhost:3000/api/lexicon/sources/$SOURCE_ID/assign \
         -H "Authorization: Bearer $TOKEN" \
         -H "Content-Type: application/json" \
         -d "{\"userId\":\"$EDITOR_ID\"}"

  8) Login como editor:
       export EDITOR_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
         -H "Content-Type: application/json" \
         -d '{"email":"editor@ill.cu","password":"editor123"}' | jq -r .accessToken)

  9) Ver mis asignaciones:
       curl -H "Authorization: Bearer $EDITOR_TOKEN" \
         http://localhost:3000/api/lexicon/me/assignments | jq

 10) Comprobaciones de seguridad:
       # Sin token a endpoint protegido → 401
       curl -X POST http://localhost:3000/api/lexicon/import
       # Token de editor a endpoint admin → 403
       curl -X POST http://localhost:3000/api/lexicon/import \
         -H "Authorization: Bearer $EDITOR_TOKEN" -F "file=@x.xml"
       # GET público sigue funcionando
       curl http://localhost:3000/api/lexicon/search?q=abombar

 11) Swagger:
       http://localhost:3000/docs → botón Authorize → pegar TOKEN

Siguiente turno: F4 (endpoints de escritura para editor + AssignedToGuard aplicado).

EOF