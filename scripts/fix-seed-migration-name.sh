#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

TS_FILE="server/src/database/migrations/1796993125374-SeedLexiconCatalogs.ts"
STAMP="1796993125374"

if [[ ! -f "$TS_FILE" ]]; then
  echo "✘ No existe $TS_FILE"; exit 1
fi

cp "$TS_FILE" "${TS_FILE}.bak.$(date +%s)"
echo "▶ Backup creado"

python3 - "$TS_FILE" "$STAMP" <<'PY'
import sys, re
path, stamp = sys.argv[1], sys.argv[2]
with open(path) as f:
    c = f.read()

c = re.sub(
    r"export class SeedLexiconCatalogs implements MigrationInterface",
    f"export class SeedLexiconCatalogs{stamp} implements MigrationInterface",
    c,
)
c = re.sub(
    r"name = 'SeedLexiconCatalogs';",
    f"name = 'SeedLexiconCatalogs{stamp}';",
    c,
)
with open(path, "w") as f:
    f.write(c)
print(f"✔ Clase y name renombrados con timestamp {stamp}")
PY

echo ""
echo "▶ Verificando TODAS las migraciones (clase debe terminar en 13 dígitos):"
for f in server/src/database/migrations/*.ts; do
  cls=$(grep -oP 'export class \K\w+(?= implements MigrationInterface)' "$f" || true)
  if [[ -z "$cls" ]]; then continue; fi
  if ! [[ "$cls" =~ [0-9]{13}$ ]]; then
    echo "  ⚠ $f → clase '$cls' NO termina en timestamp"
  fi
  nm=$(grep -oP "name = '\K\w+(?=')" "$f" || true)
  if [[ -n "$nm" ]] && ! [[ "$nm" =~ [0-9]{13}$ ]]; then
    echo "  ⚠ $f → name '$nm' NO termina en timestamp"
  fi
done
echo "(sin ⚠ = todo correcto)"
