import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'gramaticatema' })
export class GramaticaTemaEntity {
  @PrimaryGeneratedColumn({ name: 'idTema', type: 'bigint' })
  idTema: string;

  @Column({ name: 'nombre', type: 'varchar', length: 255, nullable: true })
  nombre: string | null;

  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
}
