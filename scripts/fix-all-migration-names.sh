#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

MIGRATIONS_DIR="server/src/database/migrations"

python3 - "$MIGRATIONS_DIR" <<'PY'
import sys, os, re, datetime
migrations_dir = sys.argv[1]

fixes = []
for fname in sorted(os.listdir(migrations_dir)):
    if not fname.endswith(".ts"):
        continue
    m = re.match(r"^(\d{13})-(.+)\.ts$", fname)
    if not m:
        continue
    stamp, _base = m.groups()
    path = os.path.join(migrations_dir, fname)
    with open(path) as f:
        c = f.read()
    orig = c

    def repl_class(mm):
        name = mm.group(1)
        return mm.group(0) if name.endswith(stamp) else f"export class {name}{stamp} implements MigrationInterface"
    c = re.sub(r"export class ([A-Za-z_]\w*) implements MigrationInterface", repl_class, c)

    def repl_name(mm):
        name = mm.group(1)
        return mm.group(0) if name.endswith(stamp) else f"name = '{name}{stamp}';"
    c = re.sub(r"name = '([A-Za-z_]\w*)';", repl_name, c)

    if c != orig:
        ts = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
        with open(f"{path}.bak.{ts}", "w") as f:
            f.write(orig)
        with open(path, "w") as f:
            f.write(c)
        fixes.append(path)

for p in fixes:
    print(f"✔ renombrada: {p}")
if not fixes:
    print("(sin cambios)")
PY

echo ""
echo "▶ Verificación final:"
errors=0
for f in server/src/database/migrations/*.ts; do
  cls=$(grep -oP 'export class \K\w+(?= implements MigrationInterface)' "$f" || true)
  nm=$(grep -oP "name = '\K\w+(?=')" "$f" || true)
  if [[ -n "$cls" ]] && ! [[ "$cls" =~ [0-9]{13}$ ]]; then
    echo "  ⚠ $f → clase '$cls'"; errors=$((errors+1))
  fi
  if [[ -n "$nm" ]] && ! [[ "$nm" =~ [0-9]{13}$ ]]; then
    echo "  ⚠ $f → name '$nm'"; errors=$((errors+1))
  fi
done
[[ $errors -eq 0 ]] && echo "(sin ⚠ = todo correcto)"
