import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePaginaHtmlDto {
  @IsString() @MaxLength(255) codigo!: string;
  @IsOptional() @IsString() contenido?: string;
  @IsOptional() @IsString() @MaxLength(1024) titulo?: string;
}

export class UpdatePaginaHtmlDto {
  @IsOptional() @IsString() contenido?: string;
  @IsOptional() @IsString() @MaxLength(1024) titulo?: string;
}
