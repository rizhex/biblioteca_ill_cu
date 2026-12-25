import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'vol1', name: 'texto_estatico' })
export class Vol1TextoEstaticoEntity {
  @PrimaryColumn({ type: 'integer' })
  id: number;

  @Column({ type: 'text', nullable: true })
  contenido: string | null;

  @Column({ type: 'integer', nullable: true })
  posicion: number | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tipo: string | null;

  @Column({ type: 'varchar', length: 1024, nullable: true })
  titulo: string | null;
}
