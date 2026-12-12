#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const PdfPrinter = require(path.join(__dirname, '..', 'node_modules', 'pdfmake', 'src', 'printer'));

const CFG = {
  appName: 'Biblioteca ILL(Tesoro Lexicografico)',
  appFullName: 'Instituto de Lengua y Lingüística',
  url: 'https://tesoro-lexicografico.ill.cu / https://biblioteca.ill.cu',
  version: '1.0',
  date: new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' }),
  adminEmail: 'admin@ill.cu',
  primaryColor: '#6b5bd9',
  secondaryColor: '#4a3880',
  mutedColor: '#6b6480',
  cover: '#3b2f63',
};

const styles = {
  coverTitle: { fontSize: 32, bold: true, alignment: 'center', color: CFG.cover, font: 'Times', margin: [0, 180, 0, 10] },
  coverSubtitle: { fontSize: 16, alignment: 'center', color: CFG.mutedColor, font: 'Times', italics: true, margin: [0, 0, 0, 40] },
  coverInfo: { fontSize: 11, alignment: 'center', color: CFG.mutedColor, font: 'Helvetica', margin: [0, 8, 0, 0] },
  coverRule: { canvas: [{ type: 'line', x1: 150, y1: 0, x2: 445, y2: 0, lineWidth: 2, lineColor: CFG.primaryColor }], margin: [0, 20, 0, 20] },
  h1: { fontSize: 20, bold: true, color: CFG.primaryColor, font: 'Helvetica', margin: [0, 24, 0, 12] },
  h2: { fontSize: 14, bold: true, color: CFG.secondaryColor, font: 'Helvetica', margin: [0, 16, 0, 8] },
  h3: { fontSize: 11.5, bold: true, color: CFG.cover, font: 'Helvetica', margin: [0, 10, 0, 4] },
  body: { fontSize: 10.5, font: 'Times', alignment: 'justify', lineHeight: 1.35, margin: [0, 0, 0, 6] },
  bullet: { fontSize: 10.5, font: 'Times', lineHeight: 1.3 },
  inlineCode: { fontSize: 9.5, font: 'Courier', color: '#2d3a52', background: '#f3f0fa' },
  tipTitle: { fontSize: 10.5, bold: true, color: '#2d6b4a', font: 'Helvetica', margin: [0, 0, 0, 2] },
  tipBody: { fontSize: 10, font: 'Times', color: '#2d6b4a' },
  warnTitle: { fontSize: 10.5, bold: true, color: '#7a3752', font: 'Helvetica', margin: [0, 0, 0, 2] },
  warnBody: { fontSize: 10, font: 'Times', color: '#7a3752' },
  infoTitle: { fontSize: 10.5, bold: true, color: '#2d4a7a', font: 'Helvetica', margin: [0, 0, 0, 2] },
  infoBody: { fontSize: 10, font: 'Times', color: '#2d4a7a' },
  tableHeader: { fontSize: 10, bold: true, color: '#ffffff', font: 'Helvetica', fillColor: CFG.primaryColor },
  tableCell: { fontSize: 9.5, font: 'Helvetica' },
  tocTitle: { fontSize: 20, bold: true, color: CFG.primaryColor, font: 'Helvetica', margin: [0, 0, 0, 20] },
  footer: { fontSize: 8.5, font: 'Helvetica', color: '#aaa', alignment: 'center' },
  headerRight: { fontSize: 8.5, italics: true, font: 'Helvetica', color: '#aaa', alignment: 'right' },
};

const sp = (n = 1) => ({ text: '', margin: [0, 0, 0, n * 6] });
const p = (text) => ({ text, style: 'body' });
const tip = (text) => ({ table: { widths: ['*'], body: [[{ stack: [{ text: 'Consejo', style: 'tipTitle' }, { text, style: 'tipBody' }], fillColor: '#e8f5ed', margin: [10, 8, 10, 8] }]] }, layout: 'noBorders', margin: [0, 8, 0, 8] });
const warn = (text) => ({ table: { widths: ['*'], body: [[{ stack: [{ text: 'Atención', style: 'warnTitle' }, { text, style: 'warnBody' }], fillColor: '#fceef3', margin: [10, 8, 10, 8] }]] }, layout: 'noBorders', margin: [0, 8, 0, 8] });
const info = (text) => ({ table: { widths: ['*'], body: [[{ stack: [{ text: 'Nota', style: 'infoTitle' }, { text, style: 'infoBody' }], fillColor: '#e6eef8', margin: [10, 8, 10, 8] }]] }, layout: 'noBorders', margin: [0, 8, 0, 8] });
const bullets = (items) => ({ ul: items.map((t) => ({ text: t, style: 'bullet' })), margin: [0, 2, 0, 6] });
const numbered = (items) => ({ ol: items.map((t) => ({ text: t, style: 'bullet' })), margin: [0, 2, 0, 6] });
const table = (headers, rows, widths) => ({ table: { headerRows: 1, widths, body: [headers.map((h) => ({ text: h, style: 'tableHeader', margin: [6, 6, 6, 6] })), ...rows.map((r) => r.map((c) => ({ text: c, style: 'tableCell', margin: [6, 4, 6, 4] })))] }, layout: 'lightHorizontalLines', margin: [0, 6, 0, 12] });

