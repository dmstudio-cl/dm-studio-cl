// Láminas de taller en versión «Lámina» (dueño, 2026-12-10): planta, isométrica y recorrido del proyecto, y después fichas
// (por muro y por mueble) y piezas con herrajes. Solo para el taller: nunca llegan al cliente. A4 apaisado, en mm.
import { carasDe, caraPlana, colorPlano, sombrearCaras, pintar, medir, cortar, lineasCorte, proyectar, VISTAS } from './laminas-vista.js';
import { muros, huella, girar, celdas, espacioPortal, tablero, artefactosDe, traseraPorDetras, TIRADORES, tapaSube, pistonDe, cubiertaDe, CT, PLANCHA_SIN } from './modelo.js';
import { fisicaDe } from './fisica.js';
import { girarPunto } from './pistones.js';
import { ARTEFACTOS, caladosLavaplatos, agujeroDe } from './artefactos.js';
import { matsColores, fondoCub } from './colores.js';
import { despiece } from './despiece.js';
import { optimizarTerciado } from './optimizador.js';
import { cortesCubierta, svgPiezas, esquinas, centroDe, slugCub, contorno, dentro } from './cubierta-cortes.js';
import { revisarRecorrido } from './recorrido.js';
import { rincones, LISTON, CANTO_CORREDERA, BAJO_CARRO } from './rincon.js';
import { svgCubierta } from './plano.js';
import { SOL, solDeMuro, solAjustado, usarLamina, MATS_LAMINA } from '../css3d/lamina.js';

const ROJO = '#5a0101', TINTA = '#141414', GRIS = '#757575', PAPEL = '#d8d5ce';
const RUTAS_COLOR = { desayuno: '#5a0101', almuerzo: '#1d46c4', limpieza: '#141414' };
const AEREO = 130; // desde esta altura un mueble va segmentado en planta

const n = (v) => +(+v).toFixed(2);
const punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cm = (v) => String(Math.round(+v * 10) / 10).replace('.', ',');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const txt = (x, y, t, s = 2.6, { ancla = 'start', peso = 400, color = TINTA, giro = 0, esp = 0, mono = false, halo = false } = {}) =>
  `<text x="${n(x)}" y="${n(y)}"${giro ? ` transform="rotate(${giro} ${n(x)} ${n(y)})"` : ''}${halo ? ` stroke="${PAPEL}" stroke-width="1.2" paint-order="stroke"` : ''} style="font-size:${s}px;font-weight:${peso};${mono ? 'font-family:Consolas,monospace;' : ''}letter-spacing:${esp}px" fill="${color}" text-anchor="${ancla}">${esc(t)}</text>`;
