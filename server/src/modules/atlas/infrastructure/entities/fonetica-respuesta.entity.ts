import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'foneticarespuesta' })
export class FoneticaRespuestaEntity {
  @PrimaryGeneratedColumn({ name: 'idRespuesta', type: 'bigint' })
  idRespuesta: string;

  @Column({ name: 'otroInformante', type: 'boolean', nullable: true }) otroInformante: boolean | null;
  @Column({ name: 'pesoFonetica', type: 'integer', nullable: true }) pesoFonetica: number | null;
  @Column({ name: 'pesoInvestigador', type: 'integer', nullable: true }) pesoInvestigador: number | null;
  @Column({ name: 'respuestaFonetica', type: 'text', nullable: true }) respuestaFonetica: string | null;
  @Column({ name: 'respuestaOriginal', type: 'text', nullable: true }) respuestaOriginal: string | null;
  @Column({ name: 'informante_idInformante', type: 'bigint', nullable: true }) informante_idInformante: string | null;
  @Column({ name: 'pregunta_idPregunta', type: 'bigint', nullable: true }) pregunta_idPregunta: string | null;
  @Column({ name: 'entrada_idPregunta', type: 'bigint', nullable: true }) entrada_idPregunta: string | null;
  @Column({ name: 'primerAlofono', type: 'varchar', length: 512, nullable: true }) primerAlofono: string | null;
  @Column({ name: 'segundoAlofono', type: 'varchar', length: 512, nullable: true }) segundoAlofono: string | null;
  @Column({ name: 'primeraglosa', type: 'varchar', length: 512, nullable: true }) primeraglosa: string | null;
  @Column({ name: 'segundaglosa', type: 'varchar', length: 512, nullable: true }) segundaglosa: string | null;
}
