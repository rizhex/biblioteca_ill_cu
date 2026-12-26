import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'atlas', name: 'informante_gramaticatema' })
export class InformanteGramaticatemaEntity {
  @PrimaryColumn({ name: 'informante_idInformante', type: 'bigint' })
  informante_idInformante: string;

  @PrimaryColumn({ name: 'gramaticaTemas_idTema', type: 'bigint' })
  gramaticaTemas_idTema: string;
}
