import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class UpdateSourceDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  title?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  fullTitle?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  authorName?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publisher?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publishingPlace?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  publishingDate?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  remarks?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string | null;

  @ApiPropertyOptional({ description: 'UUID del volumen destino (o null)' })
  @IsOptional() @IsUUID()
  volumeId?: string | null;
}