const content = [];

// Portada
content.push(
  { text: CFG.appName, style: 'coverTitle' },
  { text: 'Manual de Usuario', style: 'coverSubtitle' },
  { text: '', style: 'coverRule' },
  { text: CFG.appFullName, style: 'coverInfo' },
  { text: CFG.url, style: 'coverInfo' },
  sp(3),
  { text: `Versión ${CFG.version} · ${CFG.date}`, style: 'coverInfo' },
  { text: '', pageBreak: 'after' },
);

// Índice
content.push(
  { text: 'Índice', style: 'tocTitle' },
  { toc: { title: { text: '', margin: [0, 0, 0, 0] }, numberStyle: { bold: true, color: CFG.primaryColor } } },
  { text: '', pageBreak: 'after' },
);

// 1. Introducción
content.push(
  { text: '1. Introducción', style: 'h1', tocItem: true },
  { text: '1.1 ¿Qué es la Biblioteca ILL?', style: 'h2', tocItem: true },
  p(`La ${CFG.appName} es una aplicación web desarrollada por el ${CFG.appFullName} para consultar, editar y preservar diccionarios y tesoros lexicográficos cubanos. Actualmente alberga el Tesoro Lexicográfico de Cuba con más de 28 diccionarios importados y miles de entradas, y en el futuro incorporará la biblioteca digital de documentos PDF del Instituto.`),
  p(`La aplicación permite a cualquier visitante consultar los diccionarios y descargarlos en formato PDF o XDXF. Los usuarios con rol de editor pueden modificar las entradas de los diccionarios que tienen asignados. Los administradores gestionan usuarios, importan nuevos diccionarios y controlan la asignación de editores.`),
  sp(),
  { text: '1.2 Roles de usuario', style: 'h2', tocItem: true },
  table(['Rol', 'Puede hacer'], [
    ['Invitado', 'Consultar diccionarios, buscar lemas, ver entradas, descargar PDF y XDXF.'],
    ['Editor', 'Todo lo del invitado, más editar entradas y acepciones de los diccionarios asignados.'],
    ['Administrador', 'Todo lo del editor (sobre cualquier diccionario), más importar diccionarios, gestionar usuarios, asignar editores y administrar catálogos.'],
  ], ['auto', '*']),
  sp(),
  { text: '1.3 Acceso', style: 'h2', tocItem: true },
  p('La aplicación está disponible en:'),
  { text: CFG.url, style: 'inlineCode', margin: [0, 0, 0, 10] },
  info('La primera vez que accedas desde un navegador puede aparecer una advertencia de seguridad sobre el certificado. Es normal (certificado interno del ILL). Haz clic en "Avanzado" y luego "Continuar al sitio". Solo aparecerá la primera vez en cada equipo.'),
);

// 2. Primeros pasos
content.push(
  { text: '2. Primeros pasos', style: 'h1', tocItem: true, pageBreak: 'before' },
  { text: '2.1 Inicio de sesión', style: 'h2', tocItem: true },
  numbered(['Accede a la aplicación.', 'Haz clic en "Iniciar sesión" del menú superior derecho.', 'Introduce tu correo y contraseña.', 'Pulsa "Entrar".']),
  p('Si no tienes credenciales, solicítalas al administrador del sistema.'),
  sp(),
  { text: '2.2 Cerrar sesión', style: 'h2', tocItem: true },
  p('Haz clic en el botón con el icono de salida (flecha saliendo de un cuadrado) a la derecha del nombre de usuario.'),
  warn('Cierra siempre sesión si utilizas un equipo compartido.'),
  sp(),
  { text: '2.3 Cambiar contraseña', style: 'h2', tocItem: true },
  numbered(['Haz clic en tu nombre de usuario en el menú superior.', 'Se abre "Mi cuenta".', 'En "Cambiar contraseña", introduce la actual, la nueva y su confirmación.', 'Pulsa "Cambiar contraseña".']),
  tip('Se recomienda cambiar la contraseña inicial por una personal en el primer acceso. Mínimo 6 caracteres.'),
);

