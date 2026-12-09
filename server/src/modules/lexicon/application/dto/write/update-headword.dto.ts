import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateHeadwordDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString() @MinLength(1)
  displayForm?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  regForm?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  position?: number;
}
