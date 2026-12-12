#!/usr/bin/env bash
# Uso: bash scripts/dump-context-fase2.sh
# Genera ./context-dump-fase2.txt con todo lo que necesito para la Fase 2 (volúmenes).
set -uo pipefail
shopt -s nullglob

OUT="${OUT:-context-dump-fase2.txt}"
: > "$OUT"

dump() {
  local f="$1"
  if [[ -f "$f" ]]; then
    {
      echo "==================== $f ===================="
      cat "$f"
      echo ""
    } >> "$OUT"
  else
    echo "!! MISSING: $f" >> "$OUT"
  fi
}

dump_glob() {
  local pattern="$1"
  local found=0
  for f in $pattern; do found=1; dump "$f"; done
  [[ $found -eq 0 ]] && echo "!! NO MATCH: $pattern" >> "$OUT"
  return 0
}

### ---------- BACKEND ----------
dump server/src/modules/lexicon/lexicon.controller.ts
dump server/src/modules/lexicon/lexicon-editor.controller.ts
dump server/src/modules/lexicon/lexicon-admin.controller.ts
dump server/src/modules/lexicon/application/services/catalog.service.ts
dump server/src/modules/lexicon/application/dto/parsed-entry.dto.ts
dump server/src/modules/lexicon/application/dto/write/create-entry.dto.ts
dump server/src/modules/lexicon/application/dto/write/create-headword.dto.ts
dump server/src/modules/lexicon/application/dto/write/create-sense.dto.ts
dump server/src/modules/lexicon/application/dto/write/create-cross-reference.dto.ts
dump server/src/modules/lexicon/domain/models/lexical-entry.model.ts
dump server/src/modules/lexicon/domain/models/headword.model.ts
dump server/src/modules/lexicon/domain/models/sense.model.ts

# Patrón de auth (Public / Roles / guards)
dump_glob 'server/src/modules/auth/infrastructure/decorators/*.ts'
dump_glob 'server/src/modules/auth/infrastructure/guards/*.ts'
dump server/src/modules/auth/auth.module.ts

dump server/src/main.ts
dump server/src/app.module.ts
dump server/package.json
dump server/tsconfig.json
dump server/src/database/migrations/1796836971209-EnablePgTrgm.ts

### ---------- FRONTEND ----------
# Router (prueba varias rutas habituales)
dump client/src/App.tsx
dump client/src/app.tsx
dump client/src/main.tsx
dump client/src/routes.tsx
dump client/src/router.tsx
dump client/src/AppRoutes.tsx

dump client/src/lib/api.ts
dump client/src/lib/utils.ts
dump client/src/stores/auth.store.ts
dump client/src/components/ui/primitives.tsx

# Páginas que las rutas ya referencian y no me has pasado
dump client/src/pages/entry-detail.tsx
dump client/src/pages/entry-edit.tsx
dump client/src/pages/source-new.tsx
dump client/src/pages/admin/sources-tab.tsx
dump client/src/pages/admin/users-tab.tsx

dump client/package.json
dump client/tsconfig.json

### ---------- ÁRBOLES (para detectar archivos que no conozco) ----------
{
  echo "==================== TREE: server/src/modules/lexicon ===================="
  find server/src/modules/lexicon -type f -name '*.ts' | sort
  echo ""
  echo "==================== TREE: server/src/modules/auth ===================="
  find server/src/modules/auth -type f -name '*.ts' | sort
  echo ""
  echo "==================== TREE: client/src ===================="
  find client/src -type f \( -name '*.ts' -o -name '*.tsx' \) | sort
  echo ""
} >> "$OUT"

echo "OK -> $OUT ($(wc -l < "$OUT") líneas)"
echo ""
echo "=== ARCHIVOS FALTANTES ==="
grep '^!!' "$OUT" || echo "(ninguno)"