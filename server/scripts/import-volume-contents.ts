import 'dotenv/config';
import * as mysql from 'mysql2/promise';
import { Client as PgClient } from 'pg';

interface Options { dryRun: boolean; volumeSlug: string; }

function parseArgs(): Options {
  const o: Options = { dryRun: false, volumeSlug: 'volumen-1' };
  for (const a of process.argv.slice(2)) {
    if (a === '--dry-run') o.dryRun = true;
    else if (a.startsWith('--volume=')) o.volumeSlug = a.slice(9);
  }
  return o;
}

async function main() {
  const opts = parseArgs();
  console.log('▶ Opciones:', opts);

  const maria = await mysql.createConnection({
    host: process.env.MYSQL_HOST ?? '127.0.0.1',
    user: process.env.MYSQL_USER ?? 'etl',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE ?? 'diccionario',
    charset: 'utf8mb4',
  });
  console.log('✔ MariaDB conectada');

  const pg = new PgClient(
    process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL }
      : {
          host: process.env.DB_HOST ?? '127.0.0.1',
          port: Number(process.env.DB_PORT ?? 5432),
          user: process.env.DB_USER ?? '',
          password: process.env.DB_PASSWORD ?? '',
          database: process.env.DB_NAME ?? '',
        },
  );
  await pg.connect();
  console.log('✔ PostgreSQL conectada');

  try {
    const v = await pg.query<{ id: string }>('SELECT id FROM volumes WHERE slug = $1', [opts.volumeSlug]);
    if (!v.rows[0]) throw new Error(`Volumen "${opts.volumeSlug}" no existe`);
    const volumeId = v.rows[0].id;
    console.log(`  volumen ${opts.volumeSlug} = ${volumeId}`);

    const [rows] = await maria.query(
      'SELECT id, tipo, titulo, posicion, contenido FROM texto_estatico ORDER BY tipo, posicion, id',
    ) as any[];
    console.log(`  ${rows.length} filas en texto_estatico`);

    if (opts.dryRun) {
      for (const r of rows) {
        console.log(`    · [${r.tipo}] pos=${r.posicion ?? 0} len=${(r.contenido ?? '').length} → ${(r.titulo || '(sin título)').slice(0, 60)}`);
      }
      console.log('\n(DRY RUN — no se escribió nada)');
      return;
    }

    await pg.query('BEGIN');
    try {
      let created = 0, updated = 0;

      for (const r of rows) {
        const type = (r.tipo ?? 'general').trim().slice(0, 50);
        const position = Number(r.posicion ?? 0);
        const title = (r.titulo && String(r.titulo).trim()) || null;
        const content = r.contenido ?? null;

        const existing = await pg.query<{ id: string }>(
          `SELECT id FROM volume_contents
            WHERE volume_id = $1 AND type = $2 AND position = $3
            LIMIT 1`,
          [volumeId, type, position],
        );

        if (existing.rows[0]) {
          await pg.query(
            `UPDATE volume_contents SET title = $2, content = $3 WHERE id = $1`,
            [existing.rows[0].id, title, content],
          );
          updated++;
        } else {
          await pg.query(
            `INSERT INTO volume_contents (volume_id, type, title, content, position)
             VALUES ($1, $2, $3, $4, $5)`,
            [volumeId, type, title, content, position],
          );
          created++;
        }
      }

      await pg.query('COMMIT');
      console.log(`\n═══════════════════════════════════════════════════`);
      console.log(`Total: ${created} nuevos, ${updated} actualizados (${rows.length} total)`);
      console.log(`═══════════════════════════════════════════════════`);
    } catch (err) {
      await pg.query('ROLLBACK');
      throw err;
    }
  } finally {
    await mariadb_close(maria);
    await pg.end();
  }
}

async function mariadb_close(c: mysql.Connection): Promise<void> {
  try { await c.end(); } catch {}
}

main().catch((e) => { console.error(e); process.exit(1); });
