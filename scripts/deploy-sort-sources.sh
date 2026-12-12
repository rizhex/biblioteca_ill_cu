#!/usr/bin/env bash
set -euo pipefail

# Ejecutar desde la raíz del repo
if [ ! -d server ] || [ ! -d client ]; then
  echo "⚠️  Ejecuta desde la raíz del repo (donde están server/ y client/)."
  exit 1
fi

echo "================================================================"
echo "  Deploy: orden alfabético + fix geo_iso"
echo "================================================================"

# ------------------------------------------------------------------
# Sanity checks del entorno
# ------------------------------------------------------------------
command -v node >/dev/null || { echo "✗ node no está en el PATH"; exit 1; }
command -v npm  >/dev/null || { echo "✗ npm no está en el PATH";  exit 1; }
echo "node: $(node -v)   npm: $(npm -v)"

# ------------------------------------------------------------------
# Backup de los archivos que se van a tocar
# ------------------------------------------------------------------
TS=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR=".deploy-backup-$TS"
mkdir -p "$BACKUP_DIR"

QUERY=server/src/modules/lexicon/application/services/lexicon-query.service.ts
ENTITY=server/src/modules/lexicon/infrastructure/persistence/typeorm/entities/dictionary-source.entity.ts

cp "$QUERY"  "$BACKUP_DIR/" 2>/dev/null || true
cp "$ENTITY" "$BACKUP_DIR/" 2>/dev/null || true
echo "[1/6] Backups en $BACKUP_DIR/"

# ------------------------------------------------------------------
# 1) Orden alfabético en listSources()
# ------------------------------------------------------------------
echo "[2/6] Aplicando orden alfabético en lexicon-query.service.ts"

cat > /tmp/patch-order.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/application/services/lexicon-query.service.ts";
let src = fs.readFileSync(path, "utf8");

if (/ORDER BY COALESCE\(ds\.title,\s*ds\.file_name\)\s+ASC/i.test(src)) {
  console.log("  → ya estaba aplicado, nada que hacer");
  process.exit(0);
}

if (!/ORDER BY ds\.created_at DESC/.test(src)) {
  console.error("  ✗ No encontré 'ORDER BY ds.created_at DESC' en listSources().");
  console.error("    Revisa el archivo a mano: " + path);
  process.exit(1);
}

src = src.replace(
  /ORDER BY ds\.created_at DESC/g,
  "ORDER BY COALESCE(ds.title, ds.file_name) ASC",
);

fs.writeFileSync(path, src);
console.log("  ✓ ORDER BY alfabético aplicado");
EOF

node /tmp/patch-order.cjs
rm -f /tmp/patch-order.cjs

# ------------------------------------------------------------------
# 2) geo_iso varchar(10) → varchar(100)
# ------------------------------------------------------------------
echo "[3/6] Verificando geo_iso en dictionary-source.entity.ts"

GEO_FIX_NEEDED=0
if grep -qE "geo_iso.*length: ?100" "$ENTITY"; then
  echo "  → ya estaba en length: 100"
elif grep -qE "geo_iso.*length: ?10" "$ENTITY"; then
  echo "  → aplicando varchar(10) → varchar(100)"
  sed -i "s/length: 10, nullable: true }) geoIso/length: 100, nullable: true }) geoIso/" "$ENTITY"
  GEO_FIX_NEEDED=1
else
  echo "  ⚠️  no pude detectar el patrón. Revisa a mano:"
  grep -n "geo_iso\|geoIso" "$ENTITY" || true
fi

# ------------------------------------------------------------------
# 3) Generar migración si cambió geo_iso
# ------------------------------------------------------------------
if [ "$GEO_FIX_NEEDED" = "1" ]; then
  echo "[4/6] Generando migración WidenGeoIso"
  cd server

  EXISTING=$(ls src/database/migrations/*WidenGeoIso*.ts 2>/dev/null || true)
  if [ -n "$EXISTING" ]; then
    echo "  → ya existe: $EXISTING (no se regenera)"
  else
    npm run migration:generate -- src/database/migrations/WidenGeoIso
  fi

  echo "  → verificando build del server..."
  npm run build
  cd ..
else
  echo "[4/6] Sin migración nueva. Verificando build del server..."
  cd server
  npm run build
  cd ..
fi

# ------------------------------------------------------------------
# 4) Verificar build del cliente
# ------------------------------------------------------------------
echo "[5/6] Verificando build del cliente..."
cd client
if npm run build >/dev/null 2>&1; then
  echo "  ✓ cliente compila"
else
  echo "  ⚠️  el cliente no compiló (no afectado por estos cambios, pero revisa)"
fi
cd ..

# ------------------------------------------------------------------
# 5) Commit + push
# ------------------------------------------------------------------
echo
echo "================================================================"
echo "  [6/6] Commit + push"
echo "================================================================"

FILES=("$QUERY" "$ENTITY")
if [ "$GEO_FIX_NEEDED" = "1" ]; then
  for f in server/src/database/migrations/*WidenGeoIso*.ts; do
    [ -f "$f" ] && FILES+=("$f")
  done
fi

git add "${FILES[@]}"
echo "Archivos staged:"
git diff --cached --name-only
echo

if [ "$GEO_FIX_NEEDED" = "1" ]; then
  MSG="feat(server): orden alfabético en listSources + geo_iso varchar(100)"
else
  MSG="feat(server): ordenar diccionarios alfabéticamente por título"
fi

if git diff --cached --quiet; then
  echo "  → nada nuevo que commitear (ya estaba en el repo)"
else
  git commit -m "$MSG"
fi

git push origin main

echo
echo "================================================================"
echo "  ✓ Push completado"
echo "================================================================"
echo
echo "Ahora EN EL SERVER (SSH como tadmin), ejecuta:"
echo
cat <<'SERVER_CMDS'
  cd /home/tadmin/biblioteca_ill_cu
  git pull

  # Backend
  cd server
  npm run build
  npm run migration:run         # solo aplicará WidenGeoIso si era nueva

  sudo systemctl restart biblioteca
  sleep 2
  sudo systemctl status biblioteca --no-pager | head -6

  # Verificar orden (debe salir alfabético)
  curl -s http://127.0.0.1:3001/api/lexicon/sources | jq '.[].title'

  # Frontend (por si acaso, aunque no lo tocamos)
  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist
SERVER_CMDS