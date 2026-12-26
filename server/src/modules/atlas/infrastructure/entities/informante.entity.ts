import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'informante' })
export class InformanteEntity {
  @PrimaryGeneratedColumn({ name: 'idInformante', type: 'bigint' })
  idInformante: string;

  @Column({ name: 'consideracionesLenguaPais', type: 'varchar', length: 255, nullable: true }) consideracionesLenguaPais: string | null;
  @Column({ name: 'consideracionesLenguaPaises', type: 'varchar', length: 255, nullable: true }) consideracionesLenguaPaises: string | null;
  @Column({ name: 'escolaridad', type: 'varchar', length: 255, nullable: true }) escolaridad: string | null;
  @Column({ name: 'fechaNacimiento', type: 'timestamp', nullable: true }) fechaNacimiento: Date | null;
  @Column({ name: 'lenguaHabla', type: 'varchar', length: 255, nullable: true }) lenguaHabla: string | null;
  @Column({ name: 'nombre', type: 'varchar', length: 512, nullable: true }) nombre: string | null;
  @Column({ name: 'origenSocial', type: 'varchar', length: 255, nullable: true }) origenSocial: string | null;
  @Column({ name: 'oriundezAbuela', type: 'varchar', length: 255, nullable: true }) oriundezAbuela: string | null;
  @Column({ name: 'oriundezAbuelo', type: 'varchar', length: 255, nullable: true }) oriundezAbuelo: string | null;
  @Column({ name: 'oriundezMadre', type: 'varchar', length: 255, nullable: true }) oriundezMadre: string | null;
  @Column({ name: 'oriundezPadre', type: 'varchar', length: 255, nullable: true }) oriundezPadre: string | null;
  @Column({ name: 'profesion', type: 'varchar', length: 255, nullable: true }) profesion: string | null;
  @Column({ name: 'sexo', type: 'varchar', length: 10, nullable: true }) sexo: string | null;
  @Column({ name: 'localidad_idLocalidad', type: 'bigint', nullable: true }) localidad_idLocalidad: string | null;
  @Column({ name: 'provincia_idProvincia', type: 'bigint', nullable: true }) provincia_idProvincia: string | null;
  @Column({ name: 'edad', type: 'bigint', nullable: true }) edad: string | null;
  @Column({ name: 'grupoEtario', type: 'varchar', length: 255, nullable: true }) grupoEtario: string | null;
  @Column({ name: 'oriundez', type: 'varchar', length: 255, nullable: true }) oriundez: string | null;
  @Column({ name: 'oriundezAbuelaM', type: 'varchar', length: 255, nullable: true }) oriundezAbuelaM: string | null;
  @Column({ name: 'oriundezAbuelaP', type: 'varchar', length: 255, nullable: true }) oriundezAbuelaP: string | null;
  @Column({ name: 'oriundezAbueloM', type: 'varchar', length: 255, nullable: true }) oriundezAbueloM: string | null;
  @Column({ name: 'oriundezAbueloP', type: 'varchar', length: 255, nullable: true }) oriundezAbueloP: string | null;
  @Column({ name: 'oriundezConyuge', type: 'varchar', length: 255, nullable: true }) oriundezConyuge: string | null;
  @Column({ name: 'viajes', type: 'varchar', length: 255, nullable: true }) viajes: string | null;
  @Column({ name: 'nivelEscolaridad', type: 'varchar', length: 255, nullable: true }) nivelEscolaridad: string | null;
  @Column({ name: 'orden', type: 'integer', nullable: true }) orden: number | null;
  @Column({ name: 'colorPiel', type: 'varchar', length: 255, nullable: true }) colorPiel: string | null;
  @Column({ name: 'entrevistador', type: 'varchar', length: 255, nullable: true }) entrevistador: string | null;
  @Column({ name: 'extension', type: 'varchar', length: 255, nullable: true }) extension: string | null;
  @Column({ name: 'fecha', type: 'varchar', length: 255, nullable: true }) fecha: string | null;
  @Column({ name: 'temasEntrevista', type: 'varchar', length: 512, nullable: true }) temasEntrevista: string | null;
  @Column({ name: 'tiempoEntrevista', type: 'varchar', length: 255, nullable: true }) tiempoEntrevista: string | null;
  @Column({ name: 'nombreLengua', type: 'varchar', length: 255, nullable: true }) nombreLengua: string | null;
  @Column({ name: 'paisHablaMejor', type: 'varchar', length: 255, nullable: true }) paisHablaMejor: string | null;
  @Column({ name: 'paisHablaPeor', type: 'varchar', length: 255, nullable: true }) paisHablaPeor: string | null;
  @Column({ name: 'regionHablaMejor', type: 'varchar', length: 255, nullable: true }) regionHablaMejor: string | null;
  @Column({ name: 'regionHablaPeor', type: 'varchar', length: 255, nullable: true }) regionHablaPeor: string | null;
}
