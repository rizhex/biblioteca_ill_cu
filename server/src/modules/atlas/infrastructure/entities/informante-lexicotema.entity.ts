import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'atlas', name: 'informante_lexicotema' })
export class InformanteLexicotemaEntity {
  @PrimaryColumn({ name: 'informante_idInformante', type: 'bigint' })
  informante_idInformante: string;

  @PrimaryColumn({ name: 'lexicoTemas_idTema', type: 'bigint' })
  lexicoTemas_idTema: string;
}
