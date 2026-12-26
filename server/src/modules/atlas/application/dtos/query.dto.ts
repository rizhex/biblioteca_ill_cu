import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(500) limit?: number;
}

export class InformanteQueryDto extends PaginationQueryDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() localidadId?: string;
}

export class PreguntaQueryDto extends PaginationQueryDto {
  @IsOptional() @IsString() temaId?: string;
  @IsOptional() @IsString() q?: string;
}

export class RespuestaQueryDto extends PaginationQueryDto {
  @IsOptional() @IsString() informanteId?: string;
  @IsOptional() @IsString() preguntaId?: string;
}

export const TIPOS_PREGUNTA = ['fonetica', 'gramatica'] as const;
export type TipoPregunta = (typeof TIPOS_PREGUNTA)[number];

export const TIPOS_RESPUESTA = ['fonetica', 'gramatica', 'lexico'] as const;
export type TipoRespuesta = (typeof TIPOS_RESPUESTA)[number];

export class TipoParamDto {
  @IsIn(TIPOS_RESPUESTA) tipo!: TipoRespuesta;
}
