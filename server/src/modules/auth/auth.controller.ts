import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './application/services/auth.service';
import { UsersService } from './application/services/users.service';
import { LoginDto } from './application/dto/login.dto';
import { CreateUserDto } from './application/dto/create-user.dto';
import { UpdateUserDto } from './application/dto/update-user.dto';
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
    return { id: user.sub, email: user.email, role: user.role, project: user.project ?? null };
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

  @Roles(UserRole.Admin, UserRole.SuperAdmin)
  @Get('users')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar usuarios (super_admin: todos, admin: su proyecto)' })
  listUsers(@CurrentUser() currentUser: JwtPayload): Promise<UserResponseDto[]> {
    return this.users.list(currentUser);
  }

  @Roles(UserRole.Admin, UserRole.SuperAdmin)
  @Post('users')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear usuario (scoped por proyecto)' })
  createUser(
    @CurrentUser() currentUser: JwtPayload,
    @Body() dto: CreateUserDto,
  ): Promise<UserResponseDto> {
    return this.users.create(currentUser, dto);
  }

  @Roles(UserRole.Admin, UserRole.SuperAdmin)
  @Patch('users/:id/toggle-active')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activar/desactivar usuario (scoped por proyecto)' })
  toggleActive(
    @CurrentUser() currentUser: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserResponseDto> {
    return this.users.toggleActive(currentUser, id);
  }

  @Roles(UserRole.SuperAdmin)
  @Patch('users/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar rol/proyecto de un usuario (solo super_admin)' })
  updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.users.update(id, dto);
  }
}
