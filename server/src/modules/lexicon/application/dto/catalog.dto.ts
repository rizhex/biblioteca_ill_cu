import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export interface CatalogEntryDto {
  id: string;
  code: string;
  label: string;
}

export interface CatalogsResponseDto {
  grammatical: CatalogEntryDto[];
  semantic: CatalogEntryDto[];
  geographic: CatalogEntryDto[];
}

export class CreateSemanticCategoryDto {
  @ApiProperty({ example: 'Temperatura' })
  @IsString()
  @MinLength(1)
  code!: string;
}

export class CreateGeographicUsageDto {
  @ApiProperty({ example: 'Chile' })
  @IsString()
  @MinLength(1)
  code!: string;
}
