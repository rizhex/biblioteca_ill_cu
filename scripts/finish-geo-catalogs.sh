#!/usr/bin/env bash
set -euo pipefail

cd ~/Documentos/projects/biblioteca_ill_cu
[ -d server ] && [ -d client ] || { echo "✗ Ejecuta desde la raíz del repo"; exit 1; }

echo "================================================================"
echo "  Completar geo-catalogs: backend DTO+service+endpoint + frontend hook"
echo "================================================================"

BACKUP_DIR=".deploy-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp server/src/modules/lexicon/application/dto/catalog.dto.ts "$BACKUP_DIR/"
cp server/src/modules/lexicon/application/services/catalog.service.ts "$BACKUP_DIR/"
cp server/src/modules/lexicon/lexicon.controller.ts "$BACKUP_DIR/"
cp client/src/features/lexicon/api.ts "$BACKUP_DIR/"
cp client/src/features/lexicon/hooks.ts "$BACKUP_DIR/"
cp client/src/pages/entry-edit.tsx "$BACKUP_DIR/"
echo "[0/8] Backups en $BACKUP_DIR/"

# ================================================================
# 1) Backend: DTO
# ================================================================
echo "[1/8] Añadiendo CreateGeographicUsageDto al DTO"

if grep -q "CreateGeographicUsageDto" server/src/modules/lexicon/application/dto/catalog.dto.ts; then
  echo "  → ya existe"
else
  cat >> server/src/modules/lexicon/application/dto/catalog.dto.ts <<'EOF'

export class CreateGeographicUsageDto {
  @ApiProperty({ example: 'Chile' })
  @IsString()
  @MinLength(1)
  code!: string;
}
EOF
  echo "  ✓ añadido"
fi

# ================================================================
# 2) Backend: catalog.service.ts → createGeographicUsage
# ================================================================
echo "[2/8] Añadiendo createGeographicUsage al CatalogService"

if grep -q "createGeographicUsage" server/src/modules/lexicon/application/services/catalog.service.ts; then
  echo "  → ya existe"
else
  cat >> server/src/modules/lexicon/application/services/catalog.service.ts <<'EOF'

// ------------------------------------------------------------
// createGeographicUsage: igual patrón que createSemanticCategory
// ------------------------------------------------------------
Object.assign(CatalogService.prototype, {
  async createGeographicUsage(this: CatalogService, code: string): Promise<CatalogEntryDto> {
    const trimmed = code.trim();
    if (!trimmed) throw new Error('El código no puede estar vacío');
    const repo = (this as any).geoRepo;
    const existing = await repo.findOne({ where: { code: trimmed } });
    if (existing) return { id: existing.id, code: existing.code, label: existing.label };
    const saved = await repo.save(repo.create({ code: trimmed, label: trimmed }));
    return { id: saved.id, code: saved.code, label: saved.label };
  },
});
EOF
  echo "  ✓ añadido"
fi

# ================================================================
# 3) Backend: controller endpoint
# ================================================================
echo "[3/8] Añadiendo POST /catalogs/geographic al controller"

cat > /tmp/patch-geo-endpoint.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/lexicon.controller.ts";
let src = fs.readFileSync(path, "utf8");

if (src.includes("catalogs/geographic")) {
  console.log("  → endpoint ya existe");
  process.exit(0);
}

// 1) Import del DTO (extender el import existente)
if (!src.includes("CreateGeographicUsageDto")) {
  const oldImport = `import { CatalogsResponseDto, CreateSemanticCategoryDto } from './application/dto/catalog.dto';`;
  const newImport = `import {
  CatalogsResponseDto, CreateSemanticCategoryDto, CreateGeographicUsageDto,
} from './application/dto/catalog.dto';`;
  if (src.includes(oldImport)) {
    src = src.replace(oldImport, newImport);
  } else {
    console.error("  ✗ no encontré el import de CatalogDto");
    process.exit(1);
  }
}

