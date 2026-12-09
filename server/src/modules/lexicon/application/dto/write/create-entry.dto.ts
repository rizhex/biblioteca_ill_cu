import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray, IsOptional, IsString, IsUUID, MinLength, ValidateNested,
} from 'class-validator';
import { CreateSenseDto } from './create-sense.dto';

export class CreateEntryDto {
  @ApiProperty({ example: 'guarapo' })
  @IsString() @MinLength(1)
  headword!: string;

  @ApiPropertyOptional({ example: 'guarapo' })
  @IsOptional() @IsString()
  regForm?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  infoText?: string;

  @ApiPropertyOptional({ description: 'UUID de la entrada padre (sub-entrada)' })
  @IsOptional() @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({ type: [CreateSenseDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateSenseDto)
  senses?: CreateSenseDto[];
}
