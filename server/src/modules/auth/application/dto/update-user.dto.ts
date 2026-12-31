import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

export class UpdateUserDto {
  @ApiPropertyOptional({ enum: UserRole, description: 'Nuevo rol (solo super_admin)' })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({ example: 'atlas', description: 'Nuevo proyecto (solo super_admin)' })
  @IsOptional()
  @IsString()
  project?: string | null;
}
