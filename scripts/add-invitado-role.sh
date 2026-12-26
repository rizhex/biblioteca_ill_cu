#!/usr/bin/env bash
set -euo pipefail

cd ~/Documentos/projects/biblioteca_ill_cu
[ -d server ] && [ -d client ] || { echo "✗ Ejecuta desde la raíz del repo"; exit 1; }

echo "================================================================"
echo "  Añadir rol 'invitado' (solo lectura, ve diccionarios en borrador)"
echo "================================================================"

# ================================================================
# 1) Backend: enum UserRole
# ================================================================
echo "[1/5] Actualizando UserRole enum (backend)"

node - <<'EOF'
const fs = require('fs');
const path = 'server/src/modules/auth/infrastructure/persistence/typeorm/entities/user.model.ts';
let src = fs.readFileSync(path, 'utf8');

if (src.includes("Invitado =")) {
  console.log('  → ya tiene Invitado');
  process.exit(0);
}

// Insertar Invitado justo antes del `}`
src = src.replace(
  /export enum UserRole \{([\s\S]*?)\n\}/,
  (match, inner) => `export enum UserRole {${inner}\n  Invitado = 'invitado',\n}`,
);

if (!src.includes("Invitado =")) {
  console.error('  ✗ no se aplicó el cambio en user.model.ts');
  process.exit(1);
}

fs.writeFileSync(path, src);
console.log('  ✓ user.model.ts actualizado');
EOF

# Verificar
grep -n "Invitado" server/src/modules/auth/infrastructure/persistence/typeorm/entities/user.model.ts

# ================================================================
# 2) Backend: migración
# ================================================================
echo "[2/5] Creando migración AddInvitadoRole"

TS=$(node -e "console.log(Date.now())")
MIG="server/src/database/migrations/${TS}-AddInvitadoRole.ts"

cat > "$MIG" <<EOF
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvitadoRole${TS} implements MigrationInterface {
  name = 'AddInvitadoRole${TS}';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Detectar el nombre real del enum type (TypeORM suele llamarlo users_role_enum)
    const cols: { udt_name: string }[] = await queryRunner.query(
      \`SELECT udt_name FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'role'\`,
    );
    if (!cols[0]?.udt_name) {
      throw new Error("No se encontró la columna 'users.role'");
    }
    await queryRunner.query(
      \`ALTER TYPE "\${cols[0].udt_name}" ADD VALUE IF NOT EXISTS 'invitado'\`,
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL no permite eliminar valores de un enum fácilmente. No-op.
  }
}
EOF

echo "  ✓ $MIG"

# ================================================================
# 3) Frontend: auth.store.ts
# ================================================================
echo "[3/5] Actualizando auth.store.ts"

node - <<'EOF'
const fs = require('fs');
const path = 'client/src/stores/auth.store.ts';
let src = fs.readFileSync(path, 'utf8');

if (src.includes("'invitado'")) {
  console.log('  → ya tiene invitado');
  process.exit(0);
}

src = src.replace(
  /export type UserRole = 'admin' \| 'editor';/,
  "export type UserRole = 'admin' | 'editor' | 'invitado';",
);

if (!src.includes("'invitado'")) {
  console.error('  ✗ no se aplicó el cambio en auth.store.ts');
  process.exit(1);
}

fs.writeFileSync(path, src);
console.log('  ✓ auth.store.ts actualizado');
EOF

# ================================================================
# 4) Frontend: features/auth/api.ts (role en UserListItem y create dto)
# ================================================================
echo "[4/5] Actualizando features/auth/api.ts"

node - <<'EOF'
const fs = require('fs');
const path = 'client/src/features/auth/api.ts';
let src = fs.readFileSync(path, 'utf8');

if (src.includes("'invitado'")) {
  console.log('  → ya tiene invitado');
  process.exit(0);
}

// UserListItem.role y create dto
src = src.replace(
  /(role:\s*)'admin'\s*\|\s*'editor';/g,
  "$1'admin' | 'editor' | 'invitado';",
);
src = src.replace(
  /(role:\s*)'admin'\s*\|\s*'editor'(\s*\}\s*\))/g,
  "$1'admin' | 'editor' | 'invitado'$2",
);

fs.writeFileSync(path, src);
console.log('  ✓ auth/api.ts actualizado');
EOF

# ================================================================
# 5) Frontend: users-tab.tsx (dropdown + tipo form)
# ================================================================
echo "[5/5] Actualizando users-tab.tsx"

node - <<'EOF'
const fs = require('fs');
const path = 'client/src/pages/admin/users-tab.tsx';
let src = fs.readFileSync(path, 'utf8');

if (src.includes("'invitado'")) {
  console.log('  → ya tiene invitado');
  process.exit(0);
}

// Tipo form.role
src = src.replace(
  /role:\s*'editor'\s*as\s*'admin'\s*\|\s*'editor'/,
  "role: 'editor' as 'admin' | 'editor' | 'invitado'",
);

// Añadir la opción en el Select tras admin
src = src.replace(
  /<option value="admin">Admin<\/option>/,
  '<option value="admin">Admin</option>\n              <option value="invitado">Invitado</option>',
);

// Forzar tipo en el onChange
src = src.replace(
  /e\.target\.value as 'admin' \| 'editor'/,
  "e.target.value as 'admin' | 'editor' | 'invitado'",
);

fs.writeFileSync(path, src);
console.log('  ✓ users-tab.tsx actualizado');
EOF

# Verificar
echo
echo "Verificación de cambios:"
grep -n "invitado" \
  server/src/modules/auth/infrastructure/persistence/typeorm/entities/user.model.ts \
  client/src/stores/auth.store.ts \
  client/src/features/auth/api.ts \
  client/src/pages/admin/users-tab.tsx

# ================================================================
# Build + commit + push
# ================================================================
echo
echo "Builds..."

cd server
npm run build
cd ..

cd client
npm run build
cd ..

echo
echo "Commit + push"

git add \
  server/src/modules/auth/infrastructure/persistence/typeorm/entities/user.model.ts \
  server/src/database/migrations/*AddInvitadoRole.ts \
  client/src/stores/auth.store.ts \
  client/src/features/auth/api.ts \
  client/src/pages/admin/users-tab.tsx

git commit -m "feat(auth): añadir rol 'invitado' (solo lectura, ve diccionarios en borrador)"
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
  npm run migration:run
  sudo systemctl restart biblioteca
  sleep 3
  sudo systemctl status biblioteca --no-pager | head -6

  cd ../client
  npm run build
  chmod o+x /home/tadmin
  chmod -R o+rX /home/tadmin/biblioteca_ill_cu/client/dist

SERVER_CMDS