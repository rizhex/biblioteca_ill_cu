#!/usr/bin/env python3
"""ETL vol1.marca + vol1.texto_estatico desde el dump legacy."""
import re
from pathlib import Path

DUMP = None
for p in [Path('/tmp/legacy-diccionario.sql'),
          Path.home() / 'Documentos/projects/biblioteca_ill_cu/dumps/legacy-diccionario.sql']:
    if p.exists():
        DUMP = p; break
if not DUMP:
    raise SystemExit("No encontré legacy-diccionario.sql")

content = DUMP.read_text(encoding='utf-8', errors='replace')

def parse_inserts(content: str, table: str):
    """Devuelve todas las tuplas (lista de listas de str/None) de los INSERT INTO `table` VALUES ...;"""
    results = []
    needle = f"INSERT INTO `{table}` VALUES "
    idx = 0
    n = len(content)
    while True:
        pos = content.find(needle, idx)
        if pos < 0: break
        i = pos + len(needle)
        row, buf, in_str, depth = None, [], False, 0
        while i < n:
            ch = content[i]
            if in_str:
                if ch == '\\' and i + 1 < n:
                    nxt = content[i+1]
                    buf.append({'n':'\n','r':'\r','t':'\t','0':'\0'}.get(nxt, nxt))
                    i += 2; continue
                if ch == "'":
                    in_str = False; i += 1; continue
                buf.append(ch); i += 1; continue
            if ch == "'":
                in_str = True; buf = []; i += 1; continue
            if ch == '(':
                depth += 1
                if depth == 1:
                    row, buf = [], []
                else:
                    buf.append(ch)
                i += 1; continue
            if ch == ')':
                if depth == 1:
                    v = ''.join(buf).strip()
                    row.append(None if v == 'NULL' else v)
                    results.append(row)
                    row, buf, depth = None, [], 0
                else:
                    depth -= 1; buf.append(ch)
                i += 1; continue
            if ch == ',' and depth == 1:
                v = ''.join(buf).strip()
                row.append(None if v == 'NULL' else v)
                buf = []; i += 1; continue
            if ch == ';' and depth == 0:
                i += 1; break
            if depth == 0:
                i += 1; continue
            buf.append(ch); i += 1
        idx = i
    return results

def esc(s):
    if s is None: return 'NULL'
    return "'" + s.replace("'", "''").replace("\x00", "") + "'"

marcas = parse_inserts(content, 'marca')
tes = parse_inserts(content, 'texto_estatico')
print(f"marca: {len(marcas)}, texto_estatico: {len(tes)}")

sql = ["BEGIN;", "TRUNCATE vol1.marca;", "TRUNCATE vol1.texto_estatico;"]
for r in marcas:
    r = (r + [None]*6)[:6]
    sql.append("INSERT INTO vol1.marca (id_marca, css_class, nombre, opciones_data, styles, inner_tag) VALUES "
               f"({int(r[0])}, {esc(r[1])}, {esc(r[2])}, {esc(r[3])}, {esc(r[4])}, {esc(r[5])});")
for r in tes:
    r = (r + [None]*5)[:5]
    pos = int(r[2]) if r[2] not in (None, '', 'NULL') else None
    sql.append("INSERT INTO vol1.texto_estatico (id, contenido, posicion, tipo, titulo) VALUES "
               f"({int(r[0])}, {esc(r[1])}, {'NULL' if pos is None else pos}, {esc(r[3])}, {esc(r[4])});")
sql.append("COMMIT;")

out = Path('/tmp/vol1-etl-dump.sql')
out.write_text("\n".join(sql) + "\n", encoding='utf-8')
print(f"SQL -> {out} ({out.stat().st_size} bytes)")
