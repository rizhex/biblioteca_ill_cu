#!/usr/bin/env bash
set -euo pipefail

cd ~/Documentos/projects/biblioteca_ill_cu
[ -d server ] && [ -d client ] || { echo "✗ Ejecuta desde la raíz del repo"; exit 1; }

echo "================================================================"
echo "  Catalogs: dropdowns para categorías (gram/sem/geo)"
echo "================================================================"

BACKUP_DIR=".deploy-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp server/src/modules/lexicon/application/services/catalog.service.ts "$BACKUP_DIR/" 2>/dev/null || true
cp server/src/modules/lexicon/lexicon.controller.ts "$BACKUP_DIR/"
cp client/src/features/lexicon/api.ts "$BACKUP_DIR/" 2>/dev/null || true
cp client/src/features/lexicon/hooks.ts "$BACKUP_DIR/"
cp client/src/pages/entry-edit.tsx "$BACKUP_DIR/"
echo "[0/6] Backups en $BACKUP_DIR/"

# ================================================================
# 1) Migración seed de las 3 listas
# ================================================================
echo "[1/6] Creando migración SeedLexiconCatalogs"

TS=$(node -e "console.log(Date.now())")
MIG="server/src/database/migrations/${TS}-SeedLexiconCatalogs.ts"

cat > "$MIG" <<'MIGEOF'
import { MigrationInterface, QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';

const CLASES_PALABRA = [
  'sustantivo', 'adjetivo', 'verbo', 'adverbio', 'interjección',
  'preposición', 'conjunción', 'artículo', 'pronombre',
  'locución sustantiva', 'locución adjetiva', 'locución verbal',
  'locución adverbial', 'prefijo', 'sufijo',
];

const CLASIFICACIONES_ONTOLOGICAS = [
  'Agrado, placer y alegría', 'Agricultura', 'Agua dulce',
  'Agujeros, huecos y aberturas', 'Alcoholismo', 'Alfarería',
  'Algas, hongos y vegetales inferiores', 'Algebra', 'Alimentación',
  'Alimentos elaborados o cocinados',
  'Amable, educado y simpático / descortesía, rudeza y antipático',
  'Análisis', 'Anatomía', 'Anatomía animal comparada con la humana',
  'Anatomía exclusivamente animal', 'Anatomía vegetal', 'Animales',
  'Antropología', 'Matemáticas', 'Mantenerse y durar / consumir y extinguir',
  'Mares y océanos', 'Materia', 'Material de escritura y papelería',
  'Materiales de construcción', 'Materiales y productos de origen animal',
  'Materiales y productos de origen mineral',
  'Materiales y productos de origen vegetal', 'Mecánica', 'Medicina',
  'Medios de comunicación', 'Medios de comunicación de masas',
  'Mejorar y perfeccionar / empeorar y deteriorar', 'Mestizaje étnico',
  'Metodología científica', 'Métrica', 'Metrología', 'Microbiología',
  'Miedo y peligro', 'Minerales', 'Minería', 'Misterios y secretos',
  'Mitos y fábulas', 'Mobiliario, menaje y decoración',
  'Modos de pronunciar', 'Molinero', 'Molinos de viento',
  'Moralidad, justicia y equidad / inmoralidad e injusticia',
  'Mostrar, manifestar y difundir', 'Moverse a pie', 'Movimiento',
  'Movimiento de fluidos', 'Música', 'Navegación', 'Negocios y empresas',
  'No acción', 'Nombres propios',
  'Normal, común y frecuente / extraordinario e infrecuente', 'Números',
  'Objetos metálicos', 'Obligaciones, contratos y acuerdos',
  'Ocio y diversión', 'Ociosidad y negligencia', 'Oponer o estar en contra',
  'Óptica', 'Organización social', 'Organización territorial',
  'Organizaciones e instituciones', 'Orgullo / modestia',
  'Ortografía, letras y alfabetos', 'Otras adicciones', 'Otras profesiones',
  'Otros productos vegetales', 'Paleontología', 'Peces',
  'Pedagogía y enseñanza', 'Pedir, conceder y denegar',
  'Peleas de gallos', 'Peletería',
  'Pensamiento, entendimiento y voluntad',
  'Pensamiento, juicio y opinión', 'Perjuicio, daño y desamparo',
  'Pesca', 'Peso', 'Piezas y partes de cosas', 'Plantas',
  'Poder legislativo', 'Política', 'Poner, colgar y apoyar / quitar',
  'Posesión / carencia', 'Posibilidad / imposibilidad',
  'Posturas y movimientos corporales', 'Potencia y eficacia',
  'Precisión y exactitud / vaguedad', 'Prensa',
  'Preparación y características de los alimentos',
  'Preparación y planificación', 'Presencia y manifestación',
  'Presencia, reunión y compañía / ausencia y soledad',
  'Probabilidad y estadísticas', 'Problemas y dificultades',
  'Procedimientos, actuaciones y resoluciones judiciales',
  'Procesos y reacciones', 'Producir y elaborar', 'Productos metálicos',
  'Productos químicos', 'Profesiones', 'Profesores y alumnos',
  'Protección civil y otros cuerpos de seguridad',
  'Protección, favor, seguridad y cuidado', 'Psicología', 'Publicidades',
  'Querer y desear', 'Radio, televisión y cine',
  'Realidad y existencia', 'Recuerdo y memoria / olvido', 'Relación',
  'Relación del hombre con los animales',
  'Relacionar, corresponder y comparar', 'Relaciones amorosas',
  'Relaciones familiares', 'Relaciones sociales', 'Religión',
  'Reptiles', 'Restauración', 'Ropa',
];

const GEO_USAGES = ['Cuba'];

export class SeedLexiconCatalogs implements MigrationInterface {
  name = 'SeedLexiconCatalogs';

  public async up(q: QueryRunner): Promise<void> {
    for (const code of CLASES_PALABRA) {
      await q.query(
        `INSERT INTO grammatical_categories (id, code, label) VALUES ($1, $2, $2) ON CONFLICT (code) DO NOTHING`,
        [randomUUID(), code],
      );
    }
    for (const code of CLASIFICACIONES_ONTOLOGICAS) {
      await q.query(
        `INSERT INTO semantic_categories (id, code, label) VALUES ($1, $2, $2) ON CONFLICT (code) DO NOTHING`,
        [randomUUID(), code],
      );
    }
    for (const code of GEO_USAGES) {
      await q.query(
        `INSERT INTO geographic_usages (id, code, label) VALUES ($1, $2, $2) ON CONFLICT (code) DO NOTHING`,
        [randomUUID(), code],
      );
    }
  }

  public async down(_q: QueryRunner): Promise<void> {
    // No-op: eliminar seeds rompería entries que referencian estos ids.
  }
}
MIGEOF

echo "     → $MIG"

# ================================================================
# 2) Extender CatalogService con list() y createSemantic()
# ================================================================
echo "[2/6] Extendiendo CatalogService"

cat >> server/src/modules/lexicon/application/services/catalog.service.ts <<'EOF'

// ------------------------------------------------------------
// Métodos de listado y creación admin (catalogs endpoints)
// ------------------------------------------------------------
import { CatalogEntryDto, CatalogsResponseDto } from '../dto/catalog.dto';

declare module './catalog.service' {
  interface CatalogService {
    listAll(): Promise<CatalogsResponseDto>;
    createSemanticCategory(code: string): Promise<CatalogEntryDto>;
  }
}

Object.assign(CatalogService.prototype, {
  async listAll(this: CatalogService): Promise<CatalogsResponseDto> {
    const [g, s, geo] = await Promise.all([
      (this as any).gramRepo.find({ order: { code: 'ASC' } }),
      (this as any).semRepo.find({ order: { code: 'ASC' } }),
      (this as any).geoRepo.find({ order: { code: 'ASC' } }),
    ]);
    const map = (r: any) => ({ id: r.id, code: r.code, label: r.label });
    return {
      grammatical: g.map(map),
      semantic: s.map(map),
      geographic: geo.map(map),
    };
  },

  async createSemanticCategory(this: CatalogService, code: string): Promise<CatalogEntryDto> {
    const trimmed = code.trim();
    if (!trimmed) throw new Error('El código no puede estar vacío');
    const repo = (this as any).semRepo;
    const existing = await repo.findOne({ where: { code: trimmed } });
    if (existing) return { id: existing.id, code: existing.code, label: existing.label };
    const saved = await repo.save(repo.create({ code: trimmed, label: trimmed }));
    return { id: saved.id, code: saved.code, label: saved.label };
  },
});
EOF

# ================================================================
# 3) DTO de catálogos
# ================================================================
mkdir -p server/src/modules/lexicon/application/dto

cat > server/src/modules/lexicon/application/dto/catalog.dto.ts <<'EOF'
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export interface CatalogEntryDto {
  id: string;
  code: string;
  label: string;
}

export interface CatalogsResponseDto {
  grammatical: CatalogEntryDto[];
  semantic: CatalogEntryDto[];
  geographic: CatalogEntryDto[];
}

export class CreateSemanticCategoryDto {
  @ApiProperty({ example: 'Temperatura' })
  @IsString()
  @MinLength(1)
  code!: string;
}
EOF

# ================================================================
# 4) Endpoints en lexicon.controller.ts
# ================================================================
echo "[3/6] Añadiendo endpoints /lexicon/catalogs"

cat > /tmp/patch-catalogs-ctrl.cjs <<'EOF'
const fs = require("fs");
const path = "server/src/modules/lexicon/lexicon.controller.ts";
let src = fs.readFileSync(path, "utf8");

if (src.includes("/lexicon/catalogs") || src.includes("getCatalogs")) {
  console.log("  → ya existe");
  process.exit(0);
}

// Imports
if (!src.includes("CatalogService")) {
  src = src.replace(
    /import \{ LexiconPdfService \} from '\.\/application\/services\/lexicon-pdf\.service';/,
    `import { LexiconPdfService } from './application/services/lexicon-pdf.service';
import { CatalogService } from './application/services/catalog.service';
import { CatalogsResponseDto, CreateSemanticCategoryDto } from './application/dto/catalog.dto';
import { Roles } from '../auth/infrastructure/decorators/roles.decorator';
import { UserRole } from '../auth/infrastructure/persistence/typeorm/entities/user.model';`,
  );
}
if (!src.includes("Post,")) {
  src = src.replace(
    /import \{ Controller, Get, Param, ParseUUIDPipe, Query, Res \} from '@nestjs\/common';/,
    `import { Controller, Get, Param, ParseUUIDPipe, Post, Query, Res, Body } from '@nestjs/common';`,
  );
}

// Constructor
src = src.replace(
  /private readonly pdfService: LexiconPdfService,\s*\) \{\}/,
  `private readonly pdfService: LexiconPdfService,
    private readonly catalogs: CatalogService,
  ) {}`,
);

