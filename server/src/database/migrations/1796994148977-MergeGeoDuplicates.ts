import { MigrationInterface, QueryRunner } from 'typeorm';

export class MergeGeoDuplicates1796994148977 implements MigrationInterface {
  name = 'MergeGeoDuplicates1796994148977';

  public async up(q: QueryRunner): Promise<void> {
    // Canónico "Cuba"
    const [cuba] = (await q.query(
      `SELECT id FROM geographic_usages WHERE code = 'Cuba' LIMIT 1`,
    )) as { id: string }[];
    if (!cuba) throw new Error('No existe el canónico "Cuba"');

    // Merge de duplicados/typos → Cuba
    // (Paraguay verificado: NO tiene duplicado, no se toca)
    for (const bad of ['cuba', 'Cubha']) {
      const rows: { id: string }[] = await q.query(
        `SELECT id FROM geographic_usages WHERE code = $1 AND id <> $2`,
        [bad, cuba.id],
      );
      for (const { id } of rows) {
        await q.query(
          `UPDATE senses SET geographic_usage_id = $1 WHERE geographic_usage_id = $2`,
          [cuba.id, id],
        );
        await q.query(`DELETE FROM geographic_usages WHERE id = $1`, [id]);
      }
    }
  }

  public async down(_q: QueryRunner): Promise<void> {
    // No-op: no se puede reconstruir la duplicación
  }
}
