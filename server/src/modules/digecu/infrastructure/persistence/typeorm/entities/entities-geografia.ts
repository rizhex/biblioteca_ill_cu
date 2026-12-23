import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'digecu', name: 'provincia' })
export class Provincia {
  @PrimaryColumn({ name: 'id_provincia', type: 'bigint' })
  idProvincia: string;
  @Column({ name: 'nombre', type: 'varchar', length: 255, nullable: true })
  nombre: string | null;
  @Column({ name: 'nombre_antes_76', type: 'varchar', length: 255, nullable: true })
  nombreAntes76: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
}

@Entity({ schema: 'digecu', name: 'municipio' })
export class Municipio {
  @PrimaryColumn({ name: 'id_municipio', type: 'bigint' })
  idMunicipio: string;
  @Column({ name: 'geo_path', type: 'text', nullable: true })
  geoPath: string | null;
  @Column({ name: 'nombre', type: 'varchar', length: 256, nullable: true })
  nombre: string | null;
  @Column({ name: 'provincia_id_provincia', type: 'bigint', nullable: true })
  provinciaIdProvincia: string | null;
  @Column({ name: 'pos_x', type: 'real', nullable: true })
  posX: number | null;
  @Column({ name: 'pos_y', type: 'real', nullable: true })
  posY: number | null;
  @Column({ name: 'geo_codigo', type: 'varchar', length: 256, nullable: true })
  geoCodigo: string | null;
}

@Entity({ schema: 'digecu', name: 'localidad' })
export class Localidad {
  @PrimaryColumn({ name: 'id_localidad', type: 'bigint' })
  idLocalidad: string;
  @Column({ name: 'comunicaciones', type: 'varchar', length: 255, nullable: true })
  comunicaciones: string | null;
  @Column({ name: 'emigraciones', type: 'varchar', length: 255, nullable: true })
  emigraciones: string | null;
  @Column({ name: 'fuentes_trabajo', type: 'varchar', length: 255, nullable: true })
  fuentesTrabajo: string | null;
  @Column({ name: 'gentilicio', type: 'varchar', length: 255, nullable: true })
  gentilicio: string | null;
  @Column({ name: 'inmigraciones', type: 'varchar', length: 255, nullable: true })
  inmigraciones: string | null;
  @Column({ name: 'latitud', type: 'varchar', length: 128, nullable: true })
  latitud: string | null;
  @Column({ name: 'longitud', type: 'varchar', length: 128, nullable: true })
  longitud: string | null;
  @Column({ name: 'lugares_depende', type: 'varchar', length: 255, nullable: true })
  lugaresDepende: string | null;
  @Column({ name: 'nombre', type: 'varchar', length: 256, nullable: true })
  nombre: string | null;
  @Column({ name: 'zona', type: 'varchar', length: 255, nullable: true })
  zona: string | null;
  @Column({ name: 'provincia_id_provincia', type: 'bigint', nullable: true })
  provinciaIdProvincia: string | null;
  @Column({ name: 'municipio', type: 'varchar', length: 255, nullable: true })
  municipio: string | null;
  @Column({ name: 'numero', type: 'varchar', length: 255, nullable: true })
  numero: string | null;
  @Column({ name: 'categoria', type: 'varchar', length: 255, nullable: true })
  categoria: string | null;
  @Column({ name: 'feria_fiestas', type: 'varchar', length: 255, nullable: true })
  feriaFiestas: string | null;
  @Column({ name: 'matrimonios_localidades', type: 'varchar', length: 255, nullable: true })
  matrimoniosLocalidades: string | null;
  @Column({ name: 'tipo', type: 'varchar', length: 128, nullable: true })
  tipo: string | null;
  @Column({ name: 'centros_docentes', type: 'varchar', length: 255, nullable: true })
  centrosDocentes: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true })
  orden: number | null;
  @Column({ name: 'codigo_municipio', type: 'varchar', length: 128, nullable: true })
  codigoMunicipio: string | null;
  @Column({ name: 'ajustes', type: 'varchar', length: 255, nullable: true })
  ajustes: string | null;
  @Column({ name: 'pos_x', type: 'real', nullable: true })
  posX: number | null;
  @Column({ name: 'pos_y', type: 'real', nullable: true })
  posY: number | null;
}
