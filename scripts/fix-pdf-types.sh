#!/usr/bin/env bash
set -euo pipefail

cd ~/Documentos/projects/biblioteca_ill_cu
[ -d server ] && [ -d client ] || { echo "✗ Ejecuta desde la raíz del repo"; exit 1; }

echo "================================================================"
echo "  Fix tipos pdfmake + rebuild"
echo "================================================================"

# ------------------------------------------------------------------
# 1) Reemplazar .d.ts: tipos inline, sin importar pdfmake/interfaces
# ------------------------------------------------------------------
echo "[1/4] Reescribiendo pdfmake-printer.d.ts"

cat > server/src/types/pdfmake-printer.d.ts <<'EOF'
declare module 'pdfmake/src/printer' {
  interface TFontFamilyTypes {
    normal?: string;
    bold?: string;
    italics?: string;
    bolditalics?: string;
  }

  interface PdfKitDocument extends NodeJS.ReadableStream {
    on(event: 'data', listener: (chunk: Buffer) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    end(): void;
  }

  class PdfPrinter {
    constructor(fonts: Record<string, TFontFamilyTypes>);
    createPdfKitDocument(docDefinition: any): PdfKitDocument;
  }

  export = PdfPrinter;
}
EOF

# ------------------------------------------------------------------
# 2) Reemplazar import roto en el service por tipos locales
# ------------------------------------------------------------------
echo "[2/4] Sustituyendo import de pdfmake/interfaces por tipos locales"

cat > /tmp/fix-types.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/application/services/lexicon-pdf.service.ts";
let src = fs.readFileSync(path, "utf8");

const before = `import type { Content, StyleDictionary, TDocumentDefinitions } from 'pdfmake/interfaces';`;
const after = `// Tipos locales (pdfmake 0.3.x ya no exporta 'pdfmake/interfaces')
type Content = any;
type StyleDictionary = Record<string, any>;
type TDocumentDefinitions = any;`;

if (src.includes(after)) {
  console.log("  → ya aplicado");
  process.exit(0);
}

if (!src.includes(before)) {
  console.error("  ✗ no encontré el import roto en el service");
  console.error("  Busca: " + before);
  process.exit(1);
}

src = src.replace(before, after);

// Verificación post-replace
if (src.includes("from 'pdfmake/interfaces'")) {
  console.error("  ✗ aún queda una referencia a pdfmake/interfaces");
  process.exit(1);
}

fs.writeFileSync(path, src);
console.log("  ✓ tipos locales aplicados");
EOF
node /tmp/fix-types.cjs && rm /tmp/fix-types.cjs

# ------------------------------------------------------------------
# 3) Rebuild (comandos separados, sin &&, para que set -e atrape errores)
# ------------------------------------------------------------------
echo "[3/4] Build server..."
cd server
npm run build
cd ..

echo "     Build client..."
cd client
npm run build
cd ..

# ------------------------------------------------------------------
# 4) Commit + push
# ------------------------------------------------------------------
echo "[4/4] Commit + push"

git add \
  server/package.json \
  server/package-lock.json \
  server/src/types/pdfmake-printer.d.ts \
  server/src/modules/lexicon/application/services/lexicon-pdf.service.ts \
  server/src/modules/lexicon/lexicon.controller.ts \
  server/src/modules/lexicon/lexicon.module.ts \
  client/src/pages/source-detail.tsx

echo "Archivos staged:"
git diff --cached --name-only
echo

if git diff --cached --quiet; then
  echo "  → nada nuevo que commitear"
else
  git commit -m "feat(pdf): exportar diccionarios a PDF (público, portada + jerarquía + refs)"
fi

git push origin main

echo
echo "================================================================"
echo "  ✓ Push completado"
echo "================================================================"
echo
cat <<'SERVER_CMDS'
En el servidor (SSH como tadmin):

  cd /home/tadmin/biblioteca_ill_cu
  git pull

  cd server
  npm ci
  npm run build
  sudo systemctl restart biblioteca
  sleep 2
  sudo systemctl status biblioteca --no-pager | head -6

  # Verificar PDF:
  SOURCE=$(curl -s http://127.0.0.1:3001/api/lexicon/sources | jq -r '.[0].id')
  curl -s -o /tmp/test.pdf -w "HTTP %{http_code} · %{size_download} bytes\n" \
    "http://127.0.0.1:3001/api/lexicon/sources/$SOURCE/export.pdf"
  file /tmp/test.pdf
  # → debe decir: /tmp/test.pdf: PDF document, version 1.3 ...

  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist
SERVER_CMDS