import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateEntryDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  infoText?: string | null;
}
