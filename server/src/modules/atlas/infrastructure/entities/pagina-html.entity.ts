import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'paginahtml' })
export class PaginaHtmlEntity {
  @PrimaryColumn({ name: 'codigo', type: 'varchar', length: 255 })
  codigo: string;

  @Column({ name: 'contenido', type: 'text', nullable: true })
  contenido: string | null;

  @Column({ name: 'titulo', type: 'varchar', length: 1024, nullable: true })
  titulo: string | null;
}
