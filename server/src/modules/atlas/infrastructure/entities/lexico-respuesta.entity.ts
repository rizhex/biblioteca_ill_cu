import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'lexicorespuesta' })
export class LexicoRespuestaEntity {
  @PrimaryGeneratedColumn({ name: 'idRespuesta', type: 'bigint' })
  idRespuesta: string;

  @Column({ name: 'otroInformante', type: 'boolean', nullable: true }) otroInformante: boolean | null;
  @Column({ name: 'pesoInvestigador', type: 'integer', nullable: true }) pesoInvestigador: number | null;
  @Column({ name: 'pesoLexico', type: 'integer', nullable: true }) pesoLexico: number | null;
  @Column({ name: 'respuestaLexico', type: 'varchar', length: 512, nullable: true }) respuestaLexico: string | null;
  @Column({ name: 'respuestaOriginal', type: 'varchar', length: 512, nullable: true }) respuestaOriginal: string | null;
  @Column({ name: 'informante_idInformante', type: 'bigint', nullable: true }) informante_idInformante: string | null;
  @Column({ name: 'pregunta_idPregunta', type: 'bigint', nullable: true }) pregunta_idPregunta: string | null;
  @Column({ name: 'primeraFonetica', type: 'varchar', length: 512, nullable: true }) primeraFonetica: string | null;
  @Column({ name: 'segundaFonetica', type: 'varchar', length: 512, nullable: true }) segundaFonetica: string | null;
}
