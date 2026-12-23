import dotenv from 'dotenv';
import { homedir } from 'os';
import mysql from 'mysql2/promise';
import { Client } from 'pg';

dotenv.config({ path: process.env.ENV_FILE ?? `${homedir()}/biblioteca_ill_cu/server/.env` });

const MYSQL = {
  host: process.env.MYSQL_ETL_HOST ?? '127.0.0.1',
  port: Number(process.env.MYSQL_ETL_PORT ?? 3306),
  user: process.env.MYSQL_ETL_USER ?? 'root',
  password: process.env.MYSQL_ETL_PASSWORD ?? 'root',
  database: process.env.MYSQL_ETL_DATABASE ?? 'atlas',
};

const PG = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'biblioteca_app',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? 'biblioteca_ill',
};

const SPECS = [
  { src: 'provincia', dst: 'provincia', cols: [
    ['idProvincia','id_provincia'], ['nombre','nombre'],
    ['nombreAntes76','nombre_antes_76'], ['orden','orden'] ]},
  { src: 'municipio', dst: 'municipio', cols: [
    ['idMunicipio','id_municipio'], ['geoPath','geo_path'], ['nombre','nombre'],
    ['provincia_idProvincia','provincia_id_provincia'],
    ['posX','pos_x'], ['posY','pos_y'], ['geoCodigo','geo_codigo'] ]},
  { src: 'localidad', dst: 'localidad', cols: [
    ['idLocalidad','id_localidad'], ['comunicaciones','comunicaciones'],
    ['emigraciones','emigraciones'], ['fuentesTrabajo','fuentes_trabajo'],
    ['gentilicio','gentilicio'], ['inmigraciones','inmigraciones'],
    ['latitud','latitud'], ['longitud','longitud'],
    ['lugaresDepende','lugares_depende'], ['nombre','nombre'], ['zona','zona'],
    ['provincia_idProvincia','provincia_id_provincia'], ['municipio','municipio'],
    ['numero','numero'], ['categoria','categoria'],
    ['feriaFiestas','feria_fiestas'],
    ['matrimoniosLocalidades','matrimonios_localidades'],
    ['tipo','tipo'], ['centrosDocentes','centros_docentes'], ['orden','orden'],
    ['codigomunicipio','codigo_municipio'], ['ajustes','ajustes'],
    ['posX','pos_x'], ['posY','pos_y'] ]},
  { src: 'lema', dst: 'lema', cols: [
    ['idLema','id_lema'], ['exclamacion','exclamacion'], ['lema','lema'] ],
    bools: ['exclamacion'] },
  { src: 'marcagramatical', dst: 'marcagramatical', cols: [
    ['idMarca','id_marca'], ['marca','marca'],
    ['descripcion','descripcion'], ['orden','orden'] ]},
  { src: 'lexicotema', dst: 'lexicotema', cols: [
    ['idTema','id_tema'], ['nombre','nombre'], ['orden','orden'] ]},
  { src: 'compuesto', dst: 'compuesto', cols: [
    ['idCompuesto','id_compuesto'], ['compuesto','compuesto'],
    ['exclamacion','exclamacion'], ['lema_idLema','lema_id_lema'] ],
    bools: ['exclamacion'] },
  { src: 'variante', dst: 'variante', cols: [
    ['idVariante','id_variante'], ['variantesTexto','variantes_texto'],
    ['variante_idLema','lema_id_lema'] ]},
  { src: 'geosinonimo', dst: 'geosinonimo', cols: [
    ['idGeosinonimo','id_geosinonimo'],
    ['geosinonimoTexto','geosinonimo_texto'],
    ['geosinonimo_idLema','lema_id_lema'] ]},
  { src: 'unidad', dst: 'unidad', cols: [
    ['idUnidad','id_unidad'], ['exclamacion','exclamacion'],
    ['unidad','unidad'], ['lema_idLema','lema_id_lema'] ],
    bools: ['exclamacion'] },
  { src: 'lexicopregunta', dst: 'lexicopregunta', cols: [
    ['idPregunta','id_pregunta'], ['pregunta','pregunta'],
    ['tema_idTema','lexicotema_id_tema'], ['cotejo','cotejo'],
    ['entrada','entrada'], ['orden','orden'], ['definicion','definicion'],
    ['subcampo','subcampo'], ['activa','activa'],
    ['cientifico','cientifico'] ]},
  { src: 'definicion', dst: 'definicion', cols: [
    ['idDefinicion','id_definicion'], ['definicion','definicion'],
    ['observacion','observacion'], ['orden','orden'], ['respuesta','respuesta'],
    ['compuesto_idCompuesto','compuesto_id_compuesto'],
    ['lema_idLema','lema_id_lema'],
    ['marcaGramatical_idMarca','marca_gramatical_id_marca'],
    ['pregunta_idPregunta','pregunta_id_pregunta'],
    ['referenciaLema_idLema','referencia_lema_id_lema'],
    ['unidad_idUnidad','unidad_id_unidad'], ['noMostrar','no_mostrar'] ]},
  { src: 'definicion_geosinonimo', dst: 'definicion_geosinonimo', cols: [
    ['definicion_idDefinicion','definicion_id_definicion'],
    ['geosinonimos_idGeosinonimo','geosinonimo_id_geosinonimo'] ], batch: 1000 },
  { src: 'definicion_localidad', dst: 'definicion_localidad', cols: [
    ['definicion_idDefinicion','definicion_id_definicion'],
    ['localidades_idLocalidad','localidad_id_localidad'] ], batch: 1000 },
  { src: 'definicion_variante', dst: 'definicion_variante', cols: [
    ['definicion_idDefinicion','definicion_id_definicion'],
    ['variantes_idVariante','variante_id_variante'] ]},
  { src: 'repertorio', dst: 'repertorio', cols: [
    ['idRepertorio','id_repertorio'], ['categoriaPalabra','categoria_palabra'],
    ['enDiccionario','en_diccionario'], ['marcaGeografica','marca_geografica'],
    ['marcaGramatical','marca_gramatical'], ['observacion','observacion'],
    ['registro','registro'], ['respuesta','respuesta'],
    ['pregunta_idPregunta','pregunta_id_pregunta'], ['decu','decu'],
    ['observacionFon','observacion_fon'], ['observacionGraf','observacion_graf'],
    ['observacionMorf','observacion_morf'] ],
    bools: ['en_diccionario','decu'] },
];

const DEFAULT_BATCH = 500;

async function main() {
  const my = await mysql.createConnection(MYSQL);
  const pg = new Client(PG);
  await pg.connect();
  console.log('OK conectado a MariaDB y PostgreSQL');

  try {
    await pg.query('BEGIN');
    console.log('TRUNCATE digecu.* ...');
    await pg.query(`
      TRUNCATE
        digecu.definicion_geosinonimo, digecu.definicion_localidad,
        digecu.definicion_variante, digecu.definicion, digecu.repertorio,
        digecu.lexicopregunta, digecu.compuesto, digecu.variante,
        digecu.geosinonimo, digecu.unidad, digecu.lema, digecu.lexicotema,
        digecu.marcagramatical, digecu.municipio, digecu.localidad,
        digecu.provincia
      CASCADE`);

    for (const spec of SPECS) {
      const srcCols = spec.cols.map(c => c[0]);
      const dstCols = spec.cols.map(c => c[1]);
      const [rows] = await my.query(`SELECT ${srcCols.join(', ')} FROM ${spec.src}`);
      const mapped = rows.map(row => spec.cols.map(([s, d]) => {
        let v = row[s];
        if (spec.bools?.includes(d)) {
          v = v === null || v === undefined ? null : (v === 1 || v === true || v === '1');
        }
        return v;
      }));

      const bs = spec.batch ?? DEFAULT_BATCH;
      for (let i = 0; i < mapped.length; i += bs) {
        const slice = mapped.slice(i, i + bs);
        const params = [];
        const rowSql = slice.map(row => {
          const ph = row.map(v => { params.push(v); return `$${params.length}`; });
          return `(${ph.join(', ')})`;
        }).join(', ');
        await pg.query(
          `INSERT INTO digecu.${spec.dst} (${dstCols.join(', ')}) VALUES ${rowSql}`,
          params);
      }
      console.log(`  ${spec.dst}: ${rows.length} filas`);
    }

    await pg.query('COMMIT');
    console.log('COMMIT OK\n=== Verificación ===');
    let allOk = true;
    for (const spec of SPECS) {
      const [r] = await my.query(`SELECT COUNT(*) AS n FROM ${spec.src}`);
      const pgCount = Number((await pg.query(`SELECT COUNT(*) AS n FROM digecu.${spec.dst}`)).rows[0].n);
      const myCount = Number(r[0].n);
      const match = myCount === pgCount ? 'OK' : 'MISMATCH';
      if (myCount !== pgCount) allOk = false;
      console.log(`  ${spec.dst.padEnd(28)} MySQL=${myCount}  PG=${pgCount}  ${match}`);
    }
    if (!allOk) { console.error('Conteos NO coinciden'); process.exit(1); }
    console.log('Todo OK');
  } catch (e) {
    await pg.query('ROLLBACK');
    console.error('ERROR:', e.message);
    process.exit(1);
  } finally {
    await my.end();
    await pg.end();
  }
}

main();
