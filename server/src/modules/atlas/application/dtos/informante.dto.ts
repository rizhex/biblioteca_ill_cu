import { PartialType } from '@nestjs/swagger';
import { InformanteEntity } from '../../infrastructure/entities';

export class CreateInformanteDto extends PartialType(InformanteEntity) {}
export class UpdateInformanteDto extends PartialType(InformanteEntity) {}
