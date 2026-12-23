import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'digecu', name: 'compuesto' })
export class Compuesto {
  @PrimaryColumn({ name: 'id_compuesto', type: 'bigint' })
  idCompuesto: string;
  @Column({ name: 'compuesto', type: 'varchar', length: 255, nullable: true })
  compuesto: string | null;
  @Column({ name: 'exclamacion', type: 'boolean', nullable: true })
  exclamacion: boolean | null;
  @Column({ name: 'lema_id_lema', type: 'bigint', nullable: true })
  lemaIdLema: string | null;
}

@Entity({ schema: 'digecu', name: 'variante' })
export class Variante {
  @PrimaryColumn({ name: 'id_variante', type: 'bigint' })
  idVariante: string;
  @Column({ name: 'variantes_texto', type: 'varchar', length: 255, nullable: true })
  variantesTexto: string | null;
  @Column({ name: 'lema_id_lema', type: 'bigint', nullable: true })
  lemaIdLema: string | null;
}

@Entity({ schema: 'digecu', name: 'geosinonimo' })
export class Geosinonimo {
  @PrimaryColumn({ name: 'id_geosinonimo', type: 'bigint' })
  idGeosinonimo: string;
  @Column({ name: 'geosinonimo_texto', type: 'varchar', length: 255, nullable: true })
  geosinonimoTexto: string | null;
  @Column({ name: 'lema_id_lema', type: 'bigint', nullable: true })
  lemaIdLema: string | null;
}

@Entity({ schema: 'digecu', name: 'unidad' })
export class Unidad {
  @PrimaryColumn({ name: 'id_unidad', type: 'bigint' })
  idUnidad: string;
  @Column({ name: 'exclamacion', type: 'boolean', nullable: true })
  exclamacion: boolean | null;
  @Column({ name: 'unidad', type: 'varchar', length: 255, nullable: true })
  unidad: string | null;
  @Column({ name: 'lema_id_lema', type: 'bigint', nullable: true })
  lemaIdLema: string | null;
}

@Entity({ schema: 'digecu', name: 'definicion' })
export class Definicion {
  @PrimaryColumn({ name: 'id_definicion', type: 'bigint' })
  idDefinicion: string;
  @Column({ name: 'definicion', type: 'varchar', length: 255, nullable: true })
  definicion: string | null;
  @Column({ name: 'observacion', type: 'varchar', length: 255, nullable: true })
  observacion: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
  @Column({ name: 'respuesta', type: 'varchar', length: 255, nullable: true })
  respuesta: string | null;
  @Column({ name: 'compuesto_id_compuesto', type: 'bigint', nullable: true })
  compuestoIdCompuesto: string | null;
  @Column({ name: 'lema_id_lema', type: 'bigint', nullable: true })
  lemaIdLema: string | null;
  @Column({ name: 'marca_gramatical_id_marca', type: 'bigint', nullable: true })
  marcaGramaticalIdMarca: string | null;
  @Column({ name: 'pregunta_id_pregunta', type: 'bigint', nullable: true })
  preguntaIdPregunta: string | null;
  @Column({ name: 'referencia_lema_id_lema', type: 'bigint', nullable: true })
  referenciaLemaIdLema: string | null;
  @Column({ name: 'unidad_id_unidad', type: 'bigint', nullable: true })
  unidadIdUnidad: string | null;
  @Column({ name: 'no_mostrar', type: 'integer', nullable: true })
  noMostrar: number | null;
}