// Endpoints (insertar antes del cierre de la clase)
const marker = `  @Public() @Get('entries/:id')`;
const endpoints = `  @Public() @Get('catalogs')
  @ApiOperation({ summary: 'Listado de catálogos (gramatical, semántica, geográfica)' })
  getCatalogs(): Promise<CatalogsResponseDto> {
    return this.catalogs.listAll();
  }

  @Roles(UserRole.Admin)
  @Post('catalogs/semantic')
  @ApiOperation({ summary: 'Crear nueva categoría semántica (admin)' })
  createSemantic(@Body() dto: CreateSemanticCategoryDto) {
    return this.catalogs.createSemanticCategory(dto.code);
  }

${marker}`;

if (!src.includes(marker)) {
  console.error("  ✗ no encontré el marker '@Public() @Get(\\'entries/:id\\')'");
  process.exit(1);
}
src = src.replace(marker, endpoints);

fs.writeFileSync(path, src);
console.log("  ✓ lexicon.controller.ts actualizado");
EOF
node /tmp/patch-catalogs-ctrl.cjs && rm /tmp/patch-catalogs-ctrl.cjs

# Asegurar que CatalogService está registrado como provider (ya debería estar de antes)
if ! grep -q "CatalogService," server/src/modules/lexicon/lexicon.module.ts; then
  echo "  ⚠️  CatalogService no aparece en lexicon.module.ts. Revisa a mano."
