import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateHeadwordDto {
  @ApiProperty({ example: 'guarapo' })
  @IsString() @MinLength(1)
  displayForm!: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  regForm?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  position?: number;
}