// 2) Insertar endpoint después del POST /catalogs/semantic
const anchor = `  @Public() @Get('entries/:id')`;
if (!src.includes(anchor)) {
  console.error("  ✗ no encontré el anchor 'entries/:id'");
  process.exit(1);
}

const newEndpoint = `  @Roles(UserRole.Admin)
  @Post('catalogs/geographic')
  @ApiOperation({ summary: 'Crear nueva zona geográfica (admin)' })
  createGeographic(@Body() dto: CreateGeographicUsageDto) {
    return this.catalogs.createGeographicUsage(dto.code);
  }

${anchor}`;

src = src.replace(anchor, newEndpoint);
fs.writeFileSync(path, src);
console.log("  ✓ endpoint añadido");
EOF
node /tmp/patch-geo-endpoint.cjs && rm /tmp/patch-geo-endpoint.cjs

# ================================================================
# 4) Migración: merge cuba + Cubha → Cuba
# ================================================================
echo "[4/8] Creando migración MergeGeoDuplicates"

TS=$(node -e "console.log(Date.now())")
MIG="server/src/database/migrations/${TS}-MergeGeoDuplicates.ts"

cat > "$MIG" <<'MIGEOF'
import { MigrationInterface, QueryRunner } from 'typeorm';

export class MergeGeoDuplicates implements MigrationInterface {
  name = 'MergeGeoDuplicates';

  public async up(q: QueryRunner): Promise<void> {
    // Canónico "Cuba"
    const [cuba] = (await q.query(
      `SELECT id FROM geographic_usages WHERE code = 'Cuba' LIMIT 1`,
    )) as { id: string }[];
    if (!cuba) throw new Error('No existe el canónico "Cuba"');

    // Merge de duplicados/typos → Cuba
    // (Paraguay verificado: NO tiene duplicado, no se toca)
    for (const bad of ['cuba', 'Cubha']) {
      const rows: { id: string }[] = await q.query(
        `SELECT id FROM geographic_usages WHERE code = $1 AND id <> $2`,
        [bad, cuba.id],
      );
      for (const { id } of rows) {
        await q.query(
          `UPDATE senses SET geographic_usage_id = $1 WHERE geographic_usage_id = $2`,
          [cuba.id, id],
        );
        await q.query(`DELETE FROM geographic_usages WHERE id = $1`, [id]);
      }
    }
  }

  public async down(_q: QueryRunner): Promise<void> {
    // No-op: no se puede reconstruir la duplicación
  }
}
MIGEOF
echo "     → $MIG"

# ================================================================
# 5) Frontend: api.ts → createGeographic
# ================================================================
echo "[5/8] Añadiendo createGeographic a lexiconCatalogsApi"

if grep -q "createGeographic" client/src/features/lexicon/api.ts; then
  echo "  → ya existe"
else
  cat > /tmp/patch-api.cjs <<'EOF'
const fs = require("fs");
const path = "client/src/features/lexicon/api.ts";
let src = fs.readFileSync(path, "utf8");

const oldBlock = `  createSemantic: (code: string) =>
    api<CatalogEntry>('/lexicon/catalogs/semantic', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),`;

const newBlock = oldBlock + `

  createGeographic: (code: string) =>
    api<CatalogEntry>('/lexicon/catalogs/geographic', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),`;

if (!src.includes(oldBlock)) {
  console.error("  ✗ no encontré createSemantic en api.ts");
  process.exit(1);
}
src = src.replace(oldBlock, newBlock);
fs.writeFileSync(path, src);
console.log("  ✓ createGeographic añadido");
EOF
  node /tmp/patch-api.cjs && rm /tmp/patch-api.cjs
fi

# ================================================================
# 6) Frontend: hooks.ts → useCreateGeographicUsage
# ================================================================
echo "[6/8] Añadiendo useCreateGeographicUsage a hooks.ts"

if grep -q "useCreateGeographicUsage" client/src/features/lexicon/hooks.ts; then
  echo "  → ya existe"
else
  cat >> client/src/features/lexicon/hooks.ts <<'EOF'