const ln = (x1, y1, x2, y2, w = .25, color = TINTA, dash = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const rc = (x, y, w, h, sw = .25, fill = 'none', color = TINTA, dash = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" stroke="${color}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const circ = (x, y, r, fill = 'none', color = TINTA, sw = .25) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${color}" stroke-width="${sw}"/>`;
const rotulo = (x, y, t) => txt(x, y, t, 2.6, { peso: 700, color: ROJO, esp: .4 });
// marca de vista: desde dónde se mira cada ficha de muro (el triángulo apunta al muro)
function marcaVista(x, y, letra, dx, dy) {
  const p = [[x + dx * 7.4, y + dy * 7.4], [x - dy * 3.6 + dx * 2, y + dx * 3.6 + dy * 2], [x + dy * 3.6 + dx * 2, y - dx * 3.6 + dy * 2]];
  return `<polygon points="${p.map((q) => q.map(n).join(',')).join(' ')}" fill="${ROJO}"/>` + circ(x, y, 4, '#fff', ROJO, .5) + txt(x, y + 1.3, letra, 3.4, { ancla: 'middle', peso: 700, color: ROJO });
}
const globo = (x, y, t) => `<g class="lam-e" data-e="globo" data-c="${n(x)} ${n(y)}">${circ(x, y, 3, '#f1eee7', ROJO, .35)}${txt(x, y + .9, t, 2.4, { ancla: 'middle', peso: 700, color: ROJO })}</g>`;
const tope = (x, y) => ln(x - .8, y + .8, x + .8, y - .8, .35, ROJO);
// f: dónde va la medida a lo largo de la línea (0,5 = al medio); mover: en el estudio, la medida se arrastra (dueño, 2026-12-14)
let infoCota = ''; // a qué pieza y tira pertenece la cota que se está dibujando (para escribir su largo en el estudio)
const cotaMovil = (texto, mover, x1, y1, x2, y2, f = .5, perp = '') => (mover ? `<g class="lam-cota-t" data-cota="${esc(mover)}" data-f="${f}"${perp ? ` data-p="${perp}"` : ''}${infoCota ? ` data-info="${esc(infoCota)}"` : ''} data-l="${n(x1)} ${n(y1)} ${n(x2)} ${n(y2)}">${texto}</g>` : texto);
// Una cota de la plantilla como grupo: en «Personalizar» se elige, se corre (sus líneas de referencia la siguen) o se oculta
const grupoCota = (perp, x1, y1, x2, y2, refs, resto, texto) => `<g class="lam-e" data-e="cota" data-p="${perp}">${refs.map((q) => q.replace('<line', '<line class="lam-ref"')).join('')}<g class="lam-lin">${resto}<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="transparent" stroke-width="2.4"/></g>${texto}</g>`;
// dd: cuánto se corrió la cota entera hacia la cubierta o lejos de ella (dueño, 2026-12-29); sus líneas de referencia la siguen
function cotaH(x1, x2, y, t, ref = null, s = 2.4, f = .5, mover = '', dd = 0) {
  y += dd;
  const refs = ref != null ? [ln(x1, ref, x1, y, .1, ROJO), ln(x2, ref, x2, y, .1, ROJO)] : [], eje = ln(x1, y, x2, y, .18, ROJO) + tope(x1, y) + tope(x2, y), lineas = refs.join('') + eje;
  if (!mover) return grupoCota('0 1', x1, y, x2, y, refs, eje, txt(x1 + (x2 - x1) * f, y - .8, t, s, { ancla: 'middle', color: ROJO, mono: true }));
  return (mover ? `<g class="lam-cota-lin" data-cota="${esc(mover)}" data-p="0 1">${lineas}<line x1="${n(x1)}" y1="${n(y)}" x2="${n(x2)}" y2="${n(y)}" stroke="transparent" stroke-width="3"/></g>` : lineas)
    + cotaMovil(txt(x1 + (x2 - x1) * f, y - .8, t, s, { ancla: 'middle', color: ROJO, mono: true }), mover, x1, y, x2, y, f, '0 1');
}
function cotaV(y1, y2, x, t, ref = null, s = 2.4, f = .5, mover = '', dd = 0) {
  x += dd;
  const refs = ref != null ? [ln(ref, y1, x, y1, .1, ROJO), ln(ref, y2, x, y2, .1, ROJO)] : [], eje = ln(x, y1, x, y2, .18, ROJO) + tope(x, y1) + tope(x, y2), lineas = refs.join('') + eje;
  if (!mover) return grupoCota('1 0', x, y1, x, y2, refs, eje, txt(x - .8, y1 + (y2 - y1) * f, t, s, { ancla: 'middle', color: ROJO, giro: -90, mono: true }));
  return (mover ? `<g class="lam-cota-lin" data-cota="${esc(mover)}" data-p="1 0">${lineas}<line x1="${n(x)}" y1="${n(y1)}" x2="${n(x)}" y2="${n(y2)}" stroke="transparent" stroke-width="3"/></g>` : lineas)
    + cotaMovil(txt(x - .8, y1 + (y2 - y1) * f, t, s, { ancla: 'middle', color: ROJO, giro: -90, mono: true }), mover, x, y1, x, y2, f, '1 0');
}
// cadena de cotas horizontales entre los cortes dados (en cm)
const cadenaH = (cortes, X, y, ref) => cortes.slice(1).map((b, i) => (b - cortes[i] > 1.5 && X(b) - X(cortes[i]) > 4 ? cotaH(X(cortes[i]), X(b), y, cm(b - cortes[i]), ref) : '')).join('');
const cadenaV = (cortes, Y, x, ref) => cortes.slice(1).map((b, i) => (b - cortes[i] > 1.5 && Math.abs(Y(b) - Y(cortes[i])) > 2.5 ? cotaV(Y(b), Y(cortes[i]), x, cm(b - cortes[i]), ref) : '')).join('');
const unicos = (a) => [...new Set(a.map((v) => Math.round(v * 10) / 10))].sort((p, q) => p - q);
function notas(x, y, w, h) {
  let s = rc(x, y, w, h, .25);
  for (let i = 5; i < w - 2; i += 5) for (let j = 5; j < h - 2; j += 5) s += circ(x + i, y + j, .2, GRIS, 'none', 0);
  return s;
}
export const ESCALAS = [10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];
// la escala normalizada más grande en la que (ancho × alto cm) cabe en (w × h mm)
const escala = (ancho, alto, w, h) => ESCALAS.find((e) => ancho * 10 / e <= w && alto * 10 / e <= h) || ESCALAS[ESCALAS.length - 1];

function hoja(cuerpo, p, num, total, datos, grano) {
  const y = 186, cols = [[7, 'PROYECTO', datos.titulo.slice(0, 32), 3.6, 'proyecto'], [70, 'LÁMINA', p.titulo.slice(0, 40), 4, 'titulo'], [152, 'ESCALA', p.escala, 3.6, 'escala'], [176, 'FECHA', datos.fecha, 3.6, 'fecha'], [200, 'REV.', datos.rev, 3.6, 'rev'], [212, 'HOJA', `${num} / ${total}`, 3.6, 'num']];
  const dato = (clave, svg) => svg.replace('<text', `<text data-hoja="${clave}"`); // los textos del cajetín, para editarlos en «Personalizar»
  let s = `<rect width="297" height="210" fill="${PAPEL}"/>`;
  s += rc(7, 7, 283, 196, .4) + ln(7, y, 290, y, .4);
  for (const [x, k, v, t, clave] of cols) s += ln(x, y, x, 203, .25) + txt(x + 2, y + 5, k, 2, { color: GRIS, esp: .4 }) + dato(clave, txt(x + 2, y + 12.5, v, t, { peso: 600 }));
  s += ln(232, y, 232, 203, .25) + `<image href="${datos.logo}" x="236" y="188" width="13" height="13"/>` + txt(252, 194, 'DM Studio', 3.8, { peso: 700, color: ROJO }) + dato('pie', txt(252, 199, datos.pie || 'Uso interno de taller', 2.3, { color: GRIS }));
  s += dato('titulo', txt(12, 15, p.titulo.toUpperCase(), 4.2, { peso: 700, color: ROJO, esp: .6 })).replace('<text', '<text data-may') + dato('subt', txt(12, 20.5, p.subt || '', 2.6, { color: GRIS }));
  // planta de cubiertas en el estudio (dueño, 2026-12-14): «Editar» arriba de la hoja → elegir cubiertas → «Fusionar»
  const editar = p.editar ? `<div class="lam-edit no-print"><button type="button" data-lam="editar" aria-pressed="false">Editar</button><span data-lam-solo-edit hidden><button type="button" class="lam-rojo" data-lam="fusionar" disabled>Fusionar (Supr)</button><button type="button" data-lam="separar" disabled>Separar</button><button type="button" data-lam="todos">Poner todos los cortes</button><button type="button" data-lam="corte-mas" title="Agrega un corte al medio de la cubierta elegida; después escribes su cota">+ Corte</button><button type="button" data-lam="cotas-ver" title="Vuelve a mostrar las cotas borradas con Supr">Mostrar cotas borradas</button></span></div>
    <div class="lam-corte-panel no-print" data-lam-corte hidden><span data-lam-corte-txt></span><input type="number" min="0" step="0.1" data-lam-largo aria-label="Distancia desde el inicio de la tira (cm)"><span>cm</span><button type="button" data-lam="corte-ok">Mover</button><button type="button" data-lam="corte-quitar">Quitar corte</button></div>` : '';
  return `<section${p.cubierta ? ' data-cub' : ''} data-h="${esc(p.id || '')}" data-nombre="${esc(p.titulo)}">${editar}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210" width="297mm" height="210mm" font-family="Segoe UI, Arial, sans-serif"><g data-b="cajetin" data-n="Cajetín" data-fijo>${s}</g>${cuerpo}<g class="lam-capa"></g><image href="${grano}" width="297" height="210" preserveAspectRatio="none" pointer-events="none"/></svg></section>`;
}

function granoPapel() {
  const cv = document.createElement('canvas'); cv.width = 1188; cv.height = 840;
  const cx = cv.getContext('2d'), img = cx.createImageData(cv.width, cv.height), D = img.data;
  let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < D.length; i += 4) D.set(azar() < .5 ? [40, 30, 18, azar() * 34] : [255, 252, 244, azar() * 30], i);
  cx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

// Materiales del dibujo, en colores planos
function materiales(modelo, cfg) {
  const mel = (id) => (window.MELAMINAS || []).find((x) => x.id === id);
  const material = (mid) => {
    if (!mid) return null;
    const id = String(mid).replace(/^(liston|durolac):/, '');
    return id.startsWith('color:') ? id.slice(6) : mel(id)?.hex || null;
  };
  const cub = (id) => fondoCub((cfg?.cubiertas || []).find((c) => c.id === id));
  return {
    ...matsColores(modelo.colores, mel(modelo.frente)?.hex || '#b08d64'), material, ...MATS_LAMINA,
    cubierta: cub(modelo.cubierta_inicial) || '#948d83', cubiertaDe: (m) => cub(m.cubierta_mat) || null, zocalo: undefined,
  };
}

// hacia dónde mira un mueble (x, z) y el eje que corre a lo largo de su frente
const frenteDir = (rot) => { const [x, z] = girar(0, 1, +rot || 0); return [Math.round(x * 1000) / 1000, 0, Math.round(z * 1000) / 1000]; };
const lateral = (f) => [f[2], 0, -f[0]];
const aLoLargo = (r, x, z) => x * r[0] + z * r[2];

// Muebles por muro: miran hacia el mismo lado y su espalda está a menos de 60 cm de la misma línea
function grupos(modelo, W, codigo) {
  const out = [];
  for (const m of modelo.modulos.filter((x) => !x.artefacto && !x.anexo)) {
    const f = frenteDir(m.rotacion), h = huella(m), fondo = Math.min(...h.map(([x, z]) => aLoLargo(f, x, z)));
    let g = out.find((q) => Math.abs(q.f[0] - f[0]) + Math.abs(q.f[2] - f[2]) < .05 && Math.abs(q.fondo - fondo) < 60);
    if (!g) out.push(g = { f, fondo, mods: [] });
    g.mods.push(m); g.fondo = Math.min(g.fondo, fondo);
  }
  for (const g of out) {
    const muro = W.find((w) => !w.oculto && w.n[0] * g.f[0] + w.n[1] * g.f[2] > .99 && Math.abs(w.a[0] * g.f[0] + w.a[1] * g.f[2] - g.fondo) < 60);
    g.muro = muro; g.isla = !muro && g.mods.some((m) => String(m.tipo).startsWith('isla')); g.ids = new Set(g.mods.map((m) => m.id));
    for (const a of modelo.modulos) if (a.anexo && g.mods.some((m) => m.id === a.anexo.esq) && frenteDir(a.rotacion)[0] === g.f[0] && frenteDir(a.rotacion)[2] === g.f[2]) { g.ids.add(a.id); g.mods.push(a); }
  }
  return out.sort((a, b) => b.mods.length - a.mods.length).map((g, i) => ({ ...g, nombre: g.muro?.etiqueta || String.fromCharCode(65 + i), titulo: g.isla ? 'isla' : `muro ${g.muro?.etiqueta || String.fromCharCode(65 + i)}`, mods: g.mods.sort((a, b) => codigo(a) - codigo(b)) }));
}

// interactivo (estudio, dueño 2026-12-14): en la planta de «Cubiertas» se eligen los cortes para unir piezas y se agregan
// colores a cotizar (esfera «+»); los botones no salen al imprimir. parcial: devuelve solo las hojas de cubiertas, para
// volver a dibujarlas sin rehacer el resto. coloresEstudio: colores que agrega el estudio, además de los del cliente;
// categoriasEstudio: materiales (granito, mármol…) que el estudio quiere cotizar, aunque aún no tengan colores.
export async function laminasHTML(modelo, { titulo = 'Proyecto', version = '', cfg = null, seleccion = null, soloCubiertas = false, interactivo = false, parcial = false, coloresEstudio = [], categoriasEstudio = [], salida = {} } = {}) {
  usarLamina(modelo.espacio?.lamina);
  // Bloques (dueño, 2027-01-02): cada vista, tabla o lista de una hoja es un grupo con nombre, para moverlo, agrandarlo u
  // ocultarlo en «Personalizar» (laminas-editar.js). `salida.geo` guarda la escala y los vértices de cada vista (para acotar).
  salida.geo ||= new Map(); // al volver a dibujar solo las cubiertas se conservan las demás hojas
  let porCerrar = [];
  const geoDe = ({ X, Y, k, caras = null, V = null, iso = false, puntos = null }) => {
    let v = puntos;
    return { k, x0: X(0), y0: Y(0), iso, puntos: () => (v ||= [...new Set((caras || []).filter((c) => punto3(c.n, V.t) > .02).flatMap((c) => c.pts.map((p) => proyectar(V, p).slice(0, 2).map((q) => Math.round(q * 10) / 10).join(' '))))].map((q) => q.split(' ').map(Number))) };
  };
  const cierra = (id, nombre, svg, g = null) => { if (svg) porCerrar.push({ id, nombre, svg, g }); return ''; };
  const usadas = new Set();
  const pagina = (id, p) => {
    let h = id; for (let i = 2; usadas.has(h); i++) h = `${id}-${i}`;
    usadas.add(h);
    const cuerpo = porCerrar.map((b) => { if (b.g) salida.geo.set(`${h}|${b.id}`, geoDe(b.g)); return `<g data-b="${esc(b.id)}" data-n="${esc(b.nombre)}">${b.svg}</g>`; }).join('');
    porCerrar = [];
    return { ...p, id: h, cuerpo };
  };
  const logo = await fetch(`${window.DM.base}/assets/img/marca/logo-192.webp`).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }) : '')).catch(() => '');
  const datos = { titulo, pie: soloCubiertas ? 'Cotización de cubiertas' : '', rev: String.fromCharCode(64 + Math.min(26, Math.max(1, +version || 1))), fecha: new Date().toLocaleDateString('es-CL'), logo };
  const grano = granoPapel(), mats = materiales(modelo, cfg), d = despiece(modelo);
  const esp = modelo.espacio ? espacioPortal(modelo.espacio) : null, W = esp ? muros(esp) : [];
  const luz = (esp?.muros || []).concat(esp?.tramos || []).findIndex((q) => q?.sol);
  const sol = solAjustado(W[luz] ? solDeMuro(W[luz].n) : SOL);
  const muebles = modelo.modulos.filter((m) => !m.artefacto);
  const codigo = (m) => muebles.indexOf(m) + 1, cod = (m) => `M${codigo(m)}`;
  const nombreMat = (id) => {
    const k = String(id === 'frente' ? modelo.frente : id);
    if (k.startsWith('cholguan:')) return `Cholguán ${(window.MELAMINAS || []).find((x) => x.id === k.slice(9))?.nombre || k.slice(9)}`;
    if (k.startsWith('pino')) return 'Pino 1x4';
    return (window.MELAMINAS || []).find((x) => x.id === k)?.nombre || k || 'Melamina frente';
  };
  const grs = grupos(modelo, W, codigo);

  // escena completa (muros con su canto, muebles, cubiertas) y los objetos del piso (refrigerador…)
  const proyecto = { ...modelo, espacio: esp, objetos: modelo.objetos || [] };
  const crudas = carasDe(proyecto, { capas: { cantoMuro: true }, mats, fabricacion: true });
  for (const w of W) { // las puntas de cada muro, para que se vea su espesor en la isométrica
    if (w.oculto) continue;
    const g = w.espesor || 15, u = [(w.b[0] - w.a[0]) / w.largo, (w.b[1] - w.a[1]) / w.largo];
    for (const [pt, s_] of [[w.a, -1], [w.b, 1]]) crudas.push(caraPlana([pt[0], 0, pt[1]], [-w.n[0], 0, -w.n[1]], [0, -1, 0], g, w.alto, [u[0] * s_, 0, u[1] * s_], `muro|${w.i}|punta`, colorPlano(mats.muro || '#a9a69e')));
  }
  const piso = crudas.find((q) => q.piso);
  if (piso) piso.pts.forEach((a, i) => { // canto de la losa del piso
    const b = piso.pts[(i + 1) % piso.pts.length], l = Math.hypot(b[0] - a[0], b[2] - a[2]), c = piso.pts.reduce((t, q) => [t[0] + q[0] / piso.pts.length, 0, t[2] + q[2] / piso.pts.length], [0, 0, 0]);
    if (l < 1) return;
    const e = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], fuera = (a[0] - c[0]) * e[2] - (a[2] - c[2]) * e[0] > 0 ? [e[2], 0, -e[0]] : [-e[2], 0, e[0]];
    crudas.push(caraPlana(a, e, [0, 1, 0], l, 4, fuera, 'suelo|canto', piso.color));
  });
  const todo = sombrearCaras(crudas, sol);
  // en isométrica, solo los muros que se ven por dentro (si no, el canto de los de adelante cruza el dibujo)
  const visibles = (caras, V) => caras.filter((q) => { const m = q.ref.match(/^muro\|(\d+)/); if (!m) return true; const w = W[+m[1]]; return !w || w.n[0] * V.t[0] + w.n[1] * V.t[2] > .05; });
  const deMueble = (f, ids) => ids.has(f.ref.split('|')[0]);
  const alto = (m) => (+m.elevacion || 0) >= AEREO;
  const aereos = new Set(muebles.filter(alto).map((m) => m.id));
  const abajo = todo.filter((f) => !aereos.has(f.ref.split('|')[0]) && !/\|punta$|^suelo\|canto/.test(f.ref));
  const poli = (pts, X, Y, dash = '1.1 .8', color = '#261c12') => `<polygon points="${pts.map(([x, z]) => `${n(X(x))},${n(Y(z))}`).join(' ')}" fill="none" stroke="${color}" stroke-width=".22" stroke-dasharray="${dash}"/>`;

  // lavaplatos y encimeras dibujados con línea sobre la cubierta (como en la muestra)
  function artefactosPlanta(X, Y) {
    let s = '';
    for (const m of muebles) {
      if (m.tipo === 'esquinero') continue;
      for (const a of artefactosDe(m)) {
        const pt = (lx, lz) => { const [dx, dz] = girar(lx, lz, +m.rotacion || 0); return [X(+m.x + dx), Y(+m.z + dz)]; };
        const poligono = (x0, x1, z0, z1) => `<polygon points="${[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => pt(x, z).map(n).join(',')).join(' ')}" fill="none" stroke="${TINTA}" stroke-width=".25" stroke-linejoin="round"/>`;
        s += poligono(a.x0, a.x1, a.z0, a.z1);
        const def = ARTEFACTOS[a.tipo];
        if (def?.cubas) for (const c of caladosLavaplatos(a, def)) s += poligono(a.x0 + c.x0, a.x0 + c.x1, a.z0 + c.z0, a.z0 + c.z1);
        else if (def?.agujero) { // agujero de la manguera: redondo, con su medida
          const h = agujeroDe(a, def), [x, y] = pt(a.x0 + h.cx, a.z0 + h.cz), [x2, y2] = pt(a.x0 + h.cx + h.diametro / 2, a.z0 + h.cz);
          s += circ(x, y, Math.hypot(x2 - x, y2 - y), 'none', ROJO, .3) + txt(x, y - Math.hypot(x2 - x, y2 - y) - 1.4, `Ø ${cm(h.diametro)}`, 2, { ancla: 'middle', color: ROJO, mono: true });
        } else { // quemadores
          const fx = (a.x1 - a.x0) / 4, fz = (a.z1 - a.z0) / 4, radio = Math.min(fx, fz) * .7;
          for (const i of [1, 3]) for (const j of [1, 3]) { const [x, y] = pt(a.x0 + fx * i, a.z0 + fz * j), [x2, y2] = pt(a.x0 + fx * i + radio, a.z0 + fz * j); s += circ(x, y, Math.hypot(x2 - x, y2 - y), 'none', TINTA, .22); }
        }
      }
    }
    return s;
  }

  // planta del proyecto dentro de una caja (mm); devuelve también cómo pasar de cm a la hoja
  function plantaProyecto(x, y, w, h) {
    const V = VISTAS.planta([0, 0, 1]), M = medir(abajo, V), e = escala(M.x1 - M.x0, M.y1 - M.y0, w, h), k = 10 / e;
    const ox = x + (w - (M.x1 - M.x0) * k) / 2 - M.x0 * k, oy = y + (h - (M.y1 - M.y0) * k) / 2 - M.y0 * k;
    const P = pintar(abajo, V, k, ox, oy);
    let s = P.svg + artefactosPlanta(P.X, P.Y);
    for (const m of muebles.filter(alto)) s += poli(huella(m), P.X, P.Y);
    return { s, X: P.X, Y: P.Y, M, k, e };
  }

  const cosas = (modelo.objetos || []).filter((o) => (+o.elevacion || 0) < 5 && +o.alto > 40).map((o) => ({
    ...o, cod: o.tipo?.startsWith('refri') ? 'FR' : String(o.nombre || o.tipo || 'OB').slice(0, 2).toUpperCase(),
    h: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [dx, dz] = girar(i * o.ancho / 2, j * o.fondo / 2, +o.rotacion || 0); return [o.x + dx, o.z + dz]; }),
  }));
  // lo que ocupa cada cosa a lo largo de un muro
  const tramo = (h, r) => { const v = h.map(([x, z]) => aLoLargo(r, x, z)); return [Math.min(...v), Math.max(...v)]; };
  const enMuro = (g) => cosas.filter((o) => Math.abs(Math.min(...o.h.map(([x, z]) => aLoLargo(g.f, x, z))) - g.fondo) < 30);
  const muroDe = (id) => grs.find((g) => g.ids.has(id))?.titulo || '';
  const paginas = [];
  // 1. Planta general
  {
    const P = plantaProyecto(40, 50, 170, 125);
    let s = P.s;
    for (const g of grs) {
      const r = lateral(g.f), mods = g.mods.filter((m) => !m.anexo && !alto(m)), objs = enMuro(g);
      const iv = [...mods.map((m) => tramo(huella(m), r)), ...objs.map((o) => tramo(o.h, r))];
      if (!iv.length) continue;
      const cortes = unicos(iv.flat()), borde = g.fondo - (g.muro?.espesor || 10);
      const pt = (u, v) => [P.X(r[0] * u + g.f[0] * v), P.Y(r[2] * u + g.f[2] * v)];
      const linea = (a, b, d, t) => { // cota paralela al muro, a d mm por fuera de él
        const v = borde - d / P.k, p = pt(a, v), q = pt(b, v), ref = pt(a, borde);
        return Math.abs(p[1] - q[1]) < .1 ? cotaH(Math.min(p[0], q[0]), Math.max(p[0], q[0]), p[1], t, ref[1]) : cotaV(Math.min(p[1], q[1]), Math.max(p[1], q[1]), p[0], t, ref[0]);
      };
      if (cortes.length > 2) cortes.slice(1).forEach((b, i) => { if (b - cortes[i] > 1.5) s += linea(cortes[i], b, 6, cm(b - cortes[i])); });
      if (cortes.length > 1) s += linea(cortes[0], cortes[cortes.length - 1], 13, `${cm(cortes[cortes.length - 1] - cortes[0])} · ${g.titulo.toUpperCase()}`);
      if (mods.length && !g.isla) { // marca de vista, delante de lo más ancho del muro
        const medio = (cortes[0] + cortes[cortes.length - 1]) / 2, delante = Math.max(...mods.flatMap((m) => huella(m).map(([x, z]) => aLoLargo(g.f, x, z))));
        s += marcaVista(...pt(medio, delante + 45), g.nombre.slice(0, 1).toUpperCase(), -g.f[0], -g.f[2]);
      }
    }
    for (const m of muebles) {
      if (alto(m)) continue;
      const h = huella(m), c = [0, 1].map((i) => h.reduce((a, p) => a + p[i], 0) / h.length);
      s += globo(P.X(c[0]), P.Y(c[1]), cod(m));
    }
    for (const o of cosas) s += globo(P.X(o.x), P.Y(o.z), o.cod);
    s = cierra('planta', 'Planta', s, { ...P, caras: abajo, V: VISTAS.planta([0, 0, 1]) });
    const claves = [['#a9a69e', 'Muro'], ['#948d83', 'Cubierta'], ...[...new Set(cosas.map((o) => o.nombre || o.tipo))].slice(0, 2).map((t) => ['#b9bcbd', t])];
    const alt = 12 + (claves.length + 2) * 9;
    s += rc(226, 175 - alt, 57, alt, .25) + rotulo(230, 182 - alt, 'SIMBOLOGÍA');
    claves.forEach(([c, t], i) => { const y = 187 - alt + i * 9; s += rc(231, y, 9, 5, .2, c) + txt(244, y + 4, t.slice(0, 22), 2.5); });
    const ya = 187 - alt + claves.length * 9;
    s += rc(231, ya, 9, 5, .18, 'none', GRIS, '1.4 1') + txt(244, ya + 4, 'Aéreo (arriba)', 2.5) + globo(235.5, ya + 11.5, 'M1') + txt(244, ya + 12.5, 'Mueble', 2.5);
    cierra('simbologia', 'Simbología', s);
    paginas.push(pagina('planta', { titulo: 'Planta general', escala: `1:${cm(P.e)}`, subt: 'Sombra del mismo sol del 3D; los aéreos van en línea segmentada' }));
  }
  // 2. Cubiertas: piezas, cortes (90° o 45°), materiales y los colores que el cliente dejó para cotizar
  {
    const { piezas, cortes } = cortesCubierta(modelo, d, { cfg, seleccion });
    if (piezas.length) {
      const V = VISTAS.planta([0, 0, 1]), M = medir(abajo, V), e = escala(M.x1 - M.x0, M.y1 - M.y0, 156, 118), k = 10 / e;
      const ox = 22 + (156 - (M.x1 - M.x0) * k) / 2 - M.x0 * k, oy = 42 + (118 - (M.y1 - M.y0) * k) / 2 - M.y0 * k;
      const P = pintar(abajo.filter((f) => /^muro\||^suelo/.test(f.ref)), V, k, ox, oy);
      let s = P.svg + svgPiezas(piezas, P.X, P.Y, { relleno: () => '#b6afa3', borde: TINTA, grosor: .25 }) + artefactosPlanta(P.X, P.Y);
      // cada cota se reconoce por sus 2 puntas (cm del plano); su medida se puede correr a lo largo de la línea (cubierta_cotas)
      const claveCota = (tipo, a, b) => `${tipo}:${[a, b].map((p) => p.map((v) => Math.round(v)).join(',')).sort().join('|')}`;
      // cada valor guardado es la posición a lo largo (0 a 1) o [posición, corrimiento hacia la cubierta]
      const guardada = (k_) => { const v = (modelo.cubierta_cotas || {})[k_]; return Array.isArray(v) ? v : [v, 0]; };
      const posCota = (k_) => { const f = +guardada(k_)[0]; return f > 0 && f < 1 ? f : .5; };
      const sueltaCota = (k_) => +guardada(k_)[1] || 0;
      const oculta = (k_) => (modelo.cubierta_cotas || {})[k_] === 'x'; // cota borrada con Supr en el estudio (dueño, 2026-12-29)
      for (const p of piezas) for (const q of p.lados) { // largo de cada lado, por fuera del muro
        const r = { rot: q.rot, v: q.v - 18 - 4 / k, s0: q.s0, s1: q.s1, ancho: q.ancho }, [c0, c1] = esquinas(r), [r0, r1] = esquinas({ ...r, v: q.v });
        const A = [P.X(c0[0]), P.Y(c0[1])], B = [P.X(c1[0]), P.Y(c1[1])], k_ = claveCota('l', r0, r1);
        if (oculta(k_)) continue;
        infoCota = JSON.stringify({ p: p.nombre, rot: q.rot, v: q.v, s0: q.s0, s1: q.s1, largo: q.largo });
        s += Math.abs(A[1] - B[1]) < .1 ? cotaH(Math.min(A[0], B[0]), Math.max(A[0], B[0]), A[1], cm(q.largo), P.Y(r0[1]), 2.4, posCota(k_), interactivo && k_, sueltaCota(k_)) : cotaV(Math.min(A[1], B[1]), Math.max(A[1], B[1]), A[0], cm(q.largo), P.X(r1[0]), 2.4, posCota(k_), interactivo && k_, sueltaCota(k_));
        infoCota = '';
      }
      // todas las cotas de cada pieza (dueño, 2026-12-14): cada lado de su contorno, por fuera de la pieza; el lado del muro ya
      // va arriba (por fuera del muro) y un lado que es corte contra otra pieza no se acota (lo mide la pieza de al lado)
      const enPieza = (q, p) => p.poligonos.some((pol) => dentro(q, pol));
      for (const p of piezas) for (const [a, b] of contorno(p.poligonos)) {
        const largo = Math.hypot(b[0] - a[0], b[1] - a[1]); if (largo < 1) continue;
        if (p.lados.some((q) => [a, b].every(([x, z]) => Math.abs(girar(x, z, -q.rot)[1] - q.v) < .8))) continue; // contra el muro
        const t = [(b[0] - a[0]) / largo, (b[1] - a[1]) / largo], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        let nr = [-t[1], t[0]];
        if (enPieza([m[0] + nr[0] * 1.5, m[1] + nr[1] * 1.5], p)) nr = [-nr[0], -nr[1]]; // hacia afuera de la pieza
        if (piezas.some((o) => o !== p && enPieza([m[0] + nr[0] * 1.5, m[1] + nr[1] * 1.5], o))) continue; // corte contra otra pieza
        const off = 6 / k, A = [P.X(a[0]), P.Y(a[1])], B = [P.X(b[0]), P.Y(b[1])];
        if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 3) continue;
        const A2 = [P.X(a[0] + nr[0] * off), P.Y(a[1] + nr[1] * off)], B2 = [P.X(b[0] + nr[0] * off), P.Y(b[1] + nr[1] * off)];
        const k_ = claveCota('p', a, b), f = posCota(k_), mv = interactivo && k_;
        if (oculta(k_)) continue;
        if (Math.abs(A2[1] - B2[1]) < .1) s += cotaH(Math.min(A2[0], B2[0]), Math.max(A2[0], B2[0]), A2[1], cm(largo), A[1], 2.4, f, mv, sueltaCota(k_));
        else if (Math.abs(A2[0] - B2[0]) < .1) s += cotaV(Math.min(A2[1], B2[1]), Math.max(A2[1], B2[1]), A2[0], cm(largo), A[0], 2.4, f, mv, sueltaCota(k_));
        else { const [P1, P2] = A2[0] <= B2[0] ? [A2, B2] : [B2, A2]; s += cotaMovil(txt(P1[0] + (P2[0] - P1[0]) * f, P1[1] + (P2[1] - P1[1]) * f, cm(largo), 2.4, { ancla: 'middle', color: ROJO, mono: true, halo: true }), mv, P1[0], P1[1], P2[0], P2[1], f); }
      }
      for (const c of cortes) {
        const a = [P.X(c.p0[0]), P.Y(c.p0[1])], b = [P.X(c.p1[0]), P.Y(c.p1[1])];
        // en el estudio, cada corte se puede elegir (un trazo ancho e invisible facilita tocarlo)
        const toque = interactivo ? `<line class="lam-toque" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="transparent" stroke-width="4"/>` : '';
        const abre = interactivo ? `<g class="lam-corte" data-corte="${esc(c.id)}" data-entre="${esc(c.entre.join(' '))}"${c.movible ? ` data-movible data-s="${c.s}" data-ini="${c.ini}" data-fin="${c.fin}"` : ''}${c.manual ? ' data-manual' : ''}${c.fijo ? ' data-fijo' : ''}${c.fusionado ? ' data-fus' : ''} data-desc="${esc(c.tipo === 'rincon' ? `Unión del rincón en ${c.grados}°` : c.tipo === 'material' ? 'Cambio de color' : c.tipo === 'modulo' ? 'Unión entre 2 muebles' : c.manual ? 'Corte agregado por el estudio' : 'Corte por el largo máximo del material')}">` : '';
        const cierra = interactivo ? `${toque}</g>` : '';
        if (c.fusionado) continue; // fusionadas son una sola cubierta: el corte antiguo no se dibuja
        const d_ = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [b[0] + (b[0] - a[0]) / d_ * 4, b[1] + (b[1] - a[1]) / d_ * 4];
        const en = c.tipo === 'rincon' ? [(a[0] + b[0]) / 2 - 3, (a[1] + b[1]) / 2 + 4] : t; // el del rincón, bajo la diagonal
        s += abre + ln(a[0], a[1], b[0], b[1], .7, ROJO) + txt(en[0], en[1] + 1, `${c.grados}°`, 2.8, { ancla: 'middle', color: ROJO, peso: 700 }) + cierra;
      }
      for (const p of piezas) { const [x, z] = centroDe(p); s += globo(P.X(x), P.Y(z), p.nombre); }

      // los colores a cotizar, como esferas (la marmolería los ve); sin favoritos, los que lleva el modelo
      const lista = cfg?.cubiertas || [], porId = (id) => lista.find((c) => slugCub(c.nombre) === id);
      const favs = (seleccion?.cubiertas_cotizar || []).map(porId).filter(Boolean).slice(0, 3);
      const delEstudio = (coloresEstudio || []).map(porId).filter(Boolean); // los que agrega el estudio (sin límite)
      const colores = [...new Set([...(favs.length ? favs : [...new Set(piezas.map((p) => p.color.color).filter(Boolean))].slice(0, 3)), ...delEstudio])];
      const material = (c) => (cfg?.cubiertas_materiales || []).find((x) => x.id === c?.material);
      const fotos = new Map(await Promise.all([...new Set([...colores, ...piezas.map((p) => p.color.color)].filter((c) => c?.imagen))].map(async (c) => [c,
        await fetch(`${window.DM.base}/${String(c.imagen).replace(/^\//, '')}`).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }) : '')).catch(() => '')])));
      let nEsf = 0;
      const esfera = (x, y, r, c) => {
        const id = `esf${nEsf++}`;
        return `<defs><clipPath id="${id}c"><circle cx="${n(x)}" cy="${n(y)}" r="${r}"/></clipPath><radialGradient id="${id}g" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>`
          + circ(x, y, r, c?.color || '#cfc9bc', 'none', 0) + (fotos.get(c) ? `<image href="${fotos.get(c)}" x="${n(x - r)}" y="${n(y - r)}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}c)"/>` : '') + circ(x, y, r, `url(#${id}g)`, TINTA, .15);
      };
      const datosColor = (c) => [c?.codigo, c?.terminacion].filter(Boolean).join(' · ');
      // piedra sinterizada (dueño, 2026-12-29): lleva tira frontal de 4 cm (regrueso) y respaldo de 6 cm junto al muro; sus largos salen de la hoja
      const TIRA = 4, RESPALDO = 6, sinter = (c) => /sinteriz/i.test(material(c)?.nombre || '');
      const tirasDe = (p) => { if (!sinter(p.color.color)) return null; const l = Math.round(p.lados.reduce((t, q) => t + q.largo, 0) * 10) / 10; return { tira: l, respaldo: l }; };

      // Colores a cotizar por categoría (dueño, 2026-12-14): cada material (granito, mármol…) es una fila con sus colores, en el
      // lado derecho; el estudio agrega categorías («+ Agregar categoría») y colores dentro de cada una (la esfera «+»)
      const x0 = 192, X1 = 286, idMat = (c) => c?.material || '';
      const grupos = [];
      const grupo = (mid) => grupos.find((g) => g.mid === mid) || (grupos.push({ mid, mat: (cfg?.cubiertas_materiales || []).find((x) => x.id === mid) || null, colores: [] }), grupos[grupos.length - 1]);
      for (const c of colores) grupo(idMat(c)).colores.push(c);
      for (const mid of categoriasEstudio || []) if (mid) grupo(String(mid));
      // medidas de cada fila: con pocas filas, esferas más grandes
      const R = grupos.length <= 2 ? { r: 5.5, lineas: 2 } : grupos.length <= 4 ? { r: 4.5, lineas: 2 } : { r: 3.6, lineas: 1 };
      const dx = R.r * 2 + 6.5, porFila = Math.max(1, Math.floor((X1 - x0 + 2) / dx));
      // nombre completo (dueño, 2026-12-14: «Granito Blanco …» salía 2 veces cortado): se parte en líneas bajo la esfera
      const anchoLinea = Math.max(8, Math.floor(dx / 1.05));
      const partir = (t) => String(t || '').split(/\s+/).filter(Boolean).reduce((ls, w) => { const u = ls[ls.length - 1]; if (u && (u + ' ' + w).length <= anchoLinea) ls[ls.length - 1] = u + ' ' + w; else ls.push(w); return ls; }, []);
      const lineasDe = (c) => [...partir(c?.nombre).map((t) => [t, 1]), ...(R.lineas > 1 && datosColor(c) ? [[datosColor(c), 0]] : [])];
      const altoTexto = (g) => Math.max(1, ...g.colores.map((c) => lineasDe(c).length)) * 2.8;
      const altoFila = (g) => { const k = g.colores.length + (interactivo ? 1 : 0); return 6.2 + Math.max(1, Math.ceil(k / porFila)) * (R.r * 2 + 3.6 + altoTexto(g)); };
      const altoColores = 8 + grupos.reduce((t, g) => t + altoFila(g), 0) + (interactivo ? 8 : 0) + (!grupos.length && !interactivo ? 6 : 0);
      const yCol = Math.max(70, 181 - altoColores);
      s = cierra('planta', 'Planta de cubiertas', s, { ...P, k, puntos: piezas.flatMap((p) => [...p.poligonos, ...p.huecos].flat()).map(([x, z]) => [x, z]) });
      s += rotulo(x0, 30, 'PIEZAS') + ln(x0, 33, X1, 33, .4);
      let y = 39;
      const avisos = cortes.filter((x) => x.aviso).slice(0, 3), rinc = cortes.filter((c) => c.tipo === 'rincon' && !c.fusionado);
      const libre = yCol - 9 - y - avisos.length * 3.4 - (rinc.length ? 5 : 0), paso = libre >= piezas.length * 10.2 ? 10.2 : libre >= piezas.length * 8.4 ? 8.4 : 4.4;
      const enLista = piezas.slice(0, Math.max(1, Math.floor(libre / paso)));
      for (const p of enLista) {
        s += txt(x0, y, p.nombre, 2.6, { peso: 700 }) + txt(x0 + 9, y, `${p.medida} cm${p.enL ? ' (en L)' : ''}`, 2.4, { mono: true });
        if (paso > 5) s += txt(x0 + 9, y + 3.6, String(p.color.color?.nombre || 'Color por elegir'), 2.2, { color: GRIS });
        const tr = tirasDe(p); if (tr && paso > 5) s += txt(x0 + 9, y + 6.6, `tira ${TIRA} × ${cm(tr.tira)} · respaldo ${RESPALDO} × ${cm(tr.respaldo)}`, 2, { color: GRIS, mono: true });
        y += paso;
      }
      if (enLista.length < piezas.length) { s += txt(x0, y, `+ ${piezas.length - enLista.length} piezas más (ver pieza por pieza)`, 2.1, { color: GRIS }); y += 3.6; }
      for (const c of avisos) { s += txt(x0, y, `Corte ${c.entre.join(' / ')}: ${c.aviso}`, 2.2, { color: ROJO }); y += 3.4; }
      if (rinc.length) s += txt(x0, Math.max(y + 1, yCol - 6), `Rincón en ${[...new Set(rinc.map((c) => `${c.grados}°`))].join(' y ')}`, 2.4, { peso: 700 });
      s = cierra('piezas', 'Lista de piezas', s);
      s += rotulo(x0, yCol, 'COLORES A COTIZAR') + ln(x0, yCol + 2, X1, yCol + 2, .25, GRIS);
      let yg = yCol + 7;
      const mas = (cx, cy, r, attrs, etiqueta) => { const m = Math.max(1.4, r * .38);
        return `<g class="no-print lam-mas" ${attrs} role="button" aria-label="${esc(etiqueta)}">${circ(cx, cy, r, '#a7a39b', GRIS, .2)}<circle cx="${n(cx - r * .3)}" cy="${n(cy - r * .35)}" r="${n(r * .55)}" fill="#fff" opacity=".25"/>`
          + ln(cx - m, cy, cx + m, cy, Math.max(.45, r * .12), '#f1eee7') + ln(cx, cy - m, cx, cy + m, Math.max(.45, r * .12), '#f1eee7') + '</g>'; };
      for (const g of grupos) {
        const titulo = g.mat ? `${g.mat.nombre}${g.mat.fabricante ? ` · ${g.mat.fabricante}` : ''}` : 'Otros';
        const tTit = Math.min(2.1, (X1 - x0 - 13) / (String(titulo).length * .82)); // el nombre del material entero: se achica si es largo
        s += txt(x0, yg, String(titulo).toUpperCase(), tTit, { peso: 700, color: TINTA, esp: tTit > 1.9 ? .3 : .1 }) + txt(X1, yg, `${g.colores.length} color${g.colores.length === 1 ? '' : 'es'}`, 1.9, { ancla: 'end', color: GRIS });
        if (interactivo && (categoriasEstudio || []).includes(g.mid) && !g.colores.some((c) => !delEstudio.includes(c) || favs.includes(c))) // categoría propia del estudio: se puede quitar
          s += `<g class="no-print lam-quitar" data-quitar-cat="${esc(g.mid)}" role="button" aria-label="Quitar la categoría ${esc(titulo)}">${txt(X1 - 14, yg, 'Quitar', 1.9, { ancla: 'end', color: ROJO, peso: 700 })}</g>`;
        const lugar = (i) => [x0 + R.r + (i % porFila) * dx, yg + 3 + R.r + Math.floor(i / porFila) * (R.r * 2 + 3.6 + altoTexto(g))];
        g.colores.forEach((c, i) => {
          const [cx, cy] = lugar(i);
          s += interactivo ? `<g data-color-id="${esc(slugCub(c.nombre))}">${esfera(cx, cy, R.r, c)}</g>` : esfera(cx, cy, R.r, c);
          lineasDe(c).forEach(([t, esNombre], j) => { s += txt(cx, cy + R.r + 3.2 + j * 2.8, t, esNombre ? 1.9 : 1.7, { ancla: 'middle', color: esNombre ? TINTA : GRIS, peso: esNombre ? 700 : 400 }); });
          if (interactivo && delEstudio.includes(c) && !favs.includes(c)) { // el estudio puede quitar los que agregó
            const qx = cx + R.r * .75, qy = cy - R.r * .75;
            s += `<g class="no-print lam-quitar" data-quitar-color="${esc(slugCub(c.nombre))}" role="button" aria-label="Quitar ${esc(c.nombre)}">${circ(qx, qy, 1.6, '#f1eee7', ROJO, .3)}${txt(qx, qy + .8, '×', 2.4, { ancla: 'middle', color: ROJO, peso: 700 })}</g>`;
          }
        });
        if (interactivo) { const [cx, cy] = lugar(g.colores.length); s += mas(cx, cy, R.r, `data-mas-color data-material="${esc(g.mid)}"`, `Agregar color de ${titulo}`) + `<g class="no-print">${txt(cx, cy + R.r + 3.2, 'Agregar', 1.8, { ancla: 'middle', color: GRIS })}</g>`; }
        yg += altoFila(g);
      }
      if (interactivo) { // nueva categoría (material) para cotizar
        s += `<g class="no-print lam-mas" data-mas-categoria role="button" aria-label="Agregar categoría de cubierta"><rect x="${x0}" y="${n(yg - 3)}" width="44" height="6" rx="3" fill="#a7a39b"/>${txt(x0 + 22, yg + 1, '+ Agregar categoría', 2.2, { ancla: 'middle', color: '#f1eee7', peso: 700 })}</g>`;
      }
      if (!grupos.length && !interactivo) s += txt(x0, yCol + 7, 'Color por elegir', 2.4, { color: GRIS });
      s = cierra('colores', 'Colores a cotizar', s);
      s += txt(14, 182, 'Medidas del modelo: cada tira se pide con 1 cm de más en cada extremo. Rectificar en terreno.', 2.2, { color: GRIS });
      cierra('nota', 'Nota al pie', s);
      paginas.push(pagina('cubiertas', { titulo: 'Cubiertas', escala: `1:${cm(e)}`, subt: 'En rojo, los cortes', cubierta: true, editar: interactivo }));

      // cada pieza aparte, vista desde arriba, con el muro arriba: todos sus lados, los cortes y los calados
      const formas = piezas.map((p) => {
        const rot = p.lados[0].rot, L = (q) => girar(q[0], q[1], -rot);
        const polis = p.poligonos.map((pol) => pol.map(L)), huecos = p.huecos.map((h) => Object.assign(h.map(L), { cuba: h.cuba, nombre: h.nombre }));
        const xs = polis.flat().map((q) => q[0]), ys = polis.flat().map((q) => q[1]);
        return { p, L, polis, huecos, x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      });
      const hojas = []; // 2 piezas rectas por hoja; una en L (o muy ancha de fondo) va sola
      for (const f of formas) {
        const alta = f.h > f.w * .42, u = hojas[hojas.length - 1];
        if (!alta && u && !u.alta && u.fs.length < 2) u.fs.push(f); else hojas.push({ alta, fs: [f] });
      }
      hojas.forEach((h, nh) => {
        let s = '';
        const escalas = [];
        h.fs.forEach((f, i) => {
          const alto = h.alta ? 152 : 76, arriba = 28 + i * 78, e = escala(f.w, f.h, 150, alto - 36), k = 10 / e; escalas.push(e);
          const ox = 26 + (158 - f.w * k) / 2 - f.x0 * k, oy = arriba + 15 + (alto - 36 - f.h * k) / 2 - f.y0 * k;
          const X = (x) => ox + x * k, Y = (y) => oy + y * k, pts = (pol) => pol.map(([x, y]) => `${n(X(x))},${n(Y(y))}`).join(' ');
          s += globo(16, arriba + 4, f.p.nombre) + txt(22, arriba + 5, `Escala 1:${cm(e)} · el muro queda arriba`, 2.2, { color: GRIS });
          const lados = contorno(f.polis);
          s += f.polis.map((pol) => `<polygon points="${pts(pol)}" fill="#b6afa3" stroke="#b6afa3" stroke-width=".25"/>`).join('');
          for (const [a, b] of lados) {
            const A = [X(a[0]), Y(a[1])], B = [X(b[0]), Y(b[1])], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l;
            const largo = cm(Math.hypot(b[0] - a[0], b[1] - a[1]));
            s += ln(A[0], A[1], B[0], B[1], .3);
            if (Math.abs(dy) < .1) s += cotaH(Math.min(A[0], B[0]), Math.max(A[0], B[0]), A[1] + ny * 6, largo, A[1]);
            else if (Math.abs(dx) < .1) s += cotaV(Math.min(A[1], B[1]), Math.max(A[1], B[1]), A[0] + nx * 6, largo, A[0]);
            else s += txt((A[0] + B[0]) / 2 + nx * 5, (A[1] + B[1]) / 2 + ny * 5, largo, 2.4, { ancla: 'middle', color: ROJO, mono: true, halo: true });
          }
          for (const c of cortes.filter((c) => !c.fusionado && c.entre.includes(f.p.nombre))) { // solo el tramo que se corta
            const [A, B] = [c.p0, c.p1].map(f.L).map(([x, y]) => [X(x), Y(y)]), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
            const dif = [m[0] - X(f.x0 + f.w / 2), m[1] - Y(f.y0 + f.h / 2)];
            s += ln(A[0], A[1], B[0], B[1], .7, ROJO);
            const en = Math.abs(A[0] - B[0]) < .1 ? [m[0] + Math.sign(dif[0]) * 15, m[1]] // canto vertical: el rótulo va por fuera
              : Math.abs(A[1] - B[1]) < .1 ? [m[0], m[1] - Math.sign(dif[1]) * 5] : [m[0] - Math.sign(dif[0]) * 8, m[1] - 3]; // si no, dentro de la pieza
            s += txt(en[0], en[1] + 1, `corte ${c.grados}°`, 2.4, { ancla: 'middle', color: ROJO, peso: 700, halo: true });
          }
          // calados: su tamaño y la distancia a la punta izquierda y al muro
          const hasta = (x, y, eje) => Math.max(...lados.filter(([a, b]) => (eje ? Math.abs(a[1] - b[1]) < .1 && x >= Math.min(a[0], b[0]) - .5 && x <= Math.max(a[0], b[0]) + .5 && a[1] <= y : Math.abs(a[0] - b[0]) < .1 && y >= Math.min(a[1], b[1]) - .5 && y <= Math.max(a[1], b[1]) + .5 && a[0] <= x)).map(([a]) => a[eje ? 1 : 0]), eje ? f.y0 : f.x0);
          const abajo_ = Y(f.y0 + f.h); // las distancias a la punta van bajo la pieza, una por fila
          let fila = 0;
          for (const q of [...f.huecos].sort((m, o) => Math.min(...m.map((v) => v[0])) - Math.min(...o.map((v) => v[0])))) {
            const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d_ = Math.max(...ys);
            const mx = (a + b) / 2, my = (c + d_) / 2, izq = hasta(a, my, 0), muro = hasta(mx, c, 1);
            s += rc(X(a), Y(c), (b - a) * k, (d_ - c) * k, .35, q.cuba ? '#f1eee7' : 'none', TINTA, q.cuba ? '' : '1.4 1');
            s += txt(X(mx), Y(my) + (q.cuba ? .8 : -.6), q.cuba ? `${cm(b - a)} × ${cm(d_ - c)}` : `${q.nombre.slice(0, 22)}`, 2.1, { ancla: 'middle', mono: q.cuba });
            if (!q.cuba) s += txt(X(mx), Y(my) + 2.4, 'calado según el equipo', 1.8, { ancla: 'middle', color: GRIS });
            if (a - izq > 1) s += cotaH(X(izq), X(a), abajo_ + 11 + fila++ * 4.5, cm(a - izq), Y(d_), 2);
            if (c - muro > 1) s += cotaV(Y(muro), Y(c), X(b) - 3, cm(c - muro), null, 2);
          }
          s = cierra(`dibujo-${f.p.nombre}`, `Pieza ${f.p.nombre}`, s, { X, Y, k, puntos: [...f.polis, ...f.huecos].flat().map(([a, b]) => [a, b]) });
          // ficha de la pieza
          const col = f.p.color.color, x = 222, partes = f.p.rects.map((r) => r.p);
          s += esfera(x + 8, arriba + 12, 7, col);
          [[col?.nombre || 'Color por elegir', 2.5, 700], [datosColor(col), 2.1], [material(col)?.nombre, 2.1], [material(col)?.fabricante, 2.1]].filter(([t]) => t).forEach(([t, tam, peso], j) => { s += txt(x + 18, arriba + 8 + j * 3.6, String(t), Math.min(tam, 46 / (String(t).length * .55)), { peso: peso || 400, color: j ? GRIS : TINTA }); });
          let y = arriba + 28;
          const dato = (t, color = TINTA) => { s += txt(x, y, t, 2.3, { color }); y += 3.8; };
          dato(f.p.enL ? `Medida total: ${cm(f.w)} × ${cm(f.h)} cm (en L)` : `Medida: ${f.p.medida} cm`);
          dato(`Calados: ${f.huecos.length || 'ninguno'}`);
          { const tr = tirasDe(f.p); if (tr && !partes.some((q) => q.sin || q.respaldo)) { dato(`Tira frontal de ${TIRA} cm × ${cm(tr.tira)} cm (inglete a 45°)`); dato(`Respaldo de ${RESPALDO} cm × ${cm(tr.respaldo)} cm junto al muro`); } }
          if (partes.some((q) => q.sin)) dato(`Sinterizado: regrueso de ${cm(Math.max(...partes.filter((q) => q.sin).map((q) => q.sin)))} cm, inglete a 45°; terciado de 15 mm con 12 mm menos de fondo`);
          if (partes.some((q) => q.respaldo)) dato(`Lleva respaldo de ${cm(Math.max(...partes.filter((q) => q.respaldo).map((q) => q.resp_alto || 10)))} cm junto al muro`);
          for (const c of cortes.filter((c) => !c.fusionado && c.entre.includes(f.p.nombre))) dato(`Corte ${c.grados}° contra ${c.entre.find((q) => q !== f.p.nombre) || ''}`, ROJO);
          if (f.p.aviso) dato(f.p.aviso, ROJO);
          s = cierra(`ficha-${f.p.nombre}`, `Ficha de ${f.p.nombre}`, s);
          if (!h.alta && i === 0 && h.fs.length > 1) s += ln(12, arriba + 77, 285, arriba + 77, .15, GRIS);
        });
        s += txt(14, 182, 'Medidas en cm, del modelo. Calados medidos desde la punta izquierda y desde el muro. Rectificar en terreno.', 2.2, { color: GRIS });
        cierra('nota', 'Nota al pie', s);
        paginas.push(pagina(`cubiertas-piezas-${nh + 1}`, { titulo: `Cubiertas · pieza por pieza${hojas.length > 1 ? ` (${nh + 1} de ${hojas.length})` : ''}`, escala: new Set(escalas).size === 1 ? `1:${cm(escalas[0])}` : 'Indicada', subt: 'En rojo, los cortes', cubierta: true }));
      });
      // Hoja de bordes (dueño, 2026-12-29): todas las tiras frontales y los respaldos juntos, para mandarlos a cortar
      { const filas = [];
        for (const p of piezas) {
          const tr = tirasDe(p); if (!tr) continue;
          for (const [tipo, ancho, largo, nota] of [['Tira frontal', TIRA, tr.tira, 'inglete a 45° con la cubierta'], ['Respaldo', RESPALDO, tr.respaldo, 'junto al muro']]) {
            const k = Math.max(1, Math.ceil(largo / PLANCHA_SIN.largo - 1e-9));
            filas.push({ pieza: p.nombre, tipo, ancho, total: largo, largo: Math.round(largo / k * 10) / 10, k, nota, color: p.color.color?.nombre || 'Color por elegir' });
          }
        }
        filas.sort((a, b) => a.color.localeCompare(b.color) || (a.tipo === b.tipo ? 0 : a.tipo === 'Tira frontal' ? -1 : 1) || a.pieza.localeCompare(b.pieza, 'es', { numeric: true }));
        const PAG = 9, e = .8, nPag = Math.ceil(filas.length / PAG);
        for (let h = 0; h < nPag; h++) {
          let t = '', y = 34; const X0 = 14;
          for (const f of filas.slice(h * PAG, (h + 1) * PAG)) {
            t += txt(X0, y, `${f.pieza} · ${f.tipo}`, 2.6, { peso: 700 }) + txt(X0 + 52, y, `${f.ancho} × ${cm(f.largo)} cm${f.k > 1 ? `  ×  ${f.k} piezas (total ${cm(f.total)} cm)` : ''}`, 2.5, { mono: true }) + txt(X0 + 150, y, `${f.nota} · ${f.color}`, 2.1, { color: GRIS });
            t += rc(X0, y + 2, f.largo * e, f.ancho * e, .3, '#e3d3bb') + ln(X0, y + 2, X0, y + 2 + f.ancho * e, .5, ROJO);
            y += f.ancho * e + 10.5;
          }
          const tot = (tipo) => Math.round(filas.filter((f) => f.tipo === tipo).reduce((a, f) => a + f.total, 0) * 10) / 10;
          if (h === nPag - 1) t += txt(X0, 176, `Total: tiras frontales ${cm(tot('Tira frontal'))} cm lineales de ${TIRA} cm · respaldos ${cm(tot('Respaldo'))} cm lineales de ${RESPALDO} cm. Piedra sinterizada de 12 mm; plancha de ${PLANCHA_SIN.largo} × ${PLANCHA_SIN.ancho} cm. Rectificar en terreno.`, 2.2, { color: GRIS });
          cierra('bordes', 'Tiras y respaldos', t);
          paginas.push(pagina(`cubiertas-bordes-${h + 1}`, { titulo: `Cubiertas · bordes (tiras y respaldos)${nPag > 1 ? ` (${h + 1} de ${nPag})` : ''}`, escala: `1:${cm(1 / e)}`, subt: 'Todo junto para cortar', cubierta: true }));
        }
      }
    }
  }
  // Terciado estructural de 15 mm bajo el sinterizado (dueño, 2026-12-25): Imperial no lo corta; cada plancha de 120 × 240 con sus cortes por mueble
  { const t = optimizarTerciado(d); if (t) t.tableros.forEach((tb, i) => {
    const P = t.plancha, e = Math.min(270 / P.base, 135 / P.altura), X0 = 14, Y0 = 30, r = P.refilado / 2;
    let s = rc(X0, Y0, P.base * e, P.altura * e, .4, '#f4f1ea');
    for (const q of tb.piezas) {
      const x = X0 + (r + q.x) * e, y = Y0 + (r + q.y) * e, w = q.w * e, h = q.h * e;
      s += rc(x, y, w, h, .3, '#e3d3bb') + txt(x + w / 2, y + h / 2 - .5, String(q.nombre || '').slice(0, 28), Math.min(3, h / 3), { ancla: 'middle' }) + txt(x + w / 2, y + h / 2 + 3, `${Math.round(q.w)} × ${Math.round(q.h)} mm${q.girada ? ' (girada)' : ''}`, Math.min(2.4, h / 4), { ancla: 'middle', color: GRIS });
    }
    s += txt(X0, Y0 + P.altura * e + 7, `Plancha de terciado estructural 15 mm de ${P.altura / 10} × ${P.base / 10} cm (la compra entera; Imperial no la corta). Sierra ${P.sierra} mm, refilado ${P.refilado} mm. Aprovechamiento: ${Math.round(t.aprovechamiento * 100)} %.`, 2.2, { color: GRIS });
    cierra('plancha', 'Plancha de terciado', s, { X: (v) => X0 + v * 10 * e, Y: (v) => Y0 + v * 10 * e, k: 10 * e, puntos: [[0, 0], [P.base / 10, P.altura / 10], ...tb.piezas.flatMap((q) => [[(r + q.x) / 10, (r + q.y) / 10], [(r + q.x + q.w) / 10, (r + q.y + q.h) / 10]])] });
    paginas.push(pagina(`terciado-${i + 1}`, { titulo: `Cubiertas · terciado 15 mm, plancha ${i + 1} de ${t.planchas}`, escala: `1:${Math.round(10 / e) / 10}`, subt: 'Cortes del terciado por mueble', cubierta: true }));
  }); }
  const esFrente = (f) => /\|(f\|\d+\|\d+(\|h\d+)?|t\|[^|]+)$/.test(f.ref);
  // Vista que agrega el estudio (dueño, 2027-01-02). q = { tipo, de: 'todo' | 'muro:<nombre>' | id del mueble, pos (cm del corte),
  // esq (esquina de la isométrica), sin_frentes, abierto, cubierta, e (escala 1:e) }. Se dibuja con su esquina en (0, 0).
  salida.fuentes = { muros: grs.map((g) => ({ id: `muro:${g.nombre}`, nombre: g.titulo[0].toUpperCase() + g.titulo.slice(1) })), muebles: muebles.map((m) => ({ id: m.id, nombre: `${cod(m)} · ${m.nombre || m.tipo}` })) };
  salida.vista = (q) => {
    const m0 = muebles.find((m) => m.id === q.de), g = String(q.de).startsWith('muro:') ? grs.find((x) => `muro:${x.nombre}` === q.de) : null;
    if (q.de !== 'todo' && !m0 && !g) return null;
    const f = g ? g.f : [0, 0, 1], r = lateral(f), menos = f.map((c) => -c), iso = q.tipo === 'iso', planta = q.tipo === 'planta' || q.tipo === 'corte-h';
    let caras = todo;
    if (m0) {
      const m = { ...m0, x: 0, z: 0, rotacion: 0, elevacion: 0 }, con = q.cubierta !== false;
      caras = sombrearCaras(carasDe({ ...modelo, espacio: null, objetos: [], modulos: [m] }, { capas: { muros: false, cubierta: con }, mats, fabricacion: true, movido: !!q.abierto, abrir: { id: m.id, abiertos: q.abierto ? [m.id] : [], t: {} } }), solAjustado(SOL));
      if (!con) caras = caras.filter((c) => !c.ref.includes('|a|'));
    } else if (g) caras = todo.filter((c) => deMueble(c, g.ids) || (g.muro && (c.ref === `muro|${g.muro.i}` || c.ref.startsWith(`muro|${g.muro.i}|`))));
    if (q.sin_frentes) caras = caras.filter((c) => !esFrente(c));
    const esq = [[1, 1], [-1, 1], [-1, -1], [1, -1]][+q.esq || 0], V = iso ? VISTAS.iso(f.map((c, i) => c * esq[1] + r[i] * esq[0]))
      : planta ? VISTAS.planta(f) : q.tipo === 'abajo' ? { r, d: menos, t: [0, 1, 0] } : q.tipo === 'atras' ? VISTAS.frente(menos) : q.tipo === 'izq' || q.tipo === 'corte-v' ? VISTAS.lado(f) : q.tipo === 'der' ? VISTAS.lado(menos) : VISTAS.frente(f);
    if (q.tipo === 'planta' && q.de === 'todo') caras = abajo;
    else if (!planta) caras = visibles(caras, V);
    if (q.tipo === 'abajo') caras = caras.filter((c) => !c.muro);
    if (g && planta) caras = caras.filter((c) => !/\|punta$|^suelo/.test(c.ref));
    const propias = (cs) => cs.filter((c) => !c.muro && !c.ref.includes('|t|')), todas = propias(caras);
    if (!todas.length) return null;
    // el corte se mide desde la izquierda (vertical), desde el piso (horizontal) o desde atrás (de frente)
    const base = (eje) => Math.min(...todas.flatMap((c) => c.pts.map((p) => punto3(p, eje)))), pos = +q.pos || 0;
    const tajo = q.tipo === 'corte-v' ? [r, base(r) + pos] : q.tipo === 'corte-h' ? [[0, 1, 0], -pos] : q.tipo === 'corte-f' ? [menos, -(base(f) + pos)] : null;
    const vistas = tajo ? cortar(caras, ...tajo) : caras;
    if (!propias(vistas).length) return null;
    // la cubierta se dibuja 2 mm más ancha por lado para que no se note la junta: eso no es medida
    const M = medir(vistas, V), N = (() => { const pr = propias(vistas), T = medir(pr, V), sin = pr.filter((c) => !/\|cubierta/.test(c.ref)); if (!sin.length) return T; const S = medir(sin, V); return Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Math.abs(v - S[k]) < .3 ? S[k] : v])); })(), e = +q.e > 0 ? +q.e : escala(M.x1 - M.x0, M.y1 - M.y0, 95, 70), k = 10 / e;
    const P = pintar(vistas, V, k, 14 - M.x0 * k, 7 - M.y0 * k);
    let s = P.svg;
    if (tajo) for (const [a, b] of lineasCorte(caras, ...tajo)) { const A = P.punto(a), B = P.punto(b); s += ln(A[0], A[1], B[0], B[1], .55, '#241c14'); }
    if (!iso) s += cotaH(P.X(N.x0), P.X(N.x1), P.Y(M.y1) + 6, cm(N.x1 - N.x0), P.Y(N.y1)) + cotaV(P.Y(N.y0), P.Y(N.y1), P.X(M.x0) - 6, cm(N.y1 - N.y0), P.X(N.x0));
    const NOMBRES = { frente: 'Frente', atras: 'Atrás', izq: 'Costado izquierdo', der: 'Costado derecho', planta: 'Planta', abajo: 'Desde abajo', iso: 'Isométrica', 'corte-v': `Corte vertical a ${cm(pos)} cm`, 'corte-h': `Corte horizontal a ${cm(pos)} cm`, 'corte-f': `Corte de frente a ${cm(pos)} cm` };
    const nombre = `${NOMBRES[q.tipo] || 'Vista'} · ${m0 ? cod(m0) : g ? g.titulo : 'proyecto'}`;
    return { nombre, e, svg: rotulo(0, 3, (q.titulo || `${nombre}${iso ? '' : ` · 1:${cm(e)}`}`).toUpperCase()) + s, geo: geoDe({ ...P, k, caras: vistas, V, iso }) };
  };
  salida.blanca = (id, tit) => hoja('', { id, titulo: tit, subt: '', escala: '—' }, 1, 1, datos, grano);
  // solo las hojas de cubiertas: no hace falta dibujar lo que sigue (isométrica, fichas, piezas)
  if (soloCubiertas || parcial) {
    const ps = paginas.filter((p) => p.cubierta), hojas = ps.map((p, i) => hoja(p.cuerpo, p, i + 1, ps.length, datos, grano)).join('');
    return parcial ? hojas : documento(`Cubiertas · ${titulo}`, hojas, interactivo);
  }
  // hacia dónde se mira la isométrica: entre los frentes de los 2 muros principales
  const hacia = (() => {
    const a = grs[0]?.f || [0, 0, 1], b = grs.find((g) => Math.abs(g.f[0] * a[0] + g.f[2] * a[2]) < .3)?.f || lateral(a);
    return [a[0] + b[0], 0, a[2] + b[2]];
  })();
  function volumen(escena, x, y, w, h, hor) {
    const V = VISTAS.iso(hor), caras = visibles(escena, V), M = medir(caras, V), k = Math.min(w / (M.x1 - M.x0), h / (M.y1 - M.y0));
    return { ...pintar(caras, V, k, x + (w - (M.x1 - M.x0) * k) / 2 - M.x0 * k, y + (h - (M.y1 - M.y0) * k) / 2 - M.y0 * k), k, caras, V, iso: true };
  }
  // 2. Isométrica
  {
    const P = volumen(todo, 12, 26, 188, 154, hacia);
    let s = P.svg;
    for (const m of muebles) {
      const h = huella(m), px = (h[2][0] + h[3][0]) / 2, pz = (h[2][1] + h[3][1]) / 2;
      s += globo(...P.punto([px, -((+m.elevacion || 0) + +m.alto * .6), pz]), cod(m));
    }
    for (const o of cosas) s += globo(...P.punto([o.x, -o.alto * .6, o.z]), o.cod);
    s = cierra('volumen', 'Isométrica', s, P);
    const filas = [...muebles.map((m) => [cod(m), m.nombre || m.tipo, `${cm(m.ancho)} × ${cm(m.alto)} × ${cm(m.profundidad)}`, muroDe(m.id)]),
      ...cosas.map((o) => [o.cod, o.nombre || o.tipo, `${cm(o.ancho)} × ${cm(o.alto)} × ${cm(o.fondo)}`, grs.find((g) => enMuro(g).includes(o))?.titulo || ''])];
    const paso = Math.min(10.1, 140 / Math.max(1, filas.length));
    s += rc(204, 28, 78, 12 + paso * filas.length, .25) + rotulo(208, 35, 'MUEBLES');
    filas.forEach(([c, nombre, medida, muro], i) => {
      const y = 43 + i * paso;
      s += globo(211, y - .5, c) + txt(217, y - (paso > 7 ? .5 : -.5), String(nombre).slice(0, 30), 2.7) + (muro ? txt(278, y - .2, muro, 2.1, { ancla: 'end', color: GRIS }) : '');
      if (paso > 7) s += txt(217, y + 3.2, medida, 2.1, { color: GRIS, mono: true });
    });
    cierra('muebles', 'Lista de muebles', s);
    paginas.push(pagina('isometrica', { titulo: 'Isométrica del proyecto', escala: 's/e', subt: 'Con muros, para ubicar cada mueble en obra' }));
  }
  // 3. Recorrido de trabajo
  {
    const R = revisarRecorrido(modelo, window.REGLAS_COCINA);
    if (R.rutas.length || R.avisos.length) {
      const P = plantaProyecto(14, 28, 180, 150);
      let s = P.s;
      const corr = { desayuno: -1, almuerzo: 0, limpieza: 1 };
      for (const r of R.rutas) {
        const d_ = corr[r.id] || 0, col = RUTAS_COLOR[r.id] || '#141414';
        for (const t of r.tramos) s += `<polyline points="${t.map(([x, z]) => `${n(P.X(x) + d_)},${n(P.Y(z) + d_)}`).join(' ')}" fill="none" stroke="${col}" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"/>`;
        for (const [x, z] of r.paradas) s += circ(P.X(x), P.Y(z), 1.6, TINTA, '#f7f5f0', .45);
      }
      for (const m of muebles.filter((q) => !alto(q) && !q.anexo)) {
        const h = huella(m), c = [0, 1].map((i) => h.reduce((a, q) => a + q[i], 0) / h.length);
        s += globo(P.X(c[0]), P.Y(c[1]), cod(m));
      }
      s = cierra('planta', 'Planta con recorrido', s, { ...P, caras: abajo, V: VISTAS.planta([0, 0, 1]) });
      s += rotulo(205, 28, 'METROS CAMINADOS');
      if (!R.rutas.length) ['Para trazar las rutas el modelo', 'necesita lavaplatos, cocina o', 'encimera y refrigerador.'].forEach((t, i) => { s += txt(205, 34 + i * 3.6, t, 2.4, { color: GRIS }); });
      R.rutas.forEach((r, i) => { const y = 36 + i * 6.5; s += ln(206, y - 1, 218, y - 1, 1.2, RUTAS_COLOR[r.id] || '#141414') + txt(222, y, r.nombre, 2.8) + txt(283, y, `${(r.largo / 100).toFixed(1).replace('.', ',')} m`, 2.9, { ancla: 'end', peso: 700, mono: true }); });
      let y = 40 + Math.max(2, R.rutas.length) * 6.5;
      s = cierra('metros', 'Metros caminados', s);
      s += ln(205, y, 283, y, .2, GRIS) + rotulo(205, y + 8, 'PASO Y APERTURAS'); y += 15;
      for (const a of (R.avisos.length ? R.avisos : [{ nivel: 'info', texto: 'Sin choques ni pasos cortados.' }])) {
        const palabras = a.texto.split(' '), lineas = [''];
        for (const p of palabras) { if ((lineas[lineas.length - 1] + p).length > 48) lineas.push(''); lineas[lineas.length - 1] += `${p} `; }
        if (y + lineas.length * 3.6 > 180) { s += txt(205, y, '… y más en el editor', 2.4, { color: GRIS }); break; }
        s += circ(207, y - 1, 1.5, a.nivel === 'rojo' ? ROJO : 'none', a.nivel === 'info' ? GRIS : ROJO, .45);
        lineas.forEach((l, i) => { s += txt(211, y + i * 3.6, l.trim(), 2.4); });
        y += lineas.length * 3.6 + 2.4;
      }
      cierra('avisos', 'Paso y aperturas', s);
      paginas.push(pagina('recorrido', { titulo: 'Recorrido de trabajo', escala: `1:${cm(P.e)}`, subt: 'Cómo se usa la cocina y dónde falla' }));
    }
  }

  // líneas de apertura: el vértice apunta a las bisagras
  function aperturas(m, X, Y, u0) {
    let s = '';
    for (const c of celdas(m)) {
      if (c.tipo !== 'puerta' && c.tipo !== 'puerta_doble') continue;
      const f = c.fila < 1000 ? m.columnas?.[c.col]?.frentes?.[c.fila] : null, w = c.w / c.hojas;
      for (let i = 0; i < c.hojas; i++) {
        const a = u0 + c.x0 + i * w, b = a + w, ym = (c.y0 + c.y1) / 2, e = +m.elevacion || 0;
        const bis = f?.bisagra === 'arriba' || f?.bisagra === 'abajo' ? f.bisagra : c.hojas > 1 ? (i < c.hojas / 2 ? 'izq' : 'der') : f?.bisagra || (c.x0 + c.x1 < +m.ancho ? 'izq' : 'der');
        const pts = bis === 'arriba' || bis === 'abajo'
          ? [[a, bis === 'arriba' ? c.y0 : c.y1], [(a + b) / 2, bis === 'arriba' ? c.y1 : c.y0], [b, bis === 'arriba' ? c.y0 : c.y1]]
          : [[bis === 'izq' ? b : a, c.y1], [bis === 'izq' ? a : b, ym], [bis === 'izq' ? b : a, c.y0]];
        s += `<polyline points="${pts.map(([u, v]) => `${n(X(u))},${n(Y(e + v))}`).join(' ')}" fill="none" stroke="${TINTA}" stroke-width=".18" stroke-dasharray="1.6 1"/>`;
      }
    }
    return s;
  }
  const corte = (caras, f, c, k, ox, oy) => {
    const r = lateral(f), V = VISTAS.lado(f), P = pintar(cortar(caras, r, c), V, k, ox, oy);
    let s = P.svg;
    for (const [a, b] of lineasCorte(caras, r, c)) { const p = P.punto(a), q = P.punto(b); s += ln(p[0], p[1], q[0], q[1], .55, '#241c14'); }
    return s;
  };

  // 4. Ficha de cada muro
  for (const g of grs) {
    if (g.mods.length < 2) continue;
    const f = g.f, r = lateral(f), muroRef = g.muro ? `muro|${g.muro.i}` : null;
    const hasta = Math.max(...g.mods.flatMap((m) => huella(m).map(([x, z]) => aLoLargo(f, x, z)))) + 6;
    const caras = cortar(todo.filter((q) => deMueble(q, g.ids) || (muroRef && (q.ref === muroRef || q.ref.startsWith(`${muroRef}|`)))), f.map((c) => -c), -hasta);
    const propias = caras.filter((q) => !q.muro), M = medir(caras, VISTAS.frente(f)), e = escala(M.x1 - M.x0, M.y1 - M.y0, 106, 66), k = 10 / e;
    const iv = g.mods.filter((m) => !m.anexo).map((m) => { const v = huella(m).map(([x, z]) => aLoLargo(r, x, z)); return { m, a: Math.min(...v), b: Math.max(...v) }; });
    const u0 = Math.min(M.x0, ...iv.map((q) => q.a)), u1 = Math.max(M.x1, ...iv.map((q) => q.b));
    const bajos = iv.filter((q) => !alto(q.m)), altos = iv.filter((q) => alto(q.m));
    const hTot = Math.max(...g.mods.map((m) => (+m.elevacion || 0) + +m.alto));
    const cortesH = unicos([0, ...g.mods.flatMap((m) => [+m.elevacion || 0, (+m.elevacion || 0) + +m.alto, ...(alto(m) ? [] : [+m.zocalo || 0])])]);
    const ox = 28 - u0 * k, oy = 98, X = (u) => ox + u * k, Y = (v) => oy - v * k;
    const F = pintar(caras, VISTAS.frente(f), k, ox, oy);
    let s = rotulo(28, 28, 'FRENTE') + F.svg + ln(X(u0) - 2, oy, X(u1) + 2, oy, .5);
    for (const q of iv) s += aperturas(q.m, X, Y, q.a);
    for (const q of iv) s += globo(X((q.a + q.b) / 2), Y((+q.m.elevacion || 0) + +q.m.alto * .42), cod(q.m));
    if (bajos.length) s += cadenaH(unicos(bajos.flatMap((q) => [q.a, q.b])), X, oy + 6, oy) + cotaH(X(Math.min(...bajos.map((q) => q.a))), X(Math.max(...bajos.map((q) => q.b))), oy + 11, cm(Math.max(...bajos.map((q) => q.b)) - Math.min(...bajos.map((q) => q.a))));
    if (altos.length || bajos.length) s += cadenaH(unicos((altos.length ? altos : bajos).flatMap((q) => [q.a, q.b])), X, Y(hTot) - 2.5, Y(hTot));
    s += cadenaV(cortesH, Y, X(u0) - 6, X(u0)) + cotaV(Y(hTot), oy, X(u0) - 12, cm(hTot));
    s = cierra('frente', 'Frente', s, { X, Y: (v) => oy + v * k, k, caras, V: VISTAS.frente(f) });
    // corte por el mueble con lavaplatos o, si no, el primero de abajo
    const elegido = (bajos.find((q) => (q.m.artefactos || []).some((a) => String(a.tipo).startsWith('lavaplatos'))) || bajos[0] || iv[0]);
    const c = (elegido.a + elegido.b) / 2 + .3, Mc = medir(caras, VISTAS.lado(f)), ox2 = 152 - Mc.x0 * k;
    s += rotulo(148, 28, `CORTE POR ${cod(elegido.m)}`) + corte(caras, f, c, k, ox2, oy) + ln(ox2 + Mc.x0 * k - 3, oy, ox2 + Mc.x1 * k + 3, oy, .5);
    if (g.muro) { const am = Math.max(hTot, +g.muro.alto || 0); s += rc(ox2 + g.fondo * k - 1.8, oy - am * k, 1.8, am * k, 0, '#2b2318', 'none'); } // el muro, cortado
    const fe = huella(elegido.m).map(([x, z]) => aLoLargo(f, x, z)); s += cotaH(ox2 + Math.min(...fe) * k, ox2 + Math.max(...fe) * k, oy + 6, cm(Math.max(...fe) - Math.min(...fe)), oy);
    s += cadenaV(cortesH, Y, ox2 + Mc.x1 * k + 6, ox2 + Mc.x1 * k);
    s = cierra('corte', `Corte por ${cod(elegido.m)}`, s, { X: (u) => ox2 + u * k, Y: (v) => oy + v * k, k, caras: cortar(caras, r, c), V: VISTAS.lado(f) });
    { const vol = volumen(caras, 198, 31, 86, 80, [f[0] + r[0], 0, f[2] + r[2]]); cierra('volumen', 'Volumen', rotulo(198, 28, 'VOLUMEN') + vol.svg, vol); }
    s += rotulo(28, 117, 'SIN FRENTES') + pintar(caras.filter((q) => !esFrente(q)), VISTAS.frente(f), k, ox, 183).svg + ln(X(u0) - 2, 183, X(u1) + 2, 183, .5);
    s += cadenaV(cortesH, (v) => 183 - v * k, X(u0) - 6, X(u0));
    s = cierra('interior', 'Sin frentes', s, { X, Y: (v) => 183 + v * k, k, caras: caras.filter((q) => !esFrente(q)), V: VISTAS.frente(f) });
    const planta = caras.filter((q) => !q.piso && !aereos.has(q.ref.split('|')[0]) && !/\|punta$|^suelo/.test(q.ref)), V = VISTAS.planta(f);
    if (planta.length) {
      const Mp = medir(planta, V), P = pintar(planta, V, k, 150 - u0 * k, 128 - Mp.y0 * k);
      s += rotulo(148, 117, 'PLANTA') + P.svg;
      for (const q of altos) { const v = huella(q.m).map(([x, z]) => aLoLargo(f, x, z)); s += rc(P.X(q.a), P.Y(Math.min(...v)), (q.b - q.a) * k, (Math.max(...v) - Math.min(...v)) * k, .2, 'none', TINTA, '1.4 1'); }
      const yb = P.Y(Mp.y1) + 7;
      if (bajos.length) {
        const cs_ = unicos(bajos.flatMap((q) => [q.a, q.b]));
        s += cadenaH(cs_, P.X, yb, yb - 7) + cotaH(P.X(cs_[0]), P.X(cs_[cs_.length - 1]), yb + 6, cm(cs_[cs_.length - 1] - cs_[0]));
        const hondo = Math.max(...bajos.flatMap((q) => huella(q.m).map(([x, z]) => aLoLargo(f, x, z))));
        s += cotaV(P.Y(g.fondo), P.Y(hondo), P.X(u0) - 6, cm(hondo - g.fondo), P.X(u0));
      }
      s = cierra('planta', 'Planta', s, { ...P, k, caras: planta, V });
    }
    cierra('notas', 'Notas de terreno', rotulo(251, 117, 'NOTAS DE TERRENO') + notas(251, 121, 33, 60));
    paginas.push(pagina(`muro-${g.nombre}`, { titulo: `Ficha ${g.titulo}`, escala: `1:${cm(e)}`, subt: 'Línea segmentada = lo que queda detrás' }));
  }

  // 5. Ficha y piezas de cada mueble
  for (const orig of muebles) {
    const m = { ...orig, x: 0, z: 0, rotacion: 0, elevacion: 0 }, esquinero = m.tipo === 'esquinero';
    const solo = { ...modelo, espacio: null, objetos: [], modulos: [m] };
    const caras = sombrearCaras(carasDe(solo, { capas: { muros: false, cubierta: false }, mats, fabricacion: true, abrir: { id: m.id, abiertos: [], t: {} } }), solAjustado(SOL))
      .filter((q) => !q.ref.includes('|a|'));
    if (!caras.length) continue;
    const f = [0, 0, 1], Mf = medir(caras, VISTAS.frente(f)), Ml = medir(caras, VISTAS.lado(f));
    const ancho = Mf.x1 - Mf.x0, altoM = Mf.y1 - Mf.y0, fondo = Ml.x1 - Ml.x0;
    const e = escala(Math.max(ancho, fondo), Math.max(altoM, 1), 90, 72), ep = escala(ancho, fondo, 90, 48), k = 10 / Math.max(e, ep);
    const ox = 34 - Mf.x0 * k, oy = 31 - Mf.y0 * k, X = (u) => ox + u * k, Y = (v) => oy - v * k, base = oy + Mf.y1 * k;
    const F = pintar(caras, VISTAS.frente(f), k, ox, oy, { ocultas: () => true });
    let s = rotulo(34, 28, 'FRENTE') + F.svg + aperturas(m, X, Y, 0);
    const frentes = caras.filter((q) => esFrente(q) && !q.ref.includes('|t|') && q.n[2] > .9).map((q) => {
      const xs = q.pts.map((v) => v[0]), ys = q.pts.map((v) => -v[1]);
      const v = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      // la lista de piezas manda (dueño): la cota dice la medida final del frente, no la del dibujo
      const k_ = q.ref.split('|').slice(1).join('|'), p = d.piezas.find((x) => x.m === m.id && x.k && (x.k === k_ || k_.startsWith(`${x.k}|`)));
      if (p && Math.abs(+p.ancho - (v.x1 - v.x0)) < 1.5 && Math.abs(+p.alto - (v.y1 - v.y0)) < 1.5) {
        const cx = (v.x0 + v.x1) / 2; v.x0 = cx - p.ancho / 2; v.x1 = cx + p.ancho / 2; v.y1 = v.y0 + +p.alto;
      }
      return v;
    }).filter((q) => q.x1 - q.x0 > 3 && q.y1 - q.y0 > 3);
    const anchos = unicos([0, +m.ancho, ...frentes.flatMap((q) => [q.x0, q.x1])]);
    const izq = Math.min(...frentes.map((q) => q.x0));
    const altos = unicos([0, +m.alto, ...(m.tipo === 'aereo' ? [] : [+m.zocalo || 0]), ...frentes.filter((q) => q.x0 < izq + 1).flatMap((q) => [q.y0, q.y1])]);
    if (anchos.length > 2) s += cadenaH(anchos, X, base + 6, base);
    s += cotaH(X(0), X(+m.ancho), base + (anchos.length > 2 ? 11 : 6), cm(m.ancho), base);
    s += cadenaV(altos, Y, X(0) - 6, X(0)) + cotaV(Y(+m.alto), Y(0), X(0) - 12, cm(m.alto));
    s = cierra('frente', 'Frente', s, { X, Y: (v) => oy + v * k, k, caras, V: VISTAS.frente(f) });
    // corte lateral
    const ox2 = 137 - Ml.x0 * k;
    s += rotulo(135, 28, 'CORTE A-A (por el centro)') + corte(caras, f, +m.ancho / 2 + .3, k, ox2, oy) + ln(ox2 + Ml.x0 * k - 3, base, ox2 + Ml.x1 * k + 3, base, .5);
    const cuerpoF = Math.min(+m.profundidad || fondo, fondo), x2 = (v) => ox2 + (Ml.x0 + v) * k;
    if (fondo - cuerpoF > .5) s += cotaH(x2(0), x2(cuerpoF), base + 6, cm(cuerpoF), base) + cotaH(x2(0), x2(fondo), base + 11, cm(fondo), base);
    else s += cotaH(x2(0), x2(fondo), base + 6, cm(fondo), base);
    const rep = unicos(caras.filter((q) => q.ref.includes('|rep|') && q.n[1] < -.9).map((q) => -q.o[1]));
    s += cadenaV(rep.length ? unicos([(+m.zocalo || 0) + tablero(m), ...rep, +m.alto]) : altos, Y, x2(fondo) + 7, x2(fondo));
    if (m.tipo !== 'aereo' && +m.zocalo) s += txt(x2(0) - 1.5, Y(+m.zocalo) + .8, `base ${cm(tablero(m))}`, 2.2, { ancla: 'end', color: ROJO, mono: true });
    if (frentes.length) s += txt(x2(fondo) + 1, Y((+m.zocalo || 0) + 8), `frente ${cm(tablero(m))}`, 2.2, { color: ROJO, mono: true });
    s = cierra('corte', 'Corte A-A', s, { X: (u) => ox2 + u * k, Y: (v) => oy + v * k, k, caras: cortar(caras, lateral(f), +m.ancho / 2 + .3), V: VISTAS.lado(f) });
    // planta
    const Vp = VISTAS.planta(f), Mp = medir(caras, Vp), py = 130 - Mp.y0 * k;
    const P = pintar(caras, Vp, k, ox, py, { ocultas: () => true });
    s += rotulo(34, 126, 'PLANTA') + P.svg + cotaH(P.X(Mp.x0), P.X(Mp.x1), P.Y(Mp.y1) + 5, cm(Mp.x1 - Mp.x0), P.Y(Mp.y1)) + cotaV(P.Y(Mp.y0), P.Y(Mp.y1), P.X(Mp.x0) - 6, cm(Mp.y1 - Mp.y0), P.X(Mp.x0));
    s = cierra('planta', 'Planta', s, { ...P, k, caras, V: Vp });
    { const vol = volumen(caras, 208, 31, 74, 80, [1, 0, 1]); cierra('volumen', 'Volumen', rotulo(206, 28, 'VOLUMEN') + vol.svg, vol); }
    const roles = {};
    for (const p of d.piezas.filter((q) => q.m === m.id && q.tipo !== 'pino')) {
      const rol = /puerta|^frente|frente de/i.test(p.nombre) ? 'Frentes' : /trasera|fondo/i.test(p.nombre) && p.espesor < 6 ? 'Trasera' : 'Interior';
      (roles[rol] ||= new Set()).add(`${nombreMat(p.material)} ${p.espesor} mm`);
    }
    ['Frentes', 'Interior', 'Trasera'].filter((k_) => roles[k_]).forEach((k_, i) => { const t_ = `${k_}: ${[...roles[k_]].join(', ')}`; s += txt(208, 117 + i * 4.8, t_, Math.min(2.5, 2.5 * 52 / t_.length)); });
    s = cierra('materiales', 'Materiales', s);
    const cub = esquinero ? '' : svgCubierta(orig);
    if (cub) s = cierra('cubierta', 'Cubierta y calado', rotulo(135, 138, 'CUBIERTA Y CALADO') + cub.replace('<svg class="plano-svg"', '<svg class="plano-svg" x="135" y="141" width="70" height="40"')) + rotulo(212, 138, 'NOTAS DE TERRENO') + notas(212, 141, 72, 40);
    else s += rotulo(135, 138, 'NOTAS DE TERRENO') + notas(135, 141, 149, 40);
    cierra('notas', 'Notas de terreno', s);
    paginas.push(pagina(`mueble-${orig.id}`, { titulo: `Ficha ${cod(orig)} · ${orig.nombre || orig.tipo}`, escala: `1:${cm(Math.max(e, ep))}`, subt: 'Línea segmentada = lo que queda detrás' }));
    paginas.push(...laminasPiezas(orig, m, caras));
    paginas.push(...laminasDetalle(orig, m));
    paginas.push(...laminaPistones(orig));
  }

  // Lámina de detalles de un mueble con mecanismo (dueño, 2026-12-11): los pasos del movimiento, el corte ampliado de la
  // zona de rigor y sus notas. Las medidas salen del modelo; lo que se decide en el taller va como «por definir».
  function laminasDetalle(orig, m) {
    const r = rincones(m, traseraPorDetras(m, modelo)).find((q) => !q.error && q.modo === 'lateral');
    if (!r) return [];
    const solo = { ...modelo, espacio: null, objetos: [], modulos: [m] }, k0 = `${m.id}|rinc|${r.col}|`, puerta = `${m.id}|f|${r.puerta}|0`;
    const pasos = [['1 · Sale el carro de adelante', ['jaula']], ['2 · El de atrás se corre y lo lleva al lado', ['jaula', 'carro']], ['3 · Salen los cajones de atrás', ['jaula', 'carro', ...Array.from({ length: r.atras.n }, (_, i) => `e${i}`)]]];
    let s = '';
    pasos.forEach(([titulo, partes], i) => {
      const caras = sombrearCaras(carasDe(solo, { capas: { muros: false, cubierta: false }, mats, fabricacion: true, movido: true, abrir: { id: m.id, abiertos: [puerta, ...partes.map((p) => k0 + p)], t: {} } }), solAjustado(SOL))
        .filter((q) => !q.ref.includes('|a|'));
      const x = 12 + i * 92;
      const vol = volumen(caras, x, 32, 88, 72, [-r.s, 0, 1.6]);
      cierra(`paso-${i + 1}`, `Paso ${i + 1}`, rotulo(x + 2, 28, titulo.toUpperCase().slice(0, 48)) + vol.svg, vol);
    });
    s += ln(12, 108, 285, 108, .15, GRIS);
    // corte ampliado de una corredera de abajo, visto desde su punta
    const T = r.T, K = 20 / 3, x0 = 40, piso = 165, X = (u) => x0 + u * K, Y = (v) => piso - v * K;
    const tabla = (u, v, w, h, fill = '#b6afa3') => rc(X(u), Y(v + h), w * K, h * K, .3, fill);
    const arriba = BAJO_CARRO, ancho = 2 * T + CANTO_CORREDERA;
    s += rotulo(14, 114, 'DETALLE A · CORREDERA DE CANTO') + txt(14, 118.5, `Corte visto desde la punta de la corredera · 1:${cm(10 / K)}`, 2.2, { color: GRIS });
    s += tabla(-1.5, -T, ancho + 3, T) + tabla(-1.5, arriba, ancho + 3, T); // base del mueble y base del carro
    s += tabla(0, arriba - LISTON, T, LISTON, '#cdbfa6') + tabla(T + CANTO_CORREDERA, 0, T, LISTON, '#cdbfa6'); // listón que cuelga y listón parado
    const solapa = LISTON - (arriba - LISTON);
    s += tabla(T, arriba - LISTON, CANTO_CORREDERA, solapa, '#8d9296');
    s += cotaV(Y(arriba), Y(0), X(-1.5) - 5, cm(arriba), X(-1.5)) + cotaV(Y(LISTON), Y(0), X(-1.5) - 12, cm(LISTON), X(0)) + cotaH(X(0), X(ancho), Y(-T) + 5, cm(ancho), Y(0));
    const guia = (u, v, y, t) => ln(X(u), Y(v), 92, y, .15, ROJO) + circ(X(u), Y(v), .5, ROJO, ROJO) + txt(93, y + .8, t, 2.2);
    s += guia(ancho + 1, arriba + T / 2, 125, 'base del carro') + guia(T / 2, arriba - .8, 134, 'listón que cuelga') + guia(T + CANTO_CORREDERA / 2, arriba - LISTON + solapa / 2, 145, 'corredera de canto') + guia(ancho - T / 2, 1, 158, 'listón parado') + guia(ancho + 1, -T / 2, 170, 'base del mueble');
    s = cierra('detalle', 'Detalle A', s, { X, Y: (v) => piso + v * K, k: K, puntos: [[0, 0], [T, 0], [ancho, 0], [0, -arriba], [ancho, -arriba], [T, -LISTON], [0, LISTON - arriba]] });
    // puntos de rigor
    const lavaplatos = (m.artefactos || []).some((a) => String(a.tipo).startsWith('lavaplatos'));
    const notas_ = [
      'Los 4 listones van encolados y atornillados: esa unión trabaja cada vez que se saca el carro.',
      'Las 2 correderas de abajo, paralelas, a nivel y a escuadra entre sí; si no, el carro se traba.',
      `Orden de apertura: puerta, carro de adelante, correr el de atrás (${cm(r.viaje)} cm) y recién sus cajones.`,
      `Los 3 rieles del costado en L, a nivel: sostienen el carro de adelante cuando está afuera (${r.corr} cm).`,
      lavaplatos ? `Antes de armar, medir cubeta y sifón. Libre arriba anotado: ${r.arriba ? `${cm(r.arriba)} cm` : 'SIN ANOTAR'}.` : '',
      'Por definir en taller: tornillos de los listones, tope del recorrido y unión de las bandejas.',
    ].filter(Boolean);
    s += rotulo(126, 114, 'PUNTOS DE RIGOR');
    let y = 121;
    notas_.forEach((t, i) => {
      const lineas = [''];
      for (const p of t.split(' ')) { if ((lineas[lineas.length - 1] + p).length > 56) lineas.push(''); lineas[lineas.length - 1] += `${p} `; }
      s += globo(129, y - .9, String(i + 1));
      lineas.forEach((l, j) => { s += txt(135, y + j * 3.5, l.trim(), 2.35, /SIN ANOTAR/.test(l) ? { color: ROJO, peso: 700 } : {}); });
      y += lineas.length * 3.5 + 3.4;
    });
    s = cierra('rigor', 'Puntos de rigor', s);
    // medidas del mecanismo
    const filas = [['Carro de atrás (ancho)', cm(r.atras.ancho)], ['Recorrido de lado', cm(r.viaje)], ['Bandejas de adelante', `${r.frente.n} de ${cm(r.frente.ancho)} × ${cm(r.frente.fondo)}`], ['Cajones de atrás', `${r.atras.n} de ${cm(r.atras.cajon.ancho)} × ${cm(r.atras.cajon.fondo)}`], ['Alto de bandejas', cm(r.borde)], ['Alto por nivel', cm(r.frente.alto / Math.max(r.frente.n, r.atras.n))], ['Correderas de abajo', `2 de ${r.abajo}`], ['Rieles de la L', `3 de ${r.corr}`], ['Correderas de cajón', `${r.atras.n} juegos de ${r.corr}`]];
    s += rotulo(231, 114, 'MEDIDAS (CM)');
    filas.forEach(([a, b], i) => { const yy = 121 + i * 6.8; s += txt(231, yy - 1.2, a, 2, { color: GRIS }) + txt(231, yy + 2.2, b, 2.6, { mono: true }); });
    cierra('medidas', 'Medidas', s);
    return [pagina(`detalle-${orig.id}`, { titulo: `Detalles M${muebles.indexOf(orig) + 1} · carros en L`, escala: 'Indicada', subt: 'Cómo se mueve y dónde hay que ser riguroso' })];
  }

  // Lámina de la cubierta que sube con pistones (dueño, 2026-12-12): corte lateral cerrada y abierta, y acercamiento con las cotas
  // de los 2 apoyos del pistón (medidas desde el eje de la bisagra) calculadas con `pistones.js`.
  function laminaPistones(orig) {
    if (!tapaSube(orig)) return [];
    const pl = pistonDe(orig), cb = cubiertaDe(orig), D = cb.z1, Z0 = Math.min(0, cb.z0), gr = pl.grados;
    let real = gr, freno = '';
    try { // hasta dónde abre de verdad con lo que hay alrededor (revisor de aperturas)
      const r = fisicaDe(modelo, orig.id, {}).limite(`${orig.id}|tapa`, 0, 1, new Map());
      if (r && r.t < .999) { real = Math.floor(r.t * gr); freno = r.con?.ref ? ' (frena lo que tiene encima)' : ''; }
    } catch (e) { /* sin revisor: queda la apertura de diseño */ }
    const K = 1.4, X1 = (z) => 22 + (z - Z0) * K, Y1 = (y) => 168 - (y + 30) * K, P1 = (pt) => `${n(X1(pt.z))},${n(Y1(pt.y))}`;
    let s = rotulo(14, 28, 'CORTE LATERAL · CERRADA Y ABIERTA') + txt(14, 32.5, `Escala 1:${cm(10 / K)} · bisagra arriba y atrás`, 2.2, { color: GRIS });
    // mueble (costado) y cubierta cerrada
    s += rc(X1(0), Y1(-CT), (+orig.profundidad || D) * K, (30 - CT) * K, .3, '#e1ded6') + rc(X1(Z0), Y1(0), (D - Z0) * K, CT * K, .3, '#b6afa3');
    // cubierta abierta: el rectángulo del granito girado
    const cuad = [{ z: Z0, y: 0 }, { z: D, y: 0 }, { z: D, y: -CT }, { z: Z0, y: -CT }].map((q) => girarPunto(q, real));
    s += `<polygon points="${cuad.map(P1).join(' ')}" fill="#b6afa3" fill-opacity=".55" stroke="${TINTA}" stroke-width=".3"/>`;
    const A = pl.A, B0 = pl.B, B1 = girarPunto(B0, real);
    s += ln(X1(A.z), Y1(A.y), X1(B0.z), Y1(B0.y), .5, GRIS, '1.2 .8') + ln(X1(A.z), Y1(A.y), X1(B1.z), Y1(B1.y), .8, TINTA);
    for (const q of [A, B0, B1]) s += circ(X1(q.z), Y1(q.y), .9, '#f1eee7', ROJO, .35);
    s += circ(X1(0), Y1(0), 1.2, ROJO, ROJO) + txt(X1(0) - 3, Y1(0) - 3, 'eje de la bisagra', 2.2, { color: ROJO, ancla: 'end' });
    // arco del ángulo
    const arc = girarPunto({ z: D * .55, y: 0 }, real);
    s += `<path d="M ${n(X1(D * .55))} ${n(Y1(0))} A ${n(D * .55 * K)} ${n(D * .55 * K)} 0 0 0 ${n(X1(arc.z))} ${n(Y1(arc.y))}" fill="none" stroke="${ROJO}" stroke-width=".3" stroke-dasharray="1.5 1"/>`;
    s += txt(X1(D * .55) + 2, Y1(D * .18), `${Math.round(real)}°${real < gr ? '' : ' · despejado'}`, 3, { peso: 700, color: ROJO, mono: true });
    s += cotaH(X1(0), X1(D), Y1(-30) + 5, cm(D), Y1(-30)) + txt(X1(D) + 2, Y1(-CT / 2), 'granito', 2.1, { color: GRIS });
    s = cierra('corte', 'Corte lateral', s, { X: X1, Y: (v) => Y1(-v), k: K, puntos: [A, B0, B1, { z: 0, y: 0 }, { z: D, y: 0 }, { z: D, y: -CT }].map((q) => [q.z, -q.y]) });
    // acercamiento de los apoyos
    const Kd = 4.5, Xd = (z) => 172 + (z + 3) * Kd, Yd = (y) => 38 + (4 - y) * Kd;
    s += rotulo(166, 28, 'DETALLE A · APOYOS DEL PISTÓN') + txt(166, 32.5, `Medidas desde el eje de la bisagra · 1:${cm(10 / Kd)}`, 2.2, { color: GRIS });
    s += rc(Xd(-3), Yd(0), (D < 22 ? D : 22) * Kd, CT * Kd, .3, '#b6afa3') + txt(Xd(8), Yd(-CT) + 3.2, 'cubierta + bastidor', 2, { color: GRIS });
    s += ln(Xd(0), Yd(-22), Xd(0), Yd(-CT), .5, TINTA) + txt(Xd(0) - 1.2, Yd(-15), 'costado del mueble', 2, { color: GRIS, giro: -90, ancla: 'middle' });
    s += circ(Xd(0), Yd(0), 1.6, ROJO, ROJO);
    s += ln(Xd(A.z), Yd(A.y), Xd(B0.z), Yd(B0.y), 1.1, TINTA) + circ(Xd(A.z), Yd(A.y), 1.4, '#f1eee7', ROJO, .4) + circ(Xd(B0.z), Yd(B0.y), 1.4, '#f1eee7', ROJO, .4);
    s += globo(Xd(A.z) + 9, Yd(A.y) + 4, 'A') + globo(Xd(B0.z) + 9, Yd(B0.y) - 8, 'B');
    s += cotaH(Xd(0), Xd(A.z), Yd(A.y) + 8, cm(A.z), Yd(A.y)) + cotaV(Yd(0), Yd(A.y), Xd(0) - 7, cm(-A.y), Xd(0));
    s += cotaH(Xd(0), Xd(B0.z), Yd(0) - 7, cm(B0.z), Yd(B0.y)) + cotaV(Yd(0), Yd(B0.y), Xd(B0.z) + 14, cm(-B0.y), Xd(B0.z));
    s += txt(Xd(A.z) + 3, Yd(A.y) - 5, `cerrado ${cm(pl.cerrado)} cm`, 2.2, { mono: true }) + txt(Xd(A.z) + 3, Yd(A.y) - 8.5, `abierto ${cm(pl.abierto)} cm a ${Math.round(pl.grados)}°`, 2.2, { mono: true });
    s = cierra('detalle', 'Detalle A', s, { X: Xd, Y: (v) => Yd(-v), k: Kd, puntos: [A, B0, { z: 0, y: 0 }].map((q) => [q.z, -q.y]) });
    // datos y notas
    const N = pl.necesarios, nn = (v) => (Number.isFinite(v) ? `${Math.round(v)} N` : 's/d'), filas = [
      `Pistón a gas ×${pl.n}: ${cm(pl.La)} cm extendido · ${cm(pl.Lc)} cm comprimido (carrera ${cm(pl.carrera)})`,
      `A (costado del mueble): ${cm(A.z)} cm adelante, ${cm(-A.y)} cm bajo la bisagra`,
      `B (bastidor): ${cm(B0.z)} cm adelante, ${cm(Math.abs(B0.y))} cm ${B0.y > 0 ? 'sobre' : 'bajo'} la bisagra`,
      `Apertura: ${pl.grados}° despejado${real < pl.grados ? ` · en esta obra ${Math.round(real)}°${freno}` : ''}`,
      `Cubierta ${cm(pl.peso)} kg (${cm(pl.dim.ancho)} × ${cm(pl.dim.fondo)} × ${cm(pl.dim.espesor)} cm, ${Math.round(pl.dim.dens)} kg/m³)`,
      `Fuerza: mínimo ${nn(N.sostener)} por pistón · recomendado ${nn(N.recomendado)} · elegido ${nn(N.usada)}`,
    ];
    filas.forEach((t, i) => { s += txt(166, 157 + i * 4.1, t.slice(0, 90), 1.9, { peso: i === 0 ? 700 : 400 }); });
    s += txt(14, 181, 'Los apoyos A y B van atornillados al bastidor y al costado, a cada lado del mueble. Si cambia el pistón, se recalculan.', 2.1, { color: GRIS });
    [...pl.problemas, ...pl.avisos].slice(0, 2).forEach((t, i) => { s += txt(166, 182 + i * 3.4, `${i ? '⚠' : pl.estado === 'inviable' ? '⛔' : '⚠'} ${t}`.slice(0, 96), 1.8, { color: ROJO, peso: 700 }); });
    cierra('datos', 'Datos del pistón', s);
    return [pagina(`pistones-${orig.id}`, { titulo: `Cubierta con pistones M${muebles.indexOf(orig) + 1}`, escala: 'Indicada', subt: 'La cubierta y la tapa de la conservadora suben con 2 pistones a gas' })];
  }

  function laminasPiezas(orig, m, caras) {
    const piezas = d.piezas.filter((p) => p.m === orig.id);
    if (!piezas.length) return [];
    const filas = [], claves = new Map();
    for (const p of piezas) {
      let nom = String(p.nombre).replace(/\s*\(.*$/, '').replace(/:\s*va .*$/, '').split(', ')[0].replace(/^Caja de cajón: /, 'Cajón: ').replace(/^Fondo de cajón.*/, 'Cajón: fondo');
      const pino = p.tipo === 'pino', clave = [nom, p.material, p.ancho, p.alto, p.espesor, JSON.stringify(p.cantos || {})].join('|');
      let q = claves.get(clave);
      if (!q) {
        const c = p.cantos || {}, co = p.corte || {}, cant = [];
        if (c.ancho) cant.push(`${c.ancho} de ${cm(p.ancho)}`);
        if (c.alto) cant.push(`${c.alto} de ${cm(p.alto)}`);
        claves.set(clave, q = { nom: nom.slice(0, 34), mat: pino ? 'Pino 1x4' : nombreMat(p.material), esp: p.espesor, fin: `${cm(p.ancho)} × ${cm(p.alto)}`, corte: `${cm(co.ancho || p.ancho)} × ${cm(co.alto || p.alto)}`, cant: cant.join(' + ') || 'sin canto', q: 0, ks: [] });
        filas.push(q);
      }
      q.q++; q.ks.push(p.k);
    }
    // explotado: cada pieza se separa desde el centro del mueble
    const refs = new Map();
    for (const c of caras) { if (!refs.has(c.ref)) refs.set(c.ref, []); refs.get(c.ref).push(c); }
    const centro = (cs) => [0, 1, 2].map((i) => { const v = cs.flatMap((c) => c.pts.map((p) => p[i])); return (Math.min(...v) + Math.max(...v)) / 2; });
    const mc = centro(caras), movidas = [], anclas = new Map();
    for (const [ref, cs] of refs) {
      const c = centro(cs), frente = esFrente({ ref }), caja = ref.includes('|caja') || ref.includes('|fondo|') || /\|f\|\d+\|\d+\|fondo$/.test(ref);
      const o = [(c[0] - mc[0]) * .55, (c[1] - mc[1]) * .5, (c[2] - mc[2]) * .8 + (frente ? 55 : caja ? 35 : 0)];
      const mover = (p) => p.map((v, i) => v + o[i]);
      const nuevas = cs.map((q) => ({ ...q, o: mover(q.o), pts: q.pts.map(mover), som: [] }));
      movidas.push(...nuevas);
      const k = ref.split('|').slice(1).join('|');
      const j = filas.findIndex((q) => q.ks.some((x) => x === k || k.startsWith(`${x}|`) || x.startsWith(`${k}|`)));
      if (j >= 0) { const nc = mover(c), lejos = Math.hypot(...nc.map((v, i) => v - mc[i])); if (!anclas.has(j) || lejos > anclas.get(j).lejos) anclas.set(j, { c: nc, lejos }); }
    }
    const P = volumen(movidas, 16, 30, 124, 146, [1, 0, 1]);
    const dibujo = () => {
      let s = P.svg;
      const pts = [...anclas].map(([j, a]) => ({ j, c: P.punto(a.c) }));
      const medio = [0, 1].map((i) => pts.reduce((a, p) => a + p.c[i], 0) / (pts.length || 1));
      const gl = pts.map((p) => { const dx = p.c[0] - medio[0], dy = p.c[1] - medio[1], l = Math.hypot(dx, dy) || 1; return { ...p, g: [p.c[0] + dx / l * 15, p.c[1] + dy / l * 15] }; });
      for (let it = 0; it < 200; it++) {
        for (let i = 0; i < gl.length; i++) for (let j = i + 1; j < gl.length; j++) {
          const a = gl[i].g, b = gl[j].g, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || .1;
          if (l < 8) { const q = (8 - l) / 2; a[0] -= dx / l * q; a[1] -= dy / l * q; b[0] += dx / l * q; b[1] += dy / l * q; }
        }
        for (const p of gl) { p.g[0] = Math.min(Math.max(p.g[0], 13), 143); p.g[1] = Math.min(Math.max(p.g[1], 27), 180); }
      }
      for (const p of gl) s += ln(p.c[0], p.c[1], p.g[0], p.g[1], .2, ROJO) + circ(p.c[0], p.c[1], .6, ROJO, ROJO) + globo(p.g[0], p.g[1], String(p.j + 1));
      return s;
    };
    const h = d.por_modulo?.[orig.id] || {}, lista = [];
    const f = d.esquineros?.find((q) => q.m === orig.id) || {};
    for (const [k_, nom] of [['bisagras_165', 'Bisagras 165°'], ['bisagras_plegables', 'Bisagras de plegado'], ['bisagras_diagonal', 'Bisagras de 45°'], ['platos', 'Platos giratorios'], ['retenes', 'Retenes magnéticos']]) if (f[k_]) lista.push([f[k_], nom]);
    if (h.bisagras) lista.push([h.bisagras, 'Bisagras']);
    for (const [largo, q] of Object.entries(h.correderas || {})) if (q) lista.push([q, `Juego de correderas ${largo.replace(/^o(\d+)$/, 'ocultas $1').replace(/^k(\d+)$/, '40 kg $1')} cm`]);
    if (h.pistones) lista.push([h.pistones, 'Pistones a gas']);
    const sop = piezas.filter((p) => p.movil).length; if (sop) lista.push([sop * 4, 'Soportes de repisa']);
    const tir = {}; for (const t of orig.tiradores || []) { const nom = TIRADORES[t.modelo]?.nombre || 'Tirador'; tir[nom] = (tir[nom] || 0) + 1; }
    for (const [nom, q] of Object.entries(tir)) lista.push([q, nom]);
    if (h.led_cm) lista.push([`${cm(h.led_cm / 100)} m`, 'Tira LED']);
    const POR = 17, hojas = [];
    for (let i0 = 0; i0 < filas.length; i0 += POR) {
      cierra('despiece', 'Mueble desarmado', dibujo(), P);
      let s = '';
      const x0 = 150, y0 = 28;
      s += ln(x0 - 2, y0 + 3, 286, y0 + 3, .4);
      for (const [x, t] of [[x0, 'N°'], [x0 + 7, 'Pieza'], [x0 + 38, 'Cant.'], [x0 + 46, 'Material'], [x0 + 74, 'Final (cm)'], [x0 + 93, 'Corte (cm)'], [x0 + 112, 'Canto en']]) s += txt(x, y0, t, 2.3, { peso: 700, color: ROJO });
      filas.slice(i0, i0 + POR).forEach((q, i) => {
        const y = y0 + 8.5 + i * 6.4, [a, b] = q.cant.split(' + ');
        if (i % 2 === 0) s += `<rect x="${x0 - 2}" y="${n(y - 4.3)}" width="138" height="6.4" fill="#d9d5cc" opacity=".7"/>`;
        s += txt(x0, y, String(i0 + i + 1), 2.4, { peso: 700 }) + txt(x0 + 7, y, q.nom, q.nom.length > 24 ? 1.9 : 2.4) + txt(x0 + 41, y, String(q.q), 2.4, { ancla: 'middle', mono: true });
        s += txt(x0 + 46, y, `${q.mat.slice(0, 17)} ${q.esp}`, 2.2) + txt(x0 + 74, y, q.fin, 2.4, { mono: true }) + txt(x0 + 93, y, q.corte, 2.4, { mono: true });
        s += b ? txt(x0 + 112, y - 1.1, `${a} +`, 2.2) + txt(x0 + 112, y + 1.7, b, 2.2) : txt(x0 + 112, y, a, 2.2);
      });
      s = cierra('tabla', 'Tabla de piezas', s);
      if (!i0) {
        s += ln(x0 - 2, 147, 286, 147, .4) + rotulo(x0, 153, 'HERRAJES');
        lista.slice(0, 8).forEach(([q, nom], i) => { const x = x0 + (i % 2) * 68, y = 159 + Math.floor(i / 2) * 5.4; s += rc(x, y - 3, 3.2, 3.2, .25) + txt(x + 5.5, y, `${q}×`, 2.6, { peso: 700 }) + txt(x + 15, y, nom.slice(0, 32), 2.4); });
        s += txt(x0, 182, 'Corte = medida final menos el espesor de cada canto.', 2.1, { color: GRIS });
      }
      cierra('herrajes', 'Herrajes', s);
      hojas.push(pagina(`piezas-${orig.id}-${i0 / POR + 1}`, { titulo: `Piezas y herrajes ${cod(orig)}${filas.length > POR ? ` (${i0 / POR + 1})` : ''}`, escala: 's/e', subt: 'Los números son los de la tabla' }));
    }
    return hojas;
  }

  return documento(`Láminas de taller · ${titulo}`, paginas.map((p, i, l) => hoja(p.cuerpo, p, i + 1, l.length, datos, grano)).join(''), interactivo);
}

const CSS = `@page{size:297mm 210mm;margin:0}html,body{margin:0;padding:0;background:#bbb;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  section{width:297mm;height:210mm;overflow:hidden;page-break-after:always;margin:0 auto}@media screen{section{margin:8px auto}}svg{display:block}
  .plano-svg .pieza{fill:none;stroke:${TINTA};stroke-width:.6}.plano-svg .et{font:4px system-ui,sans-serif;fill:${TINTA}}.plano-svg .cota line{stroke:${ROJO};stroke-width:.4}.plano-svg .cota text{font:700 3.8px system-ui,sans-serif;fill:${ROJO}}
  @media print{.no-print{display:none!important}}
  .lam-barra{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;background:#141414;color:#ece7dd;font:13px system-ui,sans-serif}
  .lam-barra button{font:inherit;padding:6px 12px;border-radius:6px;border:1px solid #6b6660;background:#2a2826;color:#ece7dd;cursor:pointer}
  .lam-barra button[disabled]{opacity:.4;cursor:default}.lam-barra button.lam-rojo{background:#5a0101;border-color:#b4322e}
  .lam-barra [role=status]{flex:1 1 260px;color:#cfc9bc}
  section[data-cub]{position:relative}.lam-edit{position:absolute;top:8mm;right:9mm;z-index:2;display:flex;gap:6px;font:12px system-ui,sans-serif}
  .lam-edit span{display:flex;gap:6px}.lam-edit span[hidden]{display:none}
  .lam-edit button{font:inherit;padding:5px 11px;border-radius:6px;border:1px solid #6b6660;background:#2a2826;color:#ece7dd;cursor:pointer}
  .lam-corte-panel{position:absolute;top:19mm;right:9mm;z-index:2;display:flex;align-items:center;gap:6px;font:12px system-ui,sans-serif;background:#2a2826;color:#ece7dd;padding:5px 9px;border-radius:6px}.lam-corte-panel[hidden]{display:none}.lam-corte-panel input{width:6em;font:inherit;padding:3px 5px;border-radius:4px;border:1px solid #6b6660;background:#141414;color:#ece7dd}.lam-corte-panel button{font:inherit;padding:4px 9px;border-radius:6px;border:1px solid #6b6660;background:#3a3735;color:#ece7dd;cursor:pointer}
  .lam-edit button[disabled]{opacity:.4;cursor:default}.lam-edit button.lam-rojo{background:#5a0101;border-color:#b4322e}.lam-edit button[aria-pressed=true]{background:#ece7dd;color:#141414}
  section.lam-editando [data-pieza]:hover{fill:#d9c3bd}
  .lam-corte,.lam-mas,.lam-quitar,section.lam-editando [data-pieza]{cursor:pointer}.lam-corte:hover line:first-child,.lam-corte.sel line:first-child{stroke:#d1281f;stroke-width:1.2}
  [data-pieza].sel{fill:#cfa79f}
  section[data-cub] .lam-cota-t text{pointer-events:auto;cursor:ew-resize}section[data-cub] .lam-cota-t[data-p="1 0"] text{cursor:ns-resize}section[data-cub] .lam-cota-lin[data-p="0 1"]{cursor:ns-resize}section[data-cub] .lam-cota-lin[data-p="1 0"]{cursor:ew-resize}section[data-cub] .lam-cota-lin:hover line{stroke:#d1281f}section[data-cub] .lam-cota-sel text{fill:#d1281f;font-weight:700}section[data-cub] .lam-cota-sel line{stroke:#d1281f}section[data-cub] .lam-cota-t:hover text,section[data-cub] .lam-cota-t.arrastre text{fill:#d1281f}
  section[data-cub] text,section[data-cub] circle{pointer-events:none}section[data-cub] .lam-mas circle,section[data-cub] .lam-mas text,section[data-cub] .lam-quitar circle,section[data-cub] .lam-quitar text{pointer-events:auto}
  .lam-dlg{width:min(94vw,620px);max-height:80vh;border:0;border-radius:10px;padding:16px;font:14px system-ui,sans-serif}
  .lam-dlg input{width:100%;box-sizing:border-box;padding:8px;margin:8px 0;font:inherit}
  .lam-dlg .lista{max-height:55vh;overflow:auto}.lam-dlg h4{margin:12px 0 4px;font-size:13px;color:#5a0101}
  .lam-dlg .op{display:inline-flex;align-items:center;gap:6px;width:calc(50% - 6px);margin:3px;padding:4px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer;text-align:left;font:12px system-ui,sans-serif}
  .lam-dlg .op i{flex:0 0 26px;height:26px;border-radius:50%;background-size:cover;background-position:center;box-shadow:inset -3px -3px 6px rgba(0,0,0,.35)}`;
const BARRA = `<div class="lam-barra no-print"><b>Láminas</b><span role="status" data-lam-estado>«Personalizar»: mover, agrandar, anotar, acotar y agregar vistas u hojas. Para unir cubiertas, «Editar» arriba de su planta.</span>
  <button type="button" data-lam="imprimir">Imprimir / PDF</button></div>`;
function documento(titulo, hojas, interactivo) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${CSS}</style></head><body>${interactivo ? BARRA : ''}${hojas}</body></html>`;
}
