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
