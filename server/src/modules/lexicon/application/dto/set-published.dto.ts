import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetPublishedDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isPublished!: boolean;
}
