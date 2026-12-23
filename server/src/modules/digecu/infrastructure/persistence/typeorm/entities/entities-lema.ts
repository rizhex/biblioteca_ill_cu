import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'digecu', name: 'lema' })
export class Lema {
  @PrimaryColumn({ name: 'id_lema', type: 'bigint' })
  idLema: string;
  @Column({ name: 'exclamacion', type: 'boolean', nullable: true })
  exclamacion: boolean | null;
  @Column({ name: 'lema', type: 'varchar', length: 255, nullable: true })
  lema: string | null;
}

@Entity({ schema: 'digecu', name: 'marcagramatical' })
export class MarcaGramatical {
  @PrimaryColumn({ name: 'id_marca', type: 'bigint' })
  idMarca: string;
  @Column({ name: 'marca', type: 'varchar', length: 255, nullable: true })
  marca: string | null;
  @Column({ name: 'descripcion', type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
}

@Entity({ schema: 'digecu', name: 'lexicotema' })
export class Lexicotema {
  @PrimaryColumn({ name: 'id_tema', type: 'bigint' })
  idTema: string;
  @Column({ name: 'nombre', type: 'varchar', length: 255, nullable: true })
  nombre: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
}
