import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'gramaticarespuesta' })
export class GramaticaRespuestaEntity {
  @PrimaryGeneratedColumn({ name: 'idRespuesta', type: 'bigint' })
  idRespuesta: string;

  @Column({ name: 'otroInformante', type: 'boolean', nullable: true }) otroInformante: boolean | null;
  @Column({ name: 'pesoGramatica', type: 'integer', nullable: true }) pesoGramatica: number | null;
  @Column({ name: 'pesoInvestigador', type: 'integer', nullable: true }) pesoInvestigador: number | null;
  @Column({ name: 'respuestaGramatica', type: 'text', nullable: true }) respuestaGramatica: string | null;
  @Column({ name: 'respuestaOriginal', type: 'text', nullable: true }) respuestaOriginal: string | null;
  @Column({ name: 'informante_idInformante', type: 'bigint', nullable: true }) informante_idInformante: string | null;
  @Column({ name: 'pregunta_idPregunta', type: 'bigint', nullable: true }) pregunta_idPregunta: string | null;
  @Column({ name: 'data', type: 'text', nullable: true }) data: string | null;
  @Column({ name: 'respuestaPrincipal', type: 'varchar', length: 512, nullable: true }) respuestaPrincipal: string | null;
  @Column({ name: 'respuestaSecundaria', type: 'varchar', length: 512, nullable: true }) respuestaSecundaria: string | null;
}
