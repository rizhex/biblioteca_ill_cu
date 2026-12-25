import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDigecuSequences1797700000000 implements MigrationInterface {
  name = 'AddDigecuSequences1797700000000';

  private async addSeq(qr: QueryRunner, table: string, col: string, seq: string) {
    await qr.query(`CREATE SEQUENCE IF NOT EXISTS digecu.${seq}`);
    await qr.query(
      `SELECT setval('digecu.${seq}',
         GREATEST((SELECT COALESCE(MAX(${col}), 0) + 1 FROM digecu.${table}), 1),
         false)`,
    );
    await qr.query(`ALTER TABLE digecu.${table} ALTER COLUMN ${col} SET DEFAULT nextval('digecu.${seq}')`);
    await qr.query(`ALTER SEQUENCE digecu.${seq} OWNED BY digecu.${table}.${col}`);
  }

  public async up(qr: QueryRunner): Promise<void> {
    await this.addSeq(qr, 'lema', 'id_lema', 'lema_id_seq');
    await this.addSeq(qr, 'definicion', 'id_definicion', 'definicion_id_seq');
    await this.addSeq(qr, 'compuesto', 'id_compuesto', 'compuesto_id_seq');
    await this.addSeq(qr, 'variante', 'id_variante', 'variante_id_seq');
    await this.addSeq(qr, 'geosinonimo', 'id_geosinonimo', 'geosinonimo_id_seq');
    await this.addSeq(qr, 'unidad', 'id_unidad', 'unidad_id_seq');
  }

  public async down(qr: QueryRunner): Promise<void> {
    const rows: [string, string, string][] = [
      ['lema', 'id_lema', 'lema_id_seq'],
      ['definicion', 'id_definicion', 'definicion_id_seq'],
      ['compuesto', 'id_compuesto', 'compuesto_id_seq'],
      ['variante', 'id_variante', 'variante_id_seq'],
      ['geosinonimo', 'id_geosinonimo', 'geosinonimo_id_seq'],
      ['unidad', 'id_unidad', 'unidad_id_seq'],
    ];
    for (const [t, c, s] of rows) {
      await qr.query(`ALTER TABLE digecu.${t} ALTER COLUMN ${c} DROP DEFAULT`);
      await qr.query(`DROP SEQUENCE IF EXISTS digecu.${s}`);
    }
  }
}
