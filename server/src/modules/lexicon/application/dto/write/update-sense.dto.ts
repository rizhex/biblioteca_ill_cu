import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSenseDto {
  @ApiPropertyOptional()
  @IsOptional() @IsInt() @Min(1)
  senseNumber?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  grammaticalCategory?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  semanticCategory?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  geographicUsage?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  definitionText?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsString()
  etymology?: string | null;
}
