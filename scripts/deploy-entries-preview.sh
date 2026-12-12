#!/usr/bin/env bash
set -euo pipefail

if [ ! -d server ] || [ ! -d client ]; then
  echo "⚠️  Ejecuta desde la raíz del repo (donde están server/ y client/)."
  exit 1
fi

echo "================================================================"
echo "  Preview de definición en lista de entradas del diccionario"
echo "================================================================"

BACKUP_DIR=".deploy-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

cp server/src/modules/lexicon/application/dto/lexicon-response.dto.ts "$BACKUP_DIR/"
cp server/src/modules/lexicon/application/services/lexicon-query.service.ts "$BACKUP_DIR/"
cp client/src/features/lexicon/types.ts "$BACKUP_DIR/" 2>/dev/null || true
cp client/src/pages/source-detail.tsx "$BACKUP_DIR/"
echo "[1/6] Backups en $BACKUP_DIR/"

# ================================================================
# 1) Backend: DTO
# ================================================================
echo "[2/6] Actualizando EntryListItemDto"

cat > /tmp/patch-dto.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/application/dto/lexicon-response.dto.ts";
let src = fs.readFileSync(path, "utf8");

if (src.includes("definitionPreview: string | null;") && src.match(/EntryListItemDto\s*\{[\s\S]*?definitionPreview/)) {
  console.log("  → ya estaba aplicado");
  process.exit(0);
}

src = src.replace(
  /(export interface EntryListItemDto \{[\s\S]*?childrenCount: number;)/,
  "$1\n  definitionPreview: string | null;",
);

fs.writeFileSync(path, src);
console.log("  ✓ EntryListItemDto actualizado");
EOF
node /tmp/patch-dto.cjs && rm /tmp/patch-dto.cjs

# ================================================================
# 2) Backend: SQL + map en listEntries
# ================================================================
echo "[3/6] Actualizando listEntries() en lexicon-query.service.ts"

cat > /tmp/patch-query.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/application/services/lexicon-query.service.ts";
let src = fs.readFileSync(path, "utf8");

// 2a. SQL: añadir definitionPreview junto a childrenCount
const sqlBefore = `(SELECT COUNT(*) FROM lexical_entries c WHERE c.parent_id = e.id)::int AS "childrenCount"`;
const sqlAfter = sqlBefore + `,
              (SELECT s2.definition_text FROM senses s2
                WHERE s2.entry_id = e.id
                ORDER BY s2.sense_number LIMIT 1) AS "definitionPreview"`;

if (src.includes(`AS "definitionPreview"`)) {
  console.log("  → SQL ya tenía definitionPreview");
} else if (src.includes(sqlBefore)) {
  src = src.replace(sqlBefore, sqlAfter);
  console.log("  ✓ SQL actualizado");
} else {
  console.error("  ✗ No encontré el fragmento de childrenCount en el SQL de listEntries");
  console.error("    Revisa a mano: " + path);
  process.exit(1);
}

// 2b. Map del resultado
const mapBefore = `childrenCount: Number(r.childrenCount ?? 0),`;
const mapAfter = mapBefore + `
        definitionPreview: r.definitionPreview ?? null,`;

if (src.includes("definitionPreview: r.definitionPreview ?? null")) {
  console.log("  → map ya tenía definitionPreview");
} else if (src.includes(mapBefore)) {
  src = src.replace(mapBefore, mapAfter);
  console.log("  ✓ map actualizado");
} else {
  console.error("  ✗ No encontré 'childrenCount: Number(r.childrenCount ?? 0),' en el map");
  process.exit(1);
}

fs.writeFileSync(path, src);
EOF
node /tmp/patch-query.cjs && rm /tmp/patch-query.cjs

# ================================================================
# 3) Frontend: types
# ================================================================
echo "[4/6] Actualizando EntryListItem en types.ts"

cat > /tmp/patch-types.cjs <<'EOF'
const fs = require("fs");
const path = "client/src/features/lexicon/types.ts";
let src = fs.readFileSync(path, "utf8");

if (/EntryListItem\s*\{[\s\S]*?definitionPreview/.test(src)) {
  console.log("  → ya estaba aplicado");
  process.exit(0);
}

src = src.replace(
  /(export interface EntryListItem \{[\s\S]*?childrenCount: number;)/,
  "$1\n  definitionPreview: string | null;",
);

fs.writeFileSync(path, src);
console.log("  ✓ EntryListItem actualizado");
EOF
node /tmp/patch-types.cjs && rm /tmp/patch-types.cjs

# ================================================================
# 4) Frontend: source-detail.tsx
# ================================================================
echo "[5/6] Actualizando source-detail.tsx"

cat > /tmp/patch-ui.cjs <<'EOF'
const fs = require("fs");
const path = "client/src/pages/source-detail.tsx";
let src = fs.readFileSync(path, "utf8");

if (src.includes("e.definitionPreview")) {
  console.log("  → ya estaba aplicado");
  process.exit(0);
}

// Patrón del <li> actual (el que sale con headwords + badges + ChevronRight)
const oldBlock = `                  <li key={e.id}>
                    <Link
                      to={\`/entries/\${e.id}\`}
                      className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50"
                    >
                      <span className="font-serif text-lg font-medium shrink-0">
                        {e.headwords.join(', ') || <em className="text-muted-foreground">—</em>}
                      </span>

                      {e.parentId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                          <CornerDownRight size={10} />
                          sub-entrada
                        </span>
                      )}

                      <span className="text-xs text-muted-foreground">
                        {e.senseCount} {e.senseCount === 1 ? 'acepción' : 'acepciones'}
                      </span>

                      {e.manuallyEdited && (
                        <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                          editada
                        </span>
                      )}

                      {e.childrenCount > 0 && (
                        <span className="rounded-full bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary">
                          {e.childrenCount} sub-entrada{e.childrenCount === 1 ? '' : 's'}
                        </span>
                      )}

                      <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                    </Link>
                  </li>`;

const newBlock = `                  <li key={e.id}>
                    <Link
                      to={\`/entries/\${e.id}\`}
                      className="block px-5 py-3 transition hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-serif text-lg font-medium shrink-0">
                          {e.headwords.join(', ') || <em className="text-muted-foreground">—</em>}
                        </span>

                        {e.parentId && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            <CornerDownRight size={10} />
                            sub-entrada
                          </span>
                        )}

                        <span className="text-xs text-muted-foreground">
                          {e.senseCount} {e.senseCount === 1 ? 'acepción' : 'acepciones'}
                        </span>

                        {e.manuallyEdited && (
                          <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                            editada
                          </span>
                        )}

                        {e.childrenCount > 0 && (
                          <span className="rounded-full bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary">
                            {e.childrenCount} sub-entrada{e.childrenCount === 1 ? '' : 's'}
                          </span>
                        )}

                        <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                      </div>

                      {e.definitionPreview && (
                        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                          {e.definitionPreview}
                        </p>
                      )}
                    </Link>
                  </li>`;

if (!src.includes(oldBlock)) {
  console.error("  ✗ No encontré el bloque <li> actual. Revisa source-detail.tsx a mano.");
  console.error("    El formato puede haber cambiado si tocaste el archivo.");
  process.exit(1);
}

src = src.replace(oldBlock, newBlock);
fs.writeFileSync(path, src);
console.log("  ✓ source-detail.tsx actualizado");
EOF
node /tmp/patch-ui.cjs && rm /tmp/patch-ui.cjs

# ================================================================
# 5) Build
# ================================================================
echo "[6/6] Verificando builds..."

cd server
npm run build
cd ..

cd client
npm run build
cd ..

# ================================================================
# 6) Commit + push
# ================================================================
echo
echo "================================================================"
echo "  Commit + push"
echo "================================================================"

git add \
  server/src/modules/lexicon/application/dto/lexicon-response.dto.ts \
  server/src/modules/lexicon/application/services/lexicon-query.service.ts \
  client/src/features/lexicon/types.ts \
  client/src/pages/source-detail.tsx

git status -sb

git commit -m "feat(entries): preview de definición en la lista de entradas del diccionario" \
  || echo "  → nada nuevo que commitear"

git push origin main

echo
echo "================================================================"
echo "  ✓ Push completado"
echo "================================================================"
echo
cat <<'SERVER_CMDS'
Ahora EN EL SERVER (SSH como tadmin):

  cd /home/tadmin/biblioteca_ill_cu
  git pull

  # Backend
  cd server
  npm run build
  sudo systemctl restart biblioteca
  sleep 2
  curl -s http://127.0.0.1:3001/api/lexicon/sources | jq -r '.[0].id' | head -1

  # Frontend
  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist

SERVER_CMDS