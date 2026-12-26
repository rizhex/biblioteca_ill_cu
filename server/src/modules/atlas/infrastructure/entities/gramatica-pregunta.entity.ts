import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'gramaticapregunta' })
export class GramaticaPreguntaEntity {
  @PrimaryGeneratedColumn({ name: 'idPregunta', type: 'bigint' })
  idPregunta: string;

  @Column({ name: 'pregunta', type: 'text', nullable: true })
  pregunta: string | null;

  @Column({ name: 'tema_idTema', type: 'bigint', nullable: true })
  tema_idTema: string | null;

  @Column({ name: 'cotejo', type: 'text', nullable: true })
  cotejo: string | null;

  @Column({ name: 'entrada', type: 'varchar', length: 255, nullable: true })
  entrada: string | null;

  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;

  @Column({ name: 'dataOpciones', type: 'text', nullable: true })
  dataOpciones: string | null;

  @Column({ name: 'dataPreguntas', type: 'text', nullable: true })
  dataPreguntas: string | null;

  @Column({ name: 'tipo', type: 'varchar', length: 255, nullable: true })
  tipo: string | null;
}