fi

# ================================================================
# 5) Frontend: api.ts + hooks.ts
# ================================================================
echo "[4/6] Añadiendo catalogs a api.ts + hooks.ts"

cat >> client/src/features/lexicon/api.ts <<'EOF'

// ---- catálogos ----
export interface CatalogEntry {
  id: string;
  code: string;
  label: string;
}

export interface CatalogsResponse {
  grammatical: CatalogEntry[];
  semantic: CatalogEntry[];
  geographic: CatalogEntry[];
}

export const lexiconCatalogsApi = {
  list: () => api<CatalogsResponse>('/lexicon/catalogs'),
  createSemantic: (code: string) =>
    api<CatalogEntry>('/lexicon/catalogs/semantic', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
};
EOF

cat >> client/src/features/lexicon/hooks.ts <<'EOF'

// ---- catálogos ----
import { lexiconCatalogsApi, type CatalogsResponse } from './api';

export function useCatalogs() {
  return useQuery<CatalogsResponse>({
    queryKey: ['lexicon', 'catalogs'],
    queryFn: lexiconCatalogsApi.list,
    staleTime: 5 * 60_000,
  });
}

export function useCreateSemanticCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => lexiconCatalogsApi.createSemantic(code),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'catalogs'] });
      toast.success(`Categoría "${created.label}" añadida`);
    },
    onError: (e) =>
      toast.error((e as { message?: string }).message ?? 'Error al crear categoría'),
  });
}
EOF

