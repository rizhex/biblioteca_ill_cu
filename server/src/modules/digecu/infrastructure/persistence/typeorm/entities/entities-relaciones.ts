import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'digecu', name: 'lexicopregunta' })
export class Lexicopregunta {
  @PrimaryColumn({ name: 'id_pregunta', type: 'bigint' })
  idPregunta: string;
  @Column({ name: 'pregunta', type: 'text', nullable: true })
  pregunta: string | null;
  @Column({ name: 'lexicotema_id_tema', type: 'bigint', nullable: true })
  lexicotemaIdTema: string | null;
  @Column({ name: 'cotejo', type: 'text', nullable: true })
  cotejo: string | null;
  @Column({ name: 'entrada', type: 'text', nullable: true })
  entrada: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
  @Column({ name: 'definicion', type: 'text', nullable: true })
  definicion: string | null;
  @Column({ name: 'subcampo', type: 'varchar', length: 256, nullable: true })
  subcampo: string | null;
  @Column({ name: 'cientifico', type: 'varchar', length: 255, nullable: true })
  cientifico: string | null;
}

@Entity({ schema: 'digecu', name: 'definicion_geosinonimo' })
export class DefinicionGeosinonimo {
  @PrimaryColumn({ name: 'definicion_id_definicion', type: 'bigint' })
  definicionIdDefinicion: string;
  @PrimaryColumn({ name: 'geosinonimo_id_geosinonimo', type: 'bigint' })
  geosinonimoIdGeosinonimo: string;
}

@Entity({ schema: 'digecu', name: 'definicion_localidad' })
export class DefinicionLocalidad {
  @PrimaryColumn({ name: 'definicion_id_definicion', type: 'bigint' })
  definicionIdDefinicion: string;
  @PrimaryColumn({ name: 'localidad_id_localidad', type: 'bigint' })
  localidadIdLocalidad: string;
}

@Entity({ schema: 'digecu', name: 'definicion_variante' })
export class DefinicionVariante {
  @PrimaryColumn({ name: 'definicion_id_definicion', type: 'bigint' })
  definicionIdDefinicion: string;
  @PrimaryColumn({ name: 'variante_id_variante', type: 'bigint' })
  varianteIdVariante: string;
}

@Entity({ schema: 'digecu', name: 'repertorio' })
export class Repertorio {
  @PrimaryColumn({ name: 'id_repertorio', type: 'bigint' })
  idRepertorio: string;
  @Column({ name: 'categoria_palabra', type: 'varchar', length: 50, nullable: true })
  categoriaPalabra: string | null;
  @Column({ name: 'en_diccionario', type: 'boolean', nullable: true })
  enDiccionario: boolean | null;
  @Column({ name: 'marca_geografica', type: 'varchar', length: 50, nullable: true })
  marcaGeografica: string | null;
  @Column({ name: 'marca_gramatical', type: 'varchar', length: 50, nullable: true })
  marcaGramatical: string | null;
  @Column({ name: 'observacion', type: 'text', nullable: true })
  observacion: string | null;
  @Column({ name: 'registro', type: 'varchar', length: 50, nullable: true })
  registro: string | null;
  @Column({ name: 'respuesta', type: 'varchar', length: 512, nullable: true })
  respuesta: string | null;
  @Column({ name: 'pregunta_id_pregunta', type: 'bigint', nullable: true })
  preguntaIdPregunta: string | null;
  @Column({ name: 'decu', type: 'boolean', nullable: true })
  decu: boolean | null;
  @Column({ name: 'observacion_fon', type: 'text', nullable: true })
  observacionFon: string | null;
  @Column({ name: 'observacion_graf', type: 'text', nullable: true })
  observacionGraf: string | null;
  @Column({ name: 'observacion_morf', type: 'text', nullable: true })
  observacionMorf: string | null;
}
