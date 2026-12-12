const fs = require('fs');
const path = require('path');
const os = require('os');

// ── 1. Localizar pdfmake y sus fuentes ──────────────────────────────
function findPdfmakeRoot() {
  const roots = [
    path.join(__dirname, 'node_modules', 'pdfmake'),
    path.join(__dirname, '..', 'client', 'node_modules', 'pdfmake'),
  ];
  for (const r of roots) if (fs.existsSync(r)) return r;
  return null;
}

function findFonts() {
  const root = findPdfmakeRoot();
  if (!root) throw new Error('pdfmake no encontrado en server/ o client/');

  // Caso A: TTFs en build/vfs_fonts/ (versiones 0.2.7+)
  const vfsDir = path.join(root, 'build', 'vfs_fonts');
  if (fs.existsSync(path.join(vfsDir, 'Roboto-Regular.ttf'))) {
    return {
      Roboto: {
        normal:       path.join(vfsDir, 'Roboto-Regular.ttf'),
        bold:         path.join(vfsDir, 'Roboto-Medium.ttf'),
        italics:      path.join(vfsDir, 'Roboto-Italic.ttf'),
        bolditalics:  path.join(vfsDir, 'Roboto-MediumItalic.ttf'),
      },
    };
  }

  // Caso B: extraer base64 de vfs_fonts.js (versiones anteriores)
  try {
    const vfsModule = require(path.join(root, 'build', 'vfs_fonts.js'));
    const vfs = (vfsModule.pdfMake && vfsModule.pdfMake.vfs) || vfsModule.vfs || vfsModule;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfmake-fonts-'));
    const out = {};
    for (const [name, b64] of Object.entries(vfs)) {
      if (typeof b64 === 'string' && name.endsWith('.ttf')) {
        const p = path.join(tmp, name);
        fs.writeFileSync(p, Buffer.from(b64, 'base64'));
        out[name] = p;
      }
    }
    if (out['Roboto-Regular.ttf']) {
      return {
        Roboto: {
          normal:       out['Roboto-Regular.ttf'],
          bold:         out['Roboto-Medium.ttf']          || out['Roboto-Regular.ttf'],
          italics:      out['Roboto-Italic.ttf']          || out['Roboto-Regular.ttf'],
          bolditalics:  out['Roboto-MediumItalic.ttf']    || out['Roboto-Regular.ttf'],
        },
      };
    }
  } catch (e) {
    console.error('vfs_fonts extraction failed:', e.message);
  }
  return null;
}

const fonts = findFonts();
if (!fonts) {
  console.error('ERROR: no se encontraron fuentes. Revisa:');
  console.error('  ls', path.join(findPdfmakeRoot() || '?', 'build'));
  process.exit(1);
}

const PdfPrinter = require(findPdfmakeRoot());
const printer = new PdfPrinter(fonts);

// ── 2. Estilos y helpers ────────────────────────────────────────────
const SEV_COLOR = {
  Crítica: '#dc2626',
  Alta:    '#ea580c',
  Media:   '#ca8a04',
  Baja:    '#0284c7',
  Info:    '#6b7280',
};

function sevBadge(sev) {
  return { text: sev, color: 'white', bold: true, fontSize: 8, fillColor: SEV_COLOR[sev] || '#666', alignment: 'center' };
}

const tableLayout = {
  fillColor: (rowIndex) => (rowIndex === 0 ? null : rowIndex % 2 === 0 ? '#f8fafc' : null),
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => '#cbd5e1',
  vLineColor: () => '#cbd5e1',
  paddingLeft: () => 6, paddingRight: () => 6,
  paddingTop: () => 4, paddingBottom: () => 4,
};

