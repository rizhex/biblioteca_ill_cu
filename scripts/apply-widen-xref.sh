#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

MIGRATION="server/src/database/migrations/1797500000000-WidenCrossReferenceTarget.ts"
PARSER="server/scripts/import-legacy.ts"
STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP=".backup-widen-xref-$STAMP"
mkdir -p "$BACKUP"
echo "▶ Backups en $BACKUP/"
echo ""

bk() {
  if [[ -f "$1" ]]; then
    mkdir -p "$BACKUP/$(dirname "$1")"
    cp "$1" "$BACKUP/$1"
    echo "  · backup: $1"
  fi
}

# ──────────────────────────────────────────────────────────────
# 1) Migración
# ──────────────────────────────────────────────────────────────
if [[ -f "$MIGRATION" ]]; then
  echo "⏭  Migración ya existe: $MIGRATION"
else
  bk "$MIGRATION"
  mkdir -p "$(dirname "$MIGRATION")"
  cat > "$MIGRATION" <<'TS'
import { MigrationInterface, QueryRunner } from 'typeorm';

export class WidenCrossReferenceTarget1797500000000 implements MigrationInterface {
  name = 'WidenCrossReferenceTarget1797500000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE text`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE varchar(255)
       USING LEFT("target_text", 255)`,
    );
  }
}
TS
  echo "  ✔ creado: $MIGRATION"
fi

# ──────────────────────────────────────────────────────────────
# 2) Parser: limitar candidato a ≤200 chars (idempotente)
# ──────────────────────────────────────────────────────────────
if [[ ! -f "$PARSER" ]]; then
  echo "✘ No existe $PARSER — abort"
  exit 1
fi

if grep -q 'candidate.length <= 200' "$PARSER"; then
  echo "⏭  Parser ya patcheado (cap 200 chars)"
else
  bk "$PARSER"
  python3 - "$PARSER" <<'PY'
import sys, re
p = sys.argv[1]
c = open(p, encoding='utf-8').read()

# patrón 1: una sola línea
pat1 = re.compile(r"if \(m\) target = m\[1\]\.trim\(\);")
# patrón 2: con indentación dentro del bloque
pat2 = re.compile(r"if \(m\) target = m\[1\]\.trim\(\);\n(\s*)break;")

replacement = (
    "if (m) {\n"
    "          const candidate = m[1].trim();\n"
    "          if (candidate.length > 0 && candidate.length <= 200) target = candidate;\n"
    "        }"
)

if "candidate.length <= 200" in c:
    print("  ⏭  ya estaba")
    sys.exit(0)

if pat1.search(c):
    c2 = pat1.sub(replacement, c, count=1)
elif pat2.search(c):
    c2 = pat2.sub(replacement + "\n        break;", c, count=1)
else:
    print("  ✘ no se encontró la asignación de 'target'; revisa manualmente")
    sys.exit(1)

open(p, 'w', encoding='utf-8').write(c2)
print("  ✔ parser: cap 200 chars aplicado")
PY
fi

# Cap defensivo en el INSERT (por si acaso)
if ! grep -q 'ref.targetText.slice(0, 2000)' "$PARSER"; then
  bk "$PARSER"
  python3 - "$PARSER" <<'PY'
import sys
p = sys.argv[1]
c = open(p, encoding='utf-8').read()
changed = False
for old, new in [
    ("[senseId, ref.targetText]);", "[senseId, ref.targetText.slice(0, 2000)]);"),
    ("[senseId, ref.targetText],", "[senseId, ref.targetText.slice(0, 2000)],"),
]:
    if old in c:
        c = c.replace(old, new, 1)
        changed = True
        break
if changed:
    open(p, 'w', encoding='utf-8').write(c)
    print("  ✔ parser: slice(0, 2000) en INSERT de refs")
else:
    print("  ⏭  sin cambios en INSERT (o ya estaba)")
PY
fi

# ──────────────────────────────────────────────────────────────
# 3) Compilar (tsc, sin escribir dist)
# ──────────────────────────────────────────────────────────────
echo ""
echo "▶ Compilando (tsc)..."
cd server
npx tsc -p tsconfig.json --noEmit
echo "  ✔ tsc OK"
cd ..

# ──────────────────────────────────────────────────────────────
# 4) Aplicar migración
# ──────────────────────────────────────────────────────────────
echo ""
echo "▶ Estado de migraciones:"
cd server
npm run migration:show
echo ""
echo "▶ Aplicando migraciones pendientes..."
npm run migration:run
cd ..

# ──────────────────────────────────────────────────────────────
# 5) Verificar columna
# ──────────────────────────────────────────────────────────────
echo ""
echo "▶ Verificando tipo de cross_references.target_text..."
source <(grep -E '^DB_(HOST|PORT|USER|PASSWORD|NAME)=' server/.env | sed 's/^/export /')
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -c "
  SELECT column_name, data_type, character_maximum_length
    FROM information_schema.columns
   WHERE table_name='cross_references' AND column_name='target_text';
"

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo " ✔ Migración aplicada y verificada"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Backups: $BACKUP/"
echo ""
echo "Siguiente: rerun de los 4 diccionarios que fallaron:"
echo "  npx ts-node scripts/import-legacy.ts --dict=P-1836"
echo "  npx ts-node scripts/import-legacy.ts --dict=S-1921"
echo "  npx ts-node scripts/import-legacy.ts --dict=AS-1997"
echo "  npx ts-node scripts/import-legacy.ts --dict='H,W-2000'"
