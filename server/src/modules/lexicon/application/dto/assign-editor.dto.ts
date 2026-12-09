import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignEditorDto {
  @ApiProperty({ description: 'UUID del usuario con rol editor' })
  @IsUUID()
  userId!: string;
}
