import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'foneticapregunta' })
export class FoneticaPreguntaEntity {
  @PrimaryGeneratedColumn({ name: 'idPregunta', type: 'bigint' })
  idPregunta: string;

  @Column({ name: 'pregunta', type: 'text', nullable: true })
  pregunta: string | null;

  @Column({ name: 'tema_idTema', type: 'bigint', nullable: true })
  tema_idTema: string | null;

  @Column({ name: 'cotejo', type: 'text', nullable: true })
  cotejo: string | null;

  @Column({ name: 'entrada', type: 'text', nullable: true })
  entrada: string | null;

  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
}
