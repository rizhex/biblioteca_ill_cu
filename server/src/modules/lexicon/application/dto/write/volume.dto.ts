import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';

export class CreateVolumeDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty({ description: 'slug URL-safe, ej. "volumen-1"' })
  @IsString() @Matches(/^[a-z0-9-]+$/) slug!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() methodology?: string | null;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

export class UpdateVolumeDto extends PartialType(CreateVolumeDto) {}
