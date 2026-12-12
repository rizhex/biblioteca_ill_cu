import { MigrationInterface, QueryRunner } from 'typeorm';

export class MergeGeoDuplicates1796993989391 implements MigrationInterface {
  name = 'MergeGeoDuplicates1796993989391';

  public async up(q: QueryRunner): Promise<void> {
    // 1. Garantizar que existe el canónico "Cuba" (debería estar, con 4769 uses)
    const [cuba] = (await q.query(
      `SELECT id FROM geographic_usages WHERE code = 'Cuba' LIMIT 1`,
    )) as { id: string }[];
    if (!cuba) throw new Error('No existe el canónico "Cuba"');

    // 2. Merge de duplicados/typos → Cuba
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

    // 3. Merge de "Paraguay" duplicado (si existe más de uno)
    const paraguays: { id: string; uses: string }[] = await q.query(
      `SELECT gu.id, COUNT(s.id)::text AS uses
         FROM geographic_usages gu
         LEFT JOIN senses s ON s.geographic_usage_id = gu.id
        WHERE TRIM(gu.code) = 'Paraguay'
        GROUP BY gu.id
        ORDER BY COUNT(s.id) DESC, gu.id ASC`,
    );
    if (paraguays.length > 1) {
      const canonical = paraguays[0].id;
      for (let i = 1; i < paraguays.length; i++) {
        await q.query(
          `UPDATE senses SET geographic_usage_id = $1 WHERE geographic_usage_id = $2`,
          [canonical, paraguays[i].id],
        );
        await q.query(`DELETE FROM geographic_usages WHERE id = $1`, [paraguays[i].id]);
      }
    }
  }

  public async down(_q: QueryRunner): Promise<void> {
    // No-op
  }
}
