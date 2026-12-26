import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'atlas', name: 'informante_foneticatema' })
export class InformanteFoneticatemaEntity {
  @PrimaryColumn({ name: 'informante_idInformante', type: 'bigint' })
  informante_idInformante: string;

  @PrimaryColumn({ name: 'foneticaTemas_idTema', type: 'bigint' })
  foneticaTemas_idTema: string;
}