# ================================================================
# 6) Frontend: entry-edit.tsx (dropdowns)
# ================================================================
echo "[5/6] Reescribiendo SenseRow + NewSenseRow con dropdowns"

cat > /tmp/patch-entry-edit.cjs <<'EOF'
const fs = require("fs");
const path = "client/src/pages/entry-edit.tsx";
let src = fs.readFileSync(path, "utf8");

// 1) Añadir imports que falten
if (!src.includes("Select,")) {
  src = src.replace(
    /import \{ Button, Card, Field, Input, Textarea \} from '@\/components\/ui\/primitives';/,
    `import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';`,
  );
}
if (!src.includes("useCatalogs")) {
  src = src.replace(
    /import \{\s*useCreateCrossReference,/,
    `import {
  useCatalogs, useCreateSemanticCategory,
  useCreateCrossReference,`,
  );
}
if (!src.includes("Check,")) {
  src = src.replace(
    /import \{\s*AlertTriangle, CornerDownRight, Loader2, Plus, Save, Trash2, X,?\s*\} from 'lucide-react';/,
    `import {
  AlertTriangle, Check, CornerDownRight, Loader2, Plus, Save, Trash2, X,
} from 'lucide-react';`,
  );
}
if (!src.includes("useMemo")) {
  src = src.replace(
    /^import \{ useState \} from 'react';$/m,
    `import { useMemo, useState } from 'react';`,
  );
}
if (!src.includes("useAuthStore")) {
  src = src.replace(
    /^import type \{ HeadwordDto, SenseDto \} from '@\/features\/lexicon\/types';$/m,
    `$&\nimport { useAuthStore } from '@/stores/auth.store';`,
  );
}

// 2) Constante GEO hardcode (solo Cuba)
if (!src.includes("GEO_OPTIONS")) {
  src = src.replace(
    /^const schema = /m,
    `const GEO_OPTIONS = ['Cuba'];\n\nconst schema = `,
  );
}

// 3) Reemplazar las 3 <Input> por <Select> en SenseRow
// Buscamos el bloque de los 4 campos en SenseRow (que tiene label="Nº", "Categoría gramatical", etc.)
const senseRowOld = `          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Nº">
              <Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Categoría gramatical">
              <Input value={form.grammaticalCategory} onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })} />
            </Field>
            <Field label="Categoría semántica">
              <Input value={form.semanticCategory} onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })} />
            </Field>
            <Field label="Geográfico">
              <Input value={form.geographicUsage} onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })} />
            </Field>
          </div>`;

const senseRowNew = `          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Nº">
              <Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Categoría gramatical">
              <CategorySelect
                value={form.grammaticalCategory}
                onChange={(v) => setForm({ ...form, grammaticalCategory: v })}
              />
            </Field>
            <Field label="Categoría semántica">
              <SemanticCategorySelect
                value={form.semanticCategory}
                onChange={(v) => setForm({ ...form, semanticCategory: v })}
              />
            </Field>
            <Field label="Geográfico">
              <Select
                value={form.geographicUsage}
                onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })}
              >
                {GEO_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </Select>
            </Field>
          </div>`;

if (!src.includes(senseRowOld)) {
  console.error("  ⚠️  no encontré el bloque de campos de SenseRow. Revisa a mano.");
  process.exit(1);
}
src = src.replace(senseRowOld, senseRowNew);

// 4) Reemplazar las 4 <Input> (con Field) en NewSenseRow
const newSenseOld = `      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Nº"><Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} /></Field>
        <Field label="Gramatical"><Input value={form.grammaticalCategory ?? ''} onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })} /></Field>
        <Field label="Semántica"><Input value={form.semanticCategory ?? ''} onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })} /></Field>
        <Field label="Geográfico"><Input value={form.geographicUsage ?? ''} onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })} /></Field>
      </div>`;

const newSenseNew = `      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Nº"><Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} /></Field>
        <Field label="Gramatical">
          <CategorySelect
            value={form.grammaticalCategory ?? ''}
            onChange={(v) => setForm({ ...form, grammaticalCategory: v })}
          />
        </Field>
        <Field label="Semántica">
          <SemanticCategorySelect
            value={form.semanticCategory ?? ''}
            onChange={(v) => setForm({ ...form, semanticCategory: v })}
          />
        </Field>
        <Field label="Geográfico">
          <Select
            value={form.geographicUsage ?? 'Cuba'}
            onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })}
          >
            {GEO_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </Select>
        </Field>
      </div>`;

if (!src.includes(newSenseOld)) {
  console.error("  ⚠️  no encontré el bloque de campos de NewSenseRow. Revisa a mano.");
  process.exit(1);
}
src = src.replace(newSenseOld, newSenseNew);

// 5) Default 'Cuba' en NewSenseRow
if (!src.includes("geographicUsage: 'Cuba'")) {
  src = src.replace(
    /geographicUsage: '',/,
    "geographicUsage: 'Cuba',",
  );
}

// 6) Añadir los dos componentes Select justo antes de "function DangerZone"
const dangerZoneAnchor = `function DangerZone({`;
if (!src.includes("function CategorySelect")) {
  const components = `// ------------------------------------------------------------
// Selects para categorías (dropdowns controlados)
// ------------------------------------------------------------
function CategorySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data: catalogs } = useCatalogs();
  const options = useMemo(() => {
    const base = (catalogs?.grammatical ?? []).map((c) => c.code);
    if (value && !base.includes(value)) base.unshift(value);
    return base.sort((a, b) => a.localeCompare(b, 'es'));
  }, [catalogs, value]);

  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Sin categoría —</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </Select>
  );
}

function SemanticCategorySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data: catalogs } = useCatalogs();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const create = useCreateSemanticCategory();

  const options = useMemo(() => {
    const base = (catalogs?.semantic ?? []).map((c) => c.code);
    if (value && !base.includes(value)) base.unshift(value);
    return base.sort((a, b) => a.localeCompare(b, 'es'));
  }, [catalogs, value]);

  async function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    try {
      await create.mutateAsync(trimmed);
      onChange(trimmed);
      setAdding(false);
      setDraft('');
    } catch { /* toast ya gestionado */ }
  }

  if (adding) {
    return (
      <div className="flex gap-1">
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="nueva categoría"
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); void handleAdd(); }
            if (e.key === 'Escape') { setAdding(false); setDraft(''); }
          }}
        />
        <Button type="button" size="sm" onClick={handleAdd} disabled={create.isPending || !draft.trim()}>
          {create.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => { setAdding(false); setDraft(''); }}>
          <X size={12} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Sin categoría —</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </Select>
      {isAdmin && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setAdding(true)}
          title="Añadir nueva categoría semántica"
        >
          <Plus size={14} />
        </Button>
      )}
    </div>
  );
}

${dangerZoneAnchor}`;

  src = src.replace(dangerZoneAnchor, components);
}

fs.writeFileSync(path, src);
console.log("  ✓ entry-edit.tsx actualizado");
EOF
node /tmp/patch-entry-edit.cjs && rm /tmp/patch-entry-edit.cjs

# ================================================================
# 7) Builds
# ================================================================
echo "[6/6] Builds"

cd server
npm run build
cd ..

cd client
npm run build
cd ..

# ================================================================
# 8) Commit + push
# ================================================================
echo
echo "Commit + push"

git add \
  server/src/database/migrations/*SeedLexiconCatalogs.ts \
  server/src/modules/lexicon/application/dto/catalog.dto.ts \
  server/src/modules/lexicon/application/services/catalog.service.ts \
  server/src/modules/lexicon/lexicon.controller.ts \
  server/src/modules/lexicon/lexicon.module.ts \
  client/src/features/lexicon/api.ts \
  client/src/features/lexicon/hooks.ts \
  client/src/pages/entry-edit.tsx

git diff --cached --name-only
echo

if git diff --cached --quiet; then
  echo "  → nada nuevo"
else
  git commit -m "feat(catalogs): dropdowns para gram/sem/geo + admin crea semántica + seed de listas canónicas"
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
  npm run migration:run     # aplica SeedLexiconCatalogs
  sudo systemctl restart biblioteca
  sleep 3
  sudo systemctl status biblioteca --no-pager | head -6

  # Verificar catálogos
  curl -s http://127.0.0.1:3001/api/lexicon/catalogs | jq '{
    gramatical: (.grammatical | length),
    semantica: (.semantic | length),
    geografica: (.geographic | length)
  }'
  # → gramatical: ~15+, semantica: ~150+, geografica: 1

  # Probar crear semántica (necesitas admin token)
  TOKEN=$(curl -s -X POST http://127.0.0.1:3001/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@ill.cu","password":"admin123"}' | jq -r .accessToken)
  curl -s -X POST http://127.0.0.1:3001/api/lexicon/catalogs/semantic \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"code":"Nueva categoria de prueba"}' | jq

  # Frontend
  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist

SERVER_CMDS