export function useCreateGeographicUsage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => lexiconCatalogsApi.createGeographic(code),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'catalogs'] });
      toast.success(`Zona "${created.label}" añadida`);
    },
    onError: (e) =>
      toast.error((e as { message?: string }).message ?? 'Error al crear zona'),
  });
}
EOF
  echo "  ✓ añadido"
fi

# ================================================================
# 7) Frontend: entry-edit.tsx → importar useCreateGeographicUsage
# ================================================================
echo "[7/8] Asegurando import de useCreateGeographicUsage en entry-edit.tsx"

cat > /tmp/patch-import.cjs <<'EOF'
const fs = require("fs");
const path = "client/src/pages/entry-edit.tsx";
let src = fs.readFileSync(path, "utf8");

// ¿Ya está importado?
if (/useCreateGeographicUsage\s*,/.test(src) || /,\s*useCreateGeographicUsage/.test(src)) {
  console.log("  → ya está importado");
  process.exit(0);
}

// Buscar el bloque de import de features/lexicon/hooks
const importMatch = src.match(/import \{([\s\S]*?)\} from '@\/features\/lexicon\/hooks';/);
if (!importMatch) {
  console.error("  ✗ no encontré el import de hooks");
  process.exit(1);
}

const oldImport = importMatch[0];
const inner = importMatch[1];
// Insertar useCreateGeographicUsage después de useCatalogs (o al principio)
const newInner = inner.includes("useCatalogs,")
  ? inner.replace("useCatalogs,", "useCatalogs, useCreateGeographicUsage,")
  : "useCreateGeographicUsage, " + inner;

const newImport = `import {${newInner}} from '@/features/lexicon/hooks';`;
src = src.replace(oldImport, newImport);

fs.writeFileSync(path, src);
console.log("  ✓ import actualizado");
EOF
node /tmp/patch-import.cjs && rm /tmp/patch-import.cjs

# Verificar
grep -A1 "useCreateGeographicUsage" client/src/pages/entry-edit.tsx | head -3

# ================================================================
# 8) Builds
# ================================================================
echo "[8/8] Builds"

cd server
npm run build
cd ..

cd client
npm run build
cd ..

# ================================================================
# Commit + push
# ================================================================
echo
echo "================================================================"
echo "  Commit + push"
echo "================================================================"

git add \
  server/src/modules/lexicon/application/dto/catalog.dto.ts \
  server/src/modules/lexicon/application/services/catalog.service.ts \
  server/src/modules/lexicon/lexicon.controller.ts \
  server/src/database/migrations/*MergeGeoDuplicates.ts \
  client/src/features/lexicon/api.ts \
  client/src/features/lexicon/hooks.ts \
  client/src/pages/entry-edit.tsx

git diff --cached --name-only
echo

if git diff --cached --quiet; then
  echo "  → nada nuevo"
else
  git commit -m "feat(catalogs): endpoint POST /catalogs/geographic + hook + dedupe Cuba/Cubha"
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
  npm run build
  npm run migration:run     # aplica MergeGeoDuplicates
  sudo systemctl restart biblioteca
  sleep 3
  sudo systemctl status biblioteca --no-pager | head -6

  # Verificar merge: debe bajar de 40 a 38
  sudo -u postgres psql -d biblioteca_ill -c "SELECT COUNT(*) FROM geographic_usages;"

  # Cuba debe tener 4777 uses (4769 + 7 + 1)
  sudo -u postgres psql -d biblioteca_ill -c "
    SELECT code, (SELECT COUNT(*) FROM senses s WHERE s.geographic_usage_id = gu.id) AS uses
      FROM geographic_usages gu
     WHERE code = 'Cuba';"

  # Probar endpoint admin crear geográfica
  TOKEN=$(curl -s -X POST http://127.0.0.1:3001/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@ill.cu","password":"admin123"}' | jq -r .accessToken)
  curl -s -X POST http://127.0.0.1:3001/api/lexicon/catalogs/geographic \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"code":"Test Geográfico"}' | jq

  # Frontend
  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist

SERVER_CMDS