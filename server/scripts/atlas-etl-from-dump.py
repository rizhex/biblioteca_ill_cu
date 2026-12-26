#!/usr/bin/env python3
"""
ETL: /tmp/atlas_only.sql (dump MySQL) -> /tmp/atlas-etl-dump.sql (INSERTs PG)
Uso: python3 atlas-etl-from-dump.py /tmp/atlas_only.sql /tmp/atlas-etl-dump.sql
"""
import sys, re, os

ORDER = [
    "foneticatema", "gramaticatema",
    "foneticapregunta", "gramaticapregunta",
    "informante",
    "foneticarespuesta", "gramaticarespuesta", "lexicorespuesta",
    "informante_foneticatema", "informante_gramaticatema", "informante_lexicotema",
    "paginahtml",
]

COLS = {
    "foneticatema": ["idTema", "nombre", "orden"],
    "gramaticatema": ["idTema", "nombre", "orden"],
    "foneticapregunta": ["idPregunta", "pregunta", "tema_idTema", "cotejo", "entrada", "orden"],
    "gramaticapregunta": ["idPregunta", "pregunta", "tema_idTema", "cotejo", "entrada", "orden", "dataOpciones", "dataPreguntas", "tipo"],
    "informante": [
        "idInformante", "consideracionesLenguaPais", "consideracionesLenguaPaises",
        "escolaridad", "fechaNacimiento", "lenguaHabla", "nombre", "origenSocial",
        "oriundezAbuela", "oriundezAbuelo", "oriundezMadre", "oriundezPadre",
        "profesion", "sexo", "localidad_idLocalidad", "provincia_idProvincia",
        "edad", "grupoEtario", "oriundez", "oriundezAbuelaM", "oriundezAbuelaP",
        "oriundezAbueloM", "oriundezAbueloP", "oriundezConyuge", "viajes",
        "nivelEscolaridad", "orden", "colorPiel", "entrevistador", "extension",
        "fecha", "temasEntrevista", "tiempoEntrevista", "nombreLengua",
        "paisHablaMejor", "paisHablaPeor", "regionHablaMejor", "regionHablaPeor",
    ],
    "foneticarespuesta": [
        "idRespuesta", "otroInformante", "pesoFonetica", "pesoInvestigador",
        "respuestaFonetica", "respuestaOriginal", "informante_idInformante",
        "pregunta_idPregunta", "entrada_idPregunta", "primerAlofono",
        "segundoAlofono", "primeraglosa", "segundaglosa",
    ],
    "gramaticarespuesta": [
        "idRespuesta", "otroInformante", "pesoGramatica", "pesoInvestigador",
        "respuestaGramatica", "respuestaOriginal", "informante_idInformante",
        "pregunta_idPregunta", "data", "respuestaPrincipal", "respuestaSecundaria",
    ],
    "lexicorespuesta": [
        "idRespuesta", "otroInformante", "pesoInvestigador", "pesoLexico",
        "respuestaLexico", "respuestaOriginal", "informante_idInformante",
        "pregunta_idPregunta", "primeraFonetica", "segundaFonetica",
    ],
    "informante_foneticatema": ["informante_idInformante", "foneticaTemas_idTema"],
    "informante_gramaticatema": ["informante_idInformante", "gramaticaTemas_idTema"],
    "informante_lexicotema": ["informante_idInformante", "lexicoTemas_idTema"],
    "paginahtml": ["codigo", "contenido", "titulo"],
}

BOOL_COLS = {
    "foneticarespuesta": {"otroInformante"},
    "gramaticarespuesta": {"otroInformante"},
    "lexicorespuesta": {"otroInformante"},
}

NUM_COLS = {
    "foneticatema": {"idTema", "orden"},
    "gramaticatema": {"idTema", "orden"},
    "foneticapregunta": {"idPregunta", "tema_idTema", "orden"},
    "gramaticapregunta": {"idPregunta", "tema_idTema", "orden"},
    "informante": {"idInformante", "localidad_idLocalidad", "provincia_idProvincia", "edad", "orden"},
    "foneticarespuesta": {"idRespuesta", "pesoFonetica", "pesoInvestigador", "informante_idInformante", "pregunta_idPregunta", "entrada_idPregunta"},
    "gramaticarespuesta": {"idRespuesta", "pesoGramatica", "pesoInvestigador", "informante_idInformante", "pregunta_idPregunta"},
    "lexicorespuesta": {"idRespuesta", "pesoInvestigador", "pesoLexico", "informante_idInformante", "pregunta_idPregunta"},
    "informante_foneticatema": {"informante_idInformante", "foneticaTemas_idTema"},
    "informante_gramaticatema": {"informante_idInformante", "gramaticaTemas_idTema"},
    "informante_lexicotema": {"informante_idInformante", "lexicoTemas_idTema"},
}

DATETIME_COLS = {"informante": {"fechaNacimiento"}}


def parse_mysql_inserts(sql_text, table):
    rows = []
    pattern = re.compile(rf"INSERT INTO `{re.escape(table)}` VALUES ")
    pos = 0
    while True:
        m = pattern.search(sql_text, pos)
        if not m:
            break
        i = m.end()
        while i < len(sql_text):
            while i < len(sql_text) and sql_text[i] in " \n\r\t":
                i += 1
            if i >= len(sql_text):
                break
            if sql_text[i] == ";":
                i += 1; break
            if sql_text[i] != "(":
                break
            row, i = parse_tuple(sql_text, i)
            rows.append(row)
            while i < len(sql_text) and sql_text[i] in " \n\r\t":
                i += 1
            if i < len(sql_text) and sql_text[i] == ",":
                i += 1; continue
            if i < len(sql_text) and sql_text[i] == ";":
                i += 1; break
        pos = i
    return rows


def parse_tuple(s, i):
    assert s[i] == "("
    i += 1
    vals = []
    while i < len(s):
        while i < len(s) and s[i] in " \n\r\t":
            i += 1
        if i >= len(s):
            raise ValueError("Unexpected EOF in tuple")
        c = s[i]
        if c == "'":
            val, i = parse_string(s, i); vals.append(val)
        elif s[i:i+4].upper() == "NULL" and (i + 4 >= len(s) or s[i+4] in " ,)\n\r\t"):
            vals.append(None); i += 4
        elif c == "b" and i + 1 < len(s) and s[i+1] == "'":
            val, i = parse_string(s, i + 1); vals.append(val)
        elif s[i:i+7].lower() == "_binary":
            j = i + 7
            while j < len(s) and s[j] in " \t": j += 1
            val, i = parse_string(s, j); vals.append(val)
        else:
            j = i
            while j < len(s) and s[j] not in ",)": j += 1
            tok = s[i:j].strip()
            vals.append(None if tok.upper() == "NULL" else tok)
            i = j
        while i < len(s) and s[i] in " \n\r\t":
            i += 1
        if i >= len(s):
            raise ValueError("Unexpected EOF in tuple (after value)")
        if s[i] == ",":
            i += 1; continue
        if s[i] == ")":
            return vals, i + 1
        raise ValueError(f"Expected , or ) at {i}, got {s[i]!r}")
    raise ValueError("Unterminated tuple")


def parse_string(s, i):
    assert s[i] == "'"
    i += 1
    out = []
    while i < len(s):
        c = s[i]
        if c == "\\":
            if i + 1 >= len(s):
                raise ValueError("Unexpected EOF in string escape")
            nxt = s[i + 1]
            out.append({
                "n": "\n", "r": "\r", "t": "\t", "0": "\0",
                "b": "\b", "Z": "\x1a",
                "\\": "\\", "'": "'", '"': '"',
            }.get(nxt, nxt))
            i += 2; continue
        if c == "'":
            if i + 1 < len(s) and s[i + 1] == "'":
                out.append("'"); i += 2; continue
            return "".join(out), i + 1
        out.append(c); i += 1
    raise ValueError("Unterminated string")


def to_bool(v):
    if v is None: return None
    s = str(v).strip()
    if s in ("1", "true", "TRUE", "\x01"): return True
    if s in ("0", "false", "FALSE", "\x00", ""): return False
    try:
        return bool(int(s))
    except Exception:
        return bool(s)


def pg_escape(v, is_bool=False, is_num=False, is_datetime=False):
    if v is None: return "NULL"
    if is_bool: return "true" if to_bool(v) else "false"
    if is_num: return str(v)
    if is_datetime:
        s = str(v).strip()
        if s.startswith("0000-00-00"): return "NULL"
        return "'" + s.replace("'", "''") + "'"
    return "'" + str(v).replace("'", "''") + "'"


def emit_inserts(table, rows, cols):
    if not rows: return ""
    bool_cols = BOOL_COLS.get(table, set())
    num_cols = NUM_COLS.get(table, set())
    dt_cols = DATETIME_COLS.get(table, set())
    out = []
    batch = 1000
    cols_sql = ",".join(f'"{c}"' for c in cols)
    for start in range(0, len(rows), batch):
        chunk = rows[start:start + batch]
        vals_sql = []
        for r in chunk:
            if len(r) != len(cols):
                raise ValueError(f"{table}: fila con {len(r)} valores, esperados {len(cols)}: {r[:5]}")
            r2 = []
            for c, v in zip(cols, r):
                if c in bool_cols: r2.append(pg_escape(v, is_bool=True))
                elif c in num_cols: r2.append(pg_escape(v, is_num=True))
                elif c in dt_cols: r2.append(pg_escape(v, is_datetime=True))
                else: r2.append(pg_escape(v))
            vals_sql.append("(" + ",".join(r2) + ")")
        out.append(f'INSERT INTO atlas."{table}" ({cols_sql}) VALUES\n  ' + ",\n  ".join(vals_sql) + ";")
    return "\n".join(out)


def main():
    if len(sys.argv) < 3:
        print(f"Uso: {sys.argv[0]} <atlas_only.sql> <atlas-etl-dump.sql>"); sys.exit(1)
    src, dst = sys.argv[1], sys.argv[2]
    with open(src, "r", encoding="utf-8", errors="replace") as f:
        sql = f.read().replace("\r\n", "\n")
    out = ["SET session_replication_role = replica;", "BEGIN;"]
    for t in ORDER:
        rows = parse_mysql_inserts(sql, t)
        cols = COLS[t]
        print(f"  {t}: {len(rows)} filas", file=sys.stderr)
        out.append(f"\n-- {t}: {len(rows)} filas")
        out.append(emit_inserts(t, rows, cols))
    out.append("\n-- setval de secuencias")
    for t, pk in [
        ("foneticatema", "idTema"), ("gramaticatema", "idTema"),
        ("foneticapregunta", "idPregunta"), ("gramaticapregunta", "idPregunta"),
        ("informante", "idInformante"),
        ("foneticarespuesta", "idRespuesta"), ("gramaticarespuesta", "idRespuesta"),
        ("lexicorespuesta", "idRespuesta"),
    ]:
        out.append(
            f"SELECT setval(pg_get_serial_sequence('atlas.{t}', '{pk}'), "
            f"COALESCE((SELECT MAX(\"{pk}\") FROM atlas.{t}), 0) + 1, false);"
        )
    out.append("COMMIT;")
    out.append("SET session_replication_role = DEFAULT;")
    with open(dst, "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    print(f"OK -> {dst} ({os.path.getsize(dst)} bytes)", file=sys.stderr)


if __name__ == "__main__":
    main()