// 3. Sección pública
content.push(
  { text: '3. Sección pública (todos los usuarios)', style: 'h1', tocItem: true, pageBreak: 'before' },
  p('Las siguientes funciones están disponibles para cualquier visitante, sin iniciar sesión.'),
  sp(),
  { text: '3.1 Página de inicio', style: 'h2', tocItem: true },
  p('La página de inicio muestra el resumen total de diccionarios, entradas y acepciones, accesos directos a los primeros diccionarios, y el botón "Explorar diccionarios".'),
  sp(),
  { text: '3.2 Listado de diccionarios', style: 'h2', tocItem: true },
  p('Desde "Diccionarios" en el menú lateral se accede al listado completo, ordenado alfabéticamente por título. Cada tarjeta muestra el título, el número de entradas, lemas y acepciones.'),
  sp(),
  { text: '3.3 Búsqueda de lemas', style: 'h2', tocItem: true },
  p('Hay dos formas de buscar:'),
  bullets([
    'Buscador global (menú superior): disponible en cualquier página. Acepta búsquedas difusas (tolera erratas). Los resultados muestran el diccionario del que proviene el lema, un extracto de la definición y el porcentaje de similitud.',
    'Filtro por diccionario: dentro de la página de un diccionario, busca solo en ese diccionario. Incluye sub-entradas.',
  ]),
  tip('La búsqueda difusa encuentra "abombar" aunque escribas "bombar" o "abombado". El porcentaje indica cuánto se parece el lema a lo escrito.'),
  sp(),
  { text: '3.4 Detalle de una entrada', style: 'h2', tocItem: true },
  p('Al hacer clic en una entrada se accede a su detalle, que muestra el lema principal, el identificador original (si procede de un XML), las acepciones numeradas con sus categorías, las referencias cruzadas y, si aplica, las sub-entradas.'),
  sp(),
  { text: '3.5 Descargar el diccionario en PDF', style: 'h2', tocItem: true },
  p('El botón "PDF" descarga el diccionario completo listo para imprimir o compartir. Incluye portada, cabecera, número de página, entradas ordenadas alfabéticamente y sub-entradas indentadas.'),
  sp(),
  { text: '3.6 Exportar el diccionario en XDXF', style: 'h2', tocItem: true },
  p('El botón "Exportar" descarga el diccionario en formato XDXF (XML), el estándar usado por TLEAM. Permite reimportarlo en otro sistema, archivarlo o compartirlo.'),
  info('El export respeta las ediciones hechas en la aplicación.'),
);

// 4. Editor
content.push(
  { text: '4. Sección del editor', style: 'h1', tocItem: true, pageBreak: 'before' },
  p('Los editores pueden modificar las entradas y acepciones de los diccionarios que tienen asignados.'),
  sp(),
  { text: '4.1 Mis diccionarios', style: 'h2', tocItem: true },
  p('En el menú lateral, "Mis diccionarios" muestra solo los diccionarios asignados. Cada diccionario solo puede estar asignado a un editor a la vez.'),
  sp(),
  { text: '4.2 Editar metadatos del diccionario', style: 'h2', tocItem: true },
  p('Desde la página del diccionario, "Editar" abre el formulario de metadatos (título, título completo, editorial, lugar, fecha, notas, descripción).'),
  sp(),
  { text: '4.3 Editar una entrada', style: 'h2', tocItem: true },
  p('Para editar una entrada: accede a ella, pulsa "Editar". El editor tiene cuatro secciones: información general, lemas, acepciones y zona peligrosa.'),
  sp(),
  { text: '4.4 Gestionar lemas', style: 'h3' },
  p('Cada lema tiene un campo de texto editable, la forma reglada opcional, un botón Guardar (activo al modificar) y un botón Borrar. La fila inferior con borde discontinuo permite añadir uno nuevo.'),
  sp(),
  { text: '4.5 Gestionar acepciones', style: 'h3' },
  p('Cada acepción se contrae o expande. Al expandirla se editan: número, categoría gramatical (desplegable), categoría semántica (desplegable), zona geográfica (desplegable, "Cuba" por defecto), definición, etimología y referencias cruzadas.'),
  tip('El administrador puede añadir categorías semánticas y zonas geográficas nuevas desde el formulario de edición, usando el botón "+".'),
  sp(),
  { text: '4.6 Referencias cruzadas', style: 'h3' },
  p('Una referencia cruzada indica que una acepción remite a otra entrada. Se añade escribiendo el texto de la entrada referenciada y pulsando "+". Se borra con la "×" sobre la etiqueta rosa.'),
  sp(),
  { text: '4.7 Sub-entradas', style: 'h2', tocItem: true },
  p('Las sub-entradas dependen jerárquicamente de otra. Para crear una, abre la entrada padre y pulsa "Sub-entrada". En el listado del diccionario solo se muestran bajo su padre o en búsquedas activas.'),
  sp(),
  { text: '4.8 Borrar una entrada', style: 'h2', tocItem: true },
  warn('Borrar una entrada elimina también sus sub-entradas, acepciones y referencias. No se puede deshacer.'),
  p('La opción está en la zona peligrosa al final del editor.'),
);

