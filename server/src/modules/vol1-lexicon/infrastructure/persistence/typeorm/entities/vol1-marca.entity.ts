import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'vol1', name: 'marca' })
export class Vol1MarcaEntity {
  @PrimaryColumn({ name: 'id_marca', type: 'integer' })
  idMarca: number;

  @Column({ name: 'css_class', type: 'varchar', length: 50, nullable: true })
  cssClass: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  nombre: string | null;

  @Column({ name: 'opciones_data', type: 'text', nullable: true })
  opcionesData: string | null;

  @Column({ type: 'text', nullable: true })
  styles: string | null;

  @Column({ name: 'inner_tag', type: 'varchar', length: 50, nullable: true })
  innerTag: string | null;
}
