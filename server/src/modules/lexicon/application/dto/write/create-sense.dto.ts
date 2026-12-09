import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray, IsInt, IsOptional, IsString, Min,
} from 'class-validator';

export class CreateSenseDto {
  @ApiProperty({ example: 1 })
  @IsInt() @Min(1)
  senseNumber!: number;

  @ApiPropertyOptional({ example: 'sustantivo' })
  @IsOptional() @IsString()
  grammaticalCategory?: string;

  @ApiPropertyOptional({ example: 'alimentos elaborados o cocinados' })
  @IsOptional() @IsString()
  semanticCategory?: string;

  @ApiPropertyOptional({ example: 'Cuba' })
  @IsOptional() @IsString()
  geographicUsage?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  definitionText?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  etymology?: string;

  @ApiPropertyOptional({ type: [String], description: 'Textos de referencias cruzadas' })
  @IsOptional() @IsArray() @IsString({ each: true })
  crossReferences?: string[];
}