// 5. Administrador
content.push(
  { text: '5. Sección del administrador', style: 'h1', tocItem: true, pageBreak: 'before' },
  p('Los administradores tienen acceso completo a la aplicación.'),
  sp(),
  { text: '5.1 Panel de administración', style: 'h2', tocItem: true },
  p('El menú lateral muestra "Administración" solo a admins. Tiene tres pestañas: Importar XML, Usuarios, Diccionarios.'),
  sp(),
  { text: '5.2 Importar un diccionario (XML)', style: 'h2', tocItem: true },
  numbered(['Pestaña "Importar XML".', 'Arrastra el archivo .xml o haz clic para seleccionarlo.', 'Pulsa "Importar".', 'La app muestra entradas creadas, actualizadas y respetadas.']),
  p('La importación es idempotente: al reimportar el mismo archivo, las entradas no editadas se actualizan y las editadas se respetan.'),
  sp(),
  { text: '5.3 Gestionar usuarios', style: 'h2', tocItem: true },
  p('En la pestaña "Usuarios" se pueden crear usuarios (email, contraseña, rol) y activar/desactivar.'),
  warn('No es posible desactivar la propia cuenta del admin en sesión.'),
  sp(),
  { text: '5.4 Asignar editores', style: 'h2', tocItem: true },
  p('En la pestaña "Diccionarios", cada diccionario tiene un desplegable para asignarle un editor. Un diccionario solo puede tener un editor; un editor puede tener varios diccionarios. Para quitar la asignación, selecciona "— Sin editor —".'),
  sp(),
  { text: '5.5 Gestionar catálogos', style: 'h3' },
  p('Las categorías gramaticales, semánticas y zonas geográficas se gestionan desde el editor. El administrador puede añadir categorías semánticas y zonas geográficas nuevas con el botón "+" junto al desplegable.'),
  sp(),
  { text: '5.6 Borrar un diccionario', style: 'h2', tocItem: true },
  warn('Borrar un diccionario elimina TODAS sus entradas, acepciones y referencias. No se puede deshacer.'),
  p('En la pestaña "Diccionarios" del panel de administración, la papelera borra tras doble confirmación.'),
);

// 6. FAQ
content.push(
  { text: '6. Preguntas frecuentes', style: 'h1', tocItem: true, pageBreak: 'before' },
  { text: 'He olvidado mi contraseña, ¿qué hago?', style: 'h3' },
  p('Contacta con el administrador. No hay recuperación automática por email.'),
  sp(),
  { text: '¿Puedo descargar un diccionario completo?', style: 'h3' },
  p('Sí, en PDF (para imprimir o compartir) y en XDXF (para reimportar en TLEAM u otra plataforma).'),
  sp(),
  { text: '¿Qué pasa si reimporto el mismo XML?', style: 'h3' },
  p('Se respetan las entradas editadas manualmente; las no editadas se sobrescriben; las nuevas se añaden.'),
  sp(),
  { text: '¿Cómo añado una categoría nueva?', style: 'h3' },
  p('Los administradores pueden añadir categorías semánticas y zonas geográficas desde el editor de acepciones, con el botón "+". Las clases gramaticales son fijas.'),
  sp(),
  { text: 'Veo "candado con advertencia" en la barra de direcciones', style: 'h3' },
  p('Es normal la primera vez. El certificado es interno del ILL. Haz clic en "Avanzado" y "Continuar al sitio". Contacta con el administrador si quieres instalar el certificado raíz del ILL en tu equipo.'),
  sp(),
  { text: 'No veo la opción "Administración" en el menú', style: 'h3' },
  p('Solo los administradores la ven. Contacta con el administrador del sistema si crees que deberías tener acceso.'),
  sp(),
  { text: '¿Puedo editar un diccionario que no es mío?', style: 'h3' },
  p('No, salvo que seas administrador. Cada diccionario está asignado a un editor concreto.'),
);

