#!/usr/bin/env bash
set -uo pipefail
shopt -s nullglob

OUT="${OUT:-context-dump-fase2-extra.txt}"
: > "$OUT"

dump() {
  local f="$1"
  if [[ -f "$f" ]]; then
    { echo "==================== $f ===================="; cat "$f"; echo ""; } >> "$OUT"
  else
    echo "!! MISSING: $f" >> "$OUT"
  fi
}

dump client/src/features/tesoro/routes.tsx
dump client/src/features/tesoro/tesoro-layout.tsx
dump client/src/features/tesoro/tesoro-sidebar.tsx
dump client/src/features/tesoro/tesoro-search-bar.tsx
dump client/src/features/library/sections.ts
dump client/src/pages/library-home.tsx
dump client/src/pages/new-entry.tsx
dump client/src/components/layout/library-layout.tsx
dump client/src/components/layout/page-shell.tsx
dump client/src/components/layout/header.tsx
dump client/src/components/route-guards.tsx
dump client/src/components/legacy-redirect.tsx

echo "OK -> $OUT ($(wc -l < "$OUT") líneas)"
echo ""; echo "=== ARCHIVOS FALTANTES ==="
grep '^!!' "$OUT" || echo "(ninguno)"
