const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const raiz = path.resolve(__dirname, '..');
const carpeta = path.join(raiz, 'tests', 'unit');
const archivos = process.argv.slice(2).length ? process.argv.slice(2).map(x => path.resolve(raiz, x)) :
  fs.readdirSync(carpeta).filter(x => x.endsWith('.test.js')).sort().map(x => path.join(carpeta, x));
const inicio = Date.now();
const ejecucion = spawnSync(process.execPath, ['--test', '--test-reporter=' + pathToFileURL(
  path.join(__dirname, 'reportero-unitarias.cjs')
).href, ...archivos],
  { cwd: raiz, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
const pruebas = [];
const avisos = [];
for (const linea of (ejecucion.stdout || '').split('\n').filter(Boolean)) {
  try { pruebas.push(JSON.parse(linea)); } catch { avisos.push(linea); }
}
const aprobadas = pruebas.filter(x => x.estado === 'aprobada').length;
const fallidas = pruebas.filter(x => x.estado === 'fallida').length;
const omitidas = pruebas.filter(x => ['omitida', 'pendiente'].includes(x.estado)).length;
const correcto = ejecucion.status === 0 && pruebas.length > 0 && fallidas === 0 && omitidas === 0;
const informe = {
  proyecto: 'FisioLife', fecha: new Date().toISOString(), node: process.version,
  alcance: 'Unidades del backend: validaciones, tratamientos, vinculación por correo, middleware JWT y controlador de login. No incluye componentes Angular, BD real ni Ollama real.',
  estado: correcto ? 'APROBADO' : 'REVISAR',
  resumen: { total: pruebas.length, aprobadas, fallidas, omitidas, duracionMs: Date.now() - inicio },
  codigoSalida: ejecucion.status,
  errorEjecucion: ejecucion.error?.message || '',
  diagnosticos: [ejecucion.stderr || '', ...avisos].filter(Boolean).join('\n'), pruebas
};
const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const filas = pruebas.map((p, i) => `<tr data-estado="${p.estado}"><td>${i + 1}</td><td><strong>${escapar(p.nombre)}</strong><small>${escapar(path.relative(raiz, p.archivo))}${p.linea ? ':' + p.linea : ''}</small>${p.error ? `<details open><summary>Error encontrado</summary><pre>${escapar(p.error.detalle || p.error.mensaje)}</pre></details>` : ''}</td><td><span class="estado ${p.estado}">${p.estado.toUpperCase()}</span></td><td>${p.duracionMs.toFixed(2)} ms</td></tr>`).join('\n');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FisioLife · Pruebas unitarias</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f2f6fa;color:#182b40;font:16px system-ui,sans-serif}main{max-width:1180px;margin:35px auto;padding:0 22px}header{background:#132e45;color:white;padding:30px;border-radius:18px}h1{margin:0 0 12px;font-size:30px}header p{color:#cedce7;line-height:1.6}section{margin:22px 0}.tarjetas{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.tarjeta{background:white;border:1px solid #dce5ee;border-radius:14px;padding:20px}.numero{font-size:32px;font-weight:750;display:block}.nota{background:#e2eef8;padding:18px;border-radius:12px;line-height:1.6}.estado{font-size:12px;font-weight:750;padding:6px 10px;border-radius:30px;white-space:nowrap}.aprobada{background:#d8f3e6;color:#135d3c}.fallida{background:#ffe1df;color:#922e28}.omitida,.pendiente{background:#fff0c9;color:#684a00}.resultado{font-size:20px;font-weight:bold;color:${correcto ? '#8aefbd' : '#ffb5ae'}}.tabla{overflow:auto;background:white;border-radius:14px;border:1px solid #dce5ee}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:15px;border-bottom:1px solid #e7edf3;vertical-align:top}th{background:#eaf0f6}small{display:block;color:#607489;margin-top:6px}input,select{font:inherit;border:1px solid #c1cfdd;padding:11px;border-radius:8px}input{min-width:280px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}details{margin-top:12px}footer{color:#607489;font-size:13px;line-height:1.6}@media(max-width:650px){.tarjetas{grid-template-columns:repeat(2,1fr)}h1{font-size:24px}input{min-width:0;width:100%;margin-bottom:10px}}@media print{body{background:white}main{margin:0}input,select{display:none}.tabla{overflow:visible}header{color:#182b40;background:#eaf0f6}header p,.resultado{color:#182b40}}</style></head>
<body><main><header><h1>FisioLife · Evidencia de pruebas unitarias</h1><div class="resultado">${informe.estado}: ${correcto ? 'los casos ejecutados cumplen sus verificaciones' : 'hay fallos, casos incompletos o errores de ejecución'}</div><p>Generado: ${escapar(informe.fecha)} · Node ${escapar(informe.node)} · Duración ${(informe.resumen.duracionMs / 1000).toFixed(2)} s</p></header>
<section class="tarjetas"><div class="tarjeta">Ejecutadas<span class="numero">${pruebas.length}</span></div><div class="tarjeta">Aprobadas<span class="numero">${aprobadas}</span></div><div class="tarjeta">Fallidas<span class="numero">${fallidas}</span></div><div class="tarjeta">Omitidas / pendientes<span class="numero">${omitidas}</span></div></section>
<section class="nota"><strong>Qué demuestra este reporte</strong><br>Se ejecutan las funciones originales y se compara el resultado con lo esperado. Por ejemplo: una fecha inexistente debe rechazarse; un JWT expirado debe responder 401; un login correcto debe devolver un token sin exponer la contraseña. Rechazar correctamente un dato inválido es una prueba aprobada.<br><br>${escapar(informe.alcance)} Un reporte aprobado confirma estos casos concretos; no garantiza ausencia de errores en toda la aplicación.</section>
<section><input id="buscar" type="search" aria-label="Buscar prueba" placeholder="Buscar prueba…"> <select id="filtro" aria-label="Filtrar resultado"><option value="">Todos los resultados</option><option value="aprobada">Aprobadas</option><option value="fallida">Fallidas</option><option value="omitida">Omitidas</option><option value="pendiente">Pendientes</option></select></section>
<div class="tabla"><table><thead><tr><th>#</th><th>Prueba y archivo</th><th>Resultado</th><th>Duración</th></tr></thead><tbody>${filas}</tbody></table></div>
${informe.errorEjecucion || informe.diagnosticos ? `<section><details><summary>Diagnósticos de ejecución</summary><pre>${escapar(informe.errorEjecucion + '\n' + informe.diagnosticos)}</pre></details></section>` : ''}
<footer><p>Archivo generado por npm run test:report. Para actualizar esta evidencia, vuelve a ejecutar el comando; abrir el HTML no vuelve a probar el proyecto. Puedes imprimirlo como PDF desde el navegador (Ctrl+P).</p></footer></main>
<script>function filtrar(){const texto=document.getElementById('buscar').value.toLowerCase();const estado=document.getElementById('filtro').value;document.querySelectorAll('tbody tr').forEach(f=>{f.hidden=!f.textContent.toLowerCase().includes(texto)||(estado&&f.dataset.estado!==estado)})}document.getElementById('buscar').addEventListener('input',filtrar);document.getElementById('filtro').addEventListener('change',filtrar);</script></body></html>`;
const destino = path.join(raiz, 'reportes');
fs.mkdirSync(destino, { recursive: true });
fs.writeFileSync(path.join(destino, 'pruebas-unitarias.html'), html);
fs.writeFileSync(path.join(destino, 'pruebas-unitarias.json'), JSON.stringify(informe, null, 2));
fs.writeFileSync(path.join(destino, 'pruebas-unitarias.txt'), `${informe.estado}\nFecha: ${informe.fecha}\nTotal: ${pruebas.length}; aprobadas: ${aprobadas}; fallidas: ${fallidas}; omitidas/pendientes: ${omitidas}\n\n` + pruebas.map(p => `[${p.estado.toUpperCase()}] ${p.nombre}${p.error ? '\n' + (p.error.detalle || p.error.mensaje) : ''}`).join('\n') + '\n' + informe.errorEjecucion + '\n' + informe.diagnosticos);
console.log(`${informe.estado}: ${aprobadas} aprobadas, ${fallidas} fallidas, ${omitidas} omitidas/pendientes.`);
console.log('Abre: ' + path.join(destino, 'pruebas-unitarias.html'));
process.exitCode = correcto ? 0 : 1;