// 7. Glosario
content.push(
  { text: '7. Glosario', style: 'h1', tocItem: true, pageBreak: 'before' },
  table(['Término', 'Significado'], [
    ['Acepción', 'Cada uno de los significados distintos de una entrada.'],
    ['Diccionario', 'Cada obra lexicográfica importada.'],
    ['Entrada', 'Unidad principal del diccionario, asociada a uno o varios lemas.'],
    ['Lema', 'La palabra o expresión que encabeza la entrada.'],
    ['Sub-entrada', 'Entrada que depende jerárquicamente de otra.'],
    ['Tesoro lexicográfico', 'Conjunto organizado de diccionarios de una lengua o región.'],
    ['TLEAM', 'Tesoro Lexicográfico del Español de América.'],
    ['XDXF', 'Formato XML estándar para intercambio de diccionarios.'],
    ['Categoría gramatical', 'Clase de palabra: sustantivo, verbo, etc.'],
    ['Categoría semántica', 'Clasificación temática del significado.'],
    ['Zona geográfica', 'País o región donde se usa el término.'],
  ], ['auto', '*']),
);

// 8. Contacto
content.push(
  { text: '8. Contacto y soporte', style: 'h1', tocItem: true, pageBreak: 'before' },
  p('Para soporte técnico, dudas o sugerencias, contacta con:'),
  sp(),
  { table: { widths: ['auto', '*'], body: [
    [{ text: 'Institución', style: 'tableCell', bold: true }, { text: CFG.appFullName, style: 'tableCell' }],
    [{ text: 'Aplicación', style: 'tableCell', bold: true }, { text: CFG.url, style: 'tableCell' }],
    [{ text: 'Administrador', style: 'tableCell', bold: true }, { text: 'auroracb25@gmail.com / +53 53869372', style: 'tableCell' }],
    [{ text: 'Versión del manual', style: 'tableCell', bold: true }, { text: `${CFG.version} · ${CFG.date}`, style: 'tableCell' }],
  ] }, layout: 'lightHorizontalLines', margin: [0, 12, 0, 12] },
  sp(2),
  p('Este manual se actualiza periódicamente. Si detectas algún error o tienes una sugerencia, comunícalo al administrador.'),
);

const docDefinition = {
  pageSize: 'A4',
  pageMargins: [60, 70, 60, 70],
  info: { title: `${CFG.appName} — Manual de Usuario`, author: CFG.appFullName, subject: 'Manual de usuario', creator: CFG.appName },
  header: (currentPage) => currentPage === 1 ? { text: '' } : { text: `${CFG.appName} — Manual de Usuario`, style: 'headerRight', margin: [60, 25, 60, 0] },
  footer: (currentPage, pageCount) => ({ text: `${currentPage} / ${pageCount}`, style: 'footer', margin: [60, 0, 60, 25] }),
  content,
  styles,
  defaultStyle: { font: 'Times', fontSize: 10.5 },
};

const printer = new PdfPrinter({
  Helvetica: { normal: 'Helvetica', bold: 'Helvetica-Bold', italics: 'Helvetica-Oblique', bolditalics: 'Helvetica-BoldOblique' },
  Times: { normal: 'Times-Roman', bold: 'Times-Bold', italics: 'Times-Italic', bolditalics: 'Times-BoldItalic' },
  Courier: { normal: 'Courier', bold: 'Courier-Bold', italics: 'Courier-Oblique', bolditalics: 'Courier-BoldOblique' },
});

const pdfDoc = printer.createPdfKitDocument(docDefinition);
const outPath = path.join(process.cwd(), 'user-manual-biblioteca-ill.pdf');
const stream = fs.createWriteStream(outPath);
pdfDoc.pipe(stream);
pdfDoc.end();
stream.on('finish', () => {
  const stat = fs.statSync(outPath);
  console.log(`PDF generado: ${outPath}`);
  console.log(`Tamaño: ${(stat.size / 1024).toFixed(1)} KB`);
});
pdfDoc.on('error', (err) => { console.error('Error:', err); process.exit(1); });