// ── 3. Documento ────────────────────────────────────────────────────
const docDefinition = {
  info: {
    title: 'Informe de Seguridad — TLcu',
    author: 'Auditoría de Seguridad',
    subject: 'Auditoría pre-producción',
  },
  pageSize: 'A4',
  pageMargins: [40, 60, 40, 60],
  defaultStyle: { font: 'Roboto', fontSize: 9.5, lineHeight: 1.35 },
  footer: (cur, total) => ({
    text: `TLcu — Informe de Seguridad · Página ${cur} de ${total}`,
    alignment: 'center', fontSize: 8, color: '#64748b', margin: [0, 10, 0, 0],
  }),
  styles: {
    h1:       { fontSize: 22, bold: true, color: '#0f172a', margin: [0, 0, 0, 4] },
    h2:       { fontSize: 14, bold: true, color: '#0f172a', margin: [0, 16, 0, 6] },
    h3:       { fontSize: 11, bold: true, color: '#0f172a', margin: [0, 10, 0, 3] },
    subtitle: { fontSize: 12, color: '#475569', margin: [0, 2, 0, 0] },
    small:    { fontSize: 8, color: '#64748b' },
    code:     { fontSize: 8, color: '#1e293b', fillColor: '#f1f5f9' },
    th:       { bold: true, color: 'white', fillColor: '#1f2937', fontSize: 9 },
    cell:     { fontSize: 9 },
    bullet:   { fontSize: 9.5, margin: [0, 1, 0, 1] },
  },
  content: [
    // Portada
    { text: 'Informe de Seguridad', style: 'h1' },
    { text: 'TLcu — Tesoro Lexicográfico de Cuba', style: 'subtitle' },
    { text: 'Auditoría pre-producción', style: 'subtitle', fontSize: 10 },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: '#cbd5e1' }], margin: [0, 10, 0, 10] },
    { text: 'Fecha: 12 de diciembre de 2026', style: 'small' },
    { text: 'Alcance: backend localhost:3001 · frontend localhost:5173', style: 'small' },
    { text: 'Herramientas: nmap 7.94 · Nikto 2.1.5 · ZAP 2.17 · sqlmap 1.8.4 · WhatWeb · curl · jq', style: 'small' },

    // Veredicto
    {
      margin: [0, 16, 0, 0],
      table: {
        widths: ['*'],
        body: [[{
          stack: [
            { text: 'VEREDICTO: GO PARA PRODUCCIÓN', bold: true, fontSize: 14, color: '#166534', alignment: 'center' },
            { text: 'La aplicación pasa la auditoría de seguridad de código.', fontSize: 10, color: '#166534', alignment: 'center', margin: [0, 3, 0, 0] },
          ],
          fillColor: '#dcfce7',
          borderColor: ['#16a34a', '#16a34a', '#16a34a', '#16a34a'],
          borderWidth: 1.5,
          margin: [10, 10, 10, 10],
        }]],
      },
    },

    // Resumen
    { text: '1. Resumen ejecutivo', style: 'h2' },
    { text: 'SQLi: PASS concluyente (4/4 endpoints, 0 interferencia del rate limiter). CORS: PASS. Rate limiting: PASS. Access control por roles (3.2–3.6): PASS. JWT Bearer sin cookies. Sin inyección, sin auth bypass, sin IDOR detectado.', margin: [0, 0, 0, 6] },
    { text: 'Quedan 3 deudas menores no bloqueantes (A2, A3, A4) y el checklist de despliegue (ops, no código). Cierra el checklist y expon.', margin: [0, 0, 0, 6] },

    // Hallazgos
    { text: '2. Hallazgos de código', style: 'h2' },
    {
      table: {
        headerRows: 1,
        widths: ['auto', '*', 'auto', 'auto'],
        body: [
          [{ text: '#', style: 'th' }, { text: 'Hallazgo', style: 'th' }, { text: 'Severidad', style: 'th' }, { text: 'Estado', style: 'th' }],
          ['A1', 'X-Powered-By: Express', sevBadge('Baja'),  'CERRADO'],
          ['A2', 'Helmet sin Content-Security-Policy', sevBadge('Media'), 'Deuda menor'],
          ['A3', 'Swagger /docs sin gate a NODE_ENV', sevBadge('Media'), 'Deuda menor'],
          ['A4', 'Login 400 en credenciales malas (debería 401)', sevBadge('Baja'), 'Deuda menor'],
          ['A5', 'Verificar JWT_SECRET fuerte (HS256)', sevBadge('Info'), 'Verificar antes de exponer'],
          ['A6', 'limit sin validar en /autocomplete → 500', sevBadge('Baja'), 'CERRADO'],
        ].map((row, i) => i === 0 ? row : [row[0], row[1], row[2], row[3]]),
      },
      layout: tableLayout,
    },

    // Controles PASS
    { text: '3. Controles que PASAN', style: 'h2' },
    {
      table: {
        headerRows: 1,
        widths: ['*', 'auto', '*'],
        body: [
          [{ text: 'Control', style: 'th' }, { text: 'Resultado', style: 'th' }, { text: 'Evidencia', style: 'th' }],
          ['SQLi /search',           'PASS (0×429)', 'sqlmap-search2.log'],
          ['SQLi /autocomplete',     'PASS (0×429)', 'sqlmap-autocomplete2.log'],
          ['SQLi /auth/login',       'PASS (1×429 residual)', 'sqlmap-login2.log'],
          ['SQLi /entries/:id',      'PASS (0×429)', 'sqlmap-entries2.log'],
          ['CORS',                   'PASS — origen evil.example.com rechazado', 'cors-evil.txt'],
          ['Rate limiting login',    'PASS — 429 desde intento 11', 'rate-limit-login.txt'],
          ['Access control 3.2 guest borra', 'PASS — 401', 'fase3-access-control.txt'],
          ['Access control 3.3 editor publica', 'PASS — 403', 'fase3-access-control.txt'],
          ['Access control 3.4 editor edita no asignado', 'PASS — 403', 're-ejecución limpia'],
          ['Access control 3.5 guest ve no publicado', 'PASS — 404', 'fase3-3.5.log'],
          ['Access control 3.5 admin ve no publicado', 'PASS — 200 (bug 400 resuelto)', 'fase3-3.5.log'],
          ['Access control 3.6 editor lista usuarios', 'PASS — 403', 'fase3-access-control.txt'],
          ['JWT Bearer (no cookies)', 'PASS — por diseño', 'endpoints.txt'],
        ],
      },
      layout: tableLayout,
    },

    // Detalle
    { text: '4. Detalle de hallazgos', style: 'h2' },

    { text: 'A1 — X-Powered-By (CERRADO)', style: 'h3' },
    { text: 'Helmet aplicado globalmente. La cabecera ya no aparece en las respuestas.' },

    { text: 'A2 — Falta Content-Security-Policy (Media, deuda menor)', style: 'h3' },
    { text: 'Helmet aplica todos los defaults (X-Frame-Options, Referrer-Policy, HSTS, etc.) excepto CSP. Añadir:', margin: [0, 0, 0, 4] },
    { text: "app.use(helmet({\n  contentSecurityPolicy: {\n    directives: {\n      defaultSrc: [\"'self'\"],\n      scriptSrc:  [\"'self'\"],\n      styleSrc:   [\"'self'\", \"'unsafe-inline'\"],\n      imgSrc:     [\"'self'\", \"data:\"],\n      connectSrc: [\"'self'\"],\n      frameAncestors: [\"'none'\"],\n    },\n  },\n}));", style: 'code' },

    { text: 'A3 — Swagger expuesto (Media, deuda menor)', style: 'h3' },
    { text: 'Condicionar a NODE_ENV en main.ts:', margin: [0, 0, 0, 4] },
    { text: "if (process.env.NODE_ENV !== 'production') {\n  const doc = SwaggerModule.createDocument(app, config);\n  SwaggerModule.setup('api/docs', app, doc);\n}", style: 'code' },

    { text: 'A4 — Login 400 vs 401 (Baja, deuda menor)', style: 'h3' },
    { text: 'Credenciales incorrectas devuelven 400 (Bad Request) en vez de 401 (Unauthorized).', margin: [0, 0, 0, 4] },
    { text: "throw new UnauthorizedException('Credenciales inválidas');", style: 'code' },

    { text: 'A5 — Verificar JWT_SECRET (verificar antes de exponer)', style: 'h3' },
    { text: 'El token es HS256. Si JWT_SECRET es un default de tutorial (secret, changeme, your-secret-key), cualquiera puede forjar tokens de admin. Verificar:', margin: [0, 0, 0, 4] },
    { text: "grep -iE \"jwt.?secret\" .env\n# Si es débil:\nopenssl rand -hex 32", style: 'code' },

    { text: 'A6 — limit sin validar (CERRADO)', style: 'h3' },
    { text: '/api/lexicon/autocomplete?limit=abc producía un 500 por NaN llegando a Postgres. Corregido: entrada no numérica cae al default 10. Verificado: limit=abc → 200, limit=10 → 200, limit=99999 → 200 (clamp 50), sin limit → 200 (10).' },

    // Checklist
    { text: '5. Checklist de despliegue (ops — bloquea el GO si no se ejecuta)', style: 'h2' },
    { ul: [
      'npm run build client → servir dist/ con nginx (no npm run dev)',
      'TLS Let\'s Encrypt + redirect 80→443 + HSTS',
      'ufw default deny incoming; solo 80/443 (+22 restringido)',
      'Postgres listen_addresses=localhost + ufw deny 5432',
      'systemctl disable --now cups',
      'Rotar password de admin/editor (no reutilizar credenciales de dev)',
      'Verificar JWT_SECRET = openssl rand -hex 32 (HS256)',
    ]},

    // Limitaciones
    { text: '6. Limitaciones del assessment', style: 'h2' },
    { ul: [
      'ZAP baseline devolvió 0 alertas pero con errores en el log → no concluyente; re-correr post-deploy contra HTTPS.',
      'Sin npm audit de dependencias (server/client) — correr antes de exponer.',
      'Sin pruebas TLS (solo HTTP en localhost) — testssl.sh post-deploy.',
      'Sin ffuf de descubrimiento de rutas/archivos — opcional.',
      'Broken Access Control evaluado y remediado por el equipo por separado (no re-auditado aquí).',
    ]},

    // Conclusión
    { text: '7. Conclusión', style: 'h2' },
    { text: 'La aplicación está apta para producción desde el punto de vista de código. Los bloqueantes que aparecían al principio (dev server expuesto, Postgres accesible, sin TLS) eran artefactos de escanear un dev-box — desaparecen al desplegar correctamente con nginx + TLS + firewall.', margin: [0, 0, 0, 6] },
    { text: 'El código en sí pasa: sin SQLi, sin CORS abierto, rate limiting operativo, access control correcto, JWT sin cookies, sin info disclosure en errores.', margin: [0, 0, 0, 6] },
    { text: 'Cierra el checklist de despliegue + rota la password de admin + verifica JWT_SECRET, y expon. Las 3 deudas menores (A2/A3/A4) se pueden cerrar en la primera semana sin prisa.', bold: true, margin: [0, 0, 0, 0] },
  ],
};

// ── 4. Generar PDF ──────────────────────────────────────────────────
const outDir = path.join(os.homedir(), 'recon', 'informe');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'TLcu-Informe-Seguridad.pdf');

const pdfDoc = printer.createPdfKitDocument(docDefinition);
const stream = fs.createWriteStream(outFile);
pdfDoc.pipe(stream);
pdfDoc.end();
stream.on('finish', () => {
  const size = (fs.statSync(outFile).size / 1024).toFixed(1);
  console.log(`\nPDF generado: ${outFile} (${size} KB)\n`);
});
stream.on('error', (e) => { console.error('Error escritura:', e); process.exit(1); });
