// Prueba fija de piezas, planchas y herrajes (dueño, 2027-01-02: motores con reglas fijas, sin IA).
// Arma siempre los mismos muebles, calcula su lista de piezas con el código del sitio y la compara con la
// guardada en referencia.json. Si algo cambió, dice en qué mueble y qué pieza.
//   node pruebas/piezas.mjs                    compara (termina en error si algo cambió)
//   node pruebas/piezas.mjs --aceptar          el cambio es a propósito: guarda los números nuevos
//   node pruebas/piezas.mjs --proyectos CARPETA --guardar ANTES.json    proyectos reales, en tu computador
//   node pruebas/piezas.mjs --proyectos CARPETA --contra  ANTES.json    (no van a este repositorio, que es público)
//   node pruebas/piezas.mjs --worker SALIDA.json    casos para la prueba de precios del Worker
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { MARCA_ID } from './entorno.mjs';
const { CASOS } = await import('./casos.mjs');
const { comparar } = await import('./comparar.mjs');
const { despiece } = await import('../assets/js/editor/despiece.js');
const { optimizarDespiece, optimizarCholguan, optimizarTerciado } = await import('../assets/js/editor/optimizador.js');
const { opcionesRepisas } = await import('../assets/js/editor/repisas.js');
const { tiposPosibles, tieneVecinos, cambiarTipoConVecinos } = await import('../assets/js/editor/vecinos.js');
const { uid } = await import('../assets/js/editor/modelo.js');
const { rincones } = await import('../assets/js/editor/rincon.js');
const { aModelo } = await import('../assets/js/editor/proyecto.js');

const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const carpeta = arg('--proyectos');
const copia = (x) => JSON.parse(JSON.stringify(x));
const planchas = (d) => optimizarDespiece(d).map((g) => ({ material: g.material, espesor: g.espesor, planchas: g.planchas, m2: Math.round(g.m2Piezas * 100) / 100 }));

// Lo mismo que calcula el editor al pasar un proyecto al estudio (assets/js/editor/proyecto.js)
function calcular(modelo) {
  // un rincón mal armado no da error: simplemente no suma sus piezas. Aquí se trata como falla del caso.
  if (!carpeta) for (const m of modelo.modulos) for (const r of rincones(m)) if (r.error) throw new Error(r.error);
  const d = despiece(modelo), out = { ...d, planchas: planchas(d) };
  out.planchas_cholguan = optimizarCholguan(d).map((g) => ({ material: g.material, planchas: g.planchas }));
  const terciado = d.sinterizado?.length ? optimizarTerciado(d) : null;
  if (terciado) out.planchas_terciado = terciado.planchas;
  out.repisas_op = opcionesRepisas(modelo, despiece);
  const otros = {};
  for (const e of modelo.modulos.filter((m) => m.tipo === 'esquinero')) for (const sol of tiposPosibles(modelo, e)) {
    if (sol === e.solucion) continue;
    const c = copia(modelo), ce = c.modulos.find((m) => m.id === e.id);
    if (tieneVecinos(c, ce)) cambiarTipoConVecinos(c, ce, sol); else ce.solucion = sol;
    const dv = despiece(c); otros[`${e.nombre} → ${sol}`] = { ...dv, planchas: planchas(dv) };
  }
  if (Object.keys(otros).length) out.otros_tipos = otros;
  // los id que pone el editor se cambian por un número de orden, para que no dependan de cuántos casos hay antes
  const vistos = new Map();
  return JSON.parse(JSON.stringify(out).replace(new RegExp(`[a-z]${MARCA_ID}[0-9a-z]+`, 'g'), (id) => { if (!vistos.has(id)) vistos.set(id, `id${vistos.size + 1}`); return vistos.get(id); }));
}

const casos = {}, fallas = [];
const fuente = carpeta
  ? Object.fromEntries(readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort().map((f) => [f, () => aModelo(JSON.parse(readFileSync(join(carpeta, f), 'utf8')), uid)]))
  : CASOS;
for (const [nombre, armar] of Object.entries(fuente)) {
  try { casos[nombre] = calcular(armar()); } catch (e) { fallas.push(`${nombre}: no se pudo calcular (${e.message})`); }
}
if (fallas.length) { console.error(fallas.join('\n')); process.exit(1); }
if (!Object.keys(casos).length) { console.error('No hay proyectos que revisar.'); process.exit(1); }

const salidaWorker = arg('--worker');
if (salidaWorker) {
  const d = Object.fromEntries(Object.entries(CASOS).map(([n, armar]) => { const m = armar(), x = despiece(m);
    return [n, { modulos: m.modulos, despiece: { ...x, planchas: planchas(x), libres: window.MELAMINAS.filter((k) => /unicolor/i.test(k.linea)).map((k) => k.id) } }]; }));
  writeFileSync(salidaWorker, JSON.stringify(d)); console.log(`${Object.keys(d).length} casos para el Worker en ${salidaWorker}`); process.exit(0);
}

const referencia = carpeta ? (arg('--guardar') || arg('--contra')) : new URL('./referencia.json', import.meta.url);
if (!referencia) { console.error('Con --proyectos usa --guardar ARCHIVO (antes del cambio) o --contra ARCHIVO (después).'); process.exit(1); }
if (carpeta ? arg('--guardar') : process.argv.includes('--aceptar')) {
  // una línea por caso: el archivo queda chico y en GitHub se ve qué muebles cambiaron
  writeFileSync(referencia, `{\n${Object.entries(casos).map(([n, c]) => `${JSON.stringify(n)}: ${JSON.stringify(c)}`).join(',\n')}\n}\n`);
  console.log(`Guardados los números de ${Object.keys(casos).length} muebles o cocinas.`);
  process.exit(0);
}
if (!existsSync(referencia)) { console.error('Falta el archivo de referencia.'); process.exit(1); }
const cambios = comparar(JSON.parse(readFileSync(referencia, 'utf8')), casos);
if (!cambios.length) { console.log(`OK: ${Object.keys(casos).length} muebles y cocinas dan las mismas piezas, planchas y herrajes.`); process.exit(0); }
console.error(`CAMBIÓ el resultado en ${cambios.length} de ${Object.keys(casos).length}:\n`);
for (const c of cambios) console.error(`■ ${c.nombre}\n${c.lineas.slice(0, 8).map((l) => `   ${l}`).join('\n')}${c.lineas.length > 8 ? `\n   … y ${c.lineas.length - 8} más` : ''}\n`);
console.error('Si el cambio es a propósito: node pruebas/piezas.mjs --aceptar. Si no, revisa el código antes de publicar.');
process.exit(1);
