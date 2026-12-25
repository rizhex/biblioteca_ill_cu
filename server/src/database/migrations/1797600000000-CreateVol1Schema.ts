import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVol1Schema1797600000000 implements MigrationInterface {
  name = 'CreateVol1Schema1797600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS vol1`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vol1.lema (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        source_id uuid NOT NULL REFERENCES public.dictionary_sources(id) ON DELETE CASCADE,
        texto varchar(500) NOT NULL,
        orden integer NOT NULL DEFAULT 0,
        legacy_entry_id uuid UNIQUE REFERENCES public.lexical_entries(id) ON DELETE SET NULL
      )`);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_vol1_lema_source ON vol1.lema(source_id)`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_vol1_lema_texto ON vol1.lema(texto)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vol1.definicion (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        lema_id uuid NOT NULL REFERENCES vol1.lema(id) ON DELETE CASCADE,
        sense_number integer NOT NULL,
        definition_html text NOT NULL,
        legacy_sense_id uuid UNIQUE REFERENCES public.senses(id) ON DELETE SET NULL
      )`);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_vol1_def_lema ON vol1.definicion(lema_id)`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_vol1_def_sense ON vol1.definicion(sense_number)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vol1.marca (
        id_marca integer PRIMARY KEY,
        css_class varchar(50),
        nombre varchar(255),
        opciones_data text,
        styles text,
        inner_tag varchar(50)
      )`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vol1.texto_estatico (
        id integer PRIMARY KEY,
        contenido text,
        posicion integer,
        tipo varchar(50),
        titulo varchar(1024)
      )`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP SCHEMA IF EXISTS vol1 CASCADE`);
  }
}
