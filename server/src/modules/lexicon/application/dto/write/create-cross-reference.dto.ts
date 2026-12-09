import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateCrossReferenceDto {
  @ApiProperty({ example: 'aguacero' })
  @IsString() @MinLength(1)
  targetText!: string;
}
