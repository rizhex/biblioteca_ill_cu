import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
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

  @ApiProperty({ required: false, example: 'tesoro-digecu', description: 'Proyecto del usuario (null si super_admin)' })
  @IsOptional()
  @IsString()
  project?: string | null;
}
