// Módulos y secciones predefinidos, editables (dueño, 2027-01-02). Reglas puras, sin pantalla: la pantalla está en
// predefinidos-panel.js. Los de partida vienen de _data/modulos.json y los de Diego de config/predefinidos.json (repo
// privado), con el mismo formato; uno de Diego con el mismo id reemplaza al de partida, y { id, oculto: true } lo esconde.
//
// Módulo: { id, nombre, grupo, ayuda, tipo, zocalo, cubierta, iguala, medidas: { ancho|alto|fondo: { de, min, max } },
//   anchos: [medidas rápidas], columnas, artefactos: [{ tipo, col }], extra: { otras propiedades del mueble },
//   variantes: [{ nombre, medidas: { ancho, alto, fondo }, columnas, artefactos }] }
// Sección: { id, nombre, grupo, filas, medidas: { ancho|alto: { min, max } }, largo, ancho }
// Columnas y filas usan el formato de siempre más «fijo»: con fijo, su medida no cambia cuando cambia el mueble; las
// demás se reparten lo que queda en proporción a su medida (sin medida, en partes iguales).
// El mueble armado queda con m.predef = id y es un mueble normal: se corta, se cotiza y se edita como cualquiera.
import { nuevoModulo, uid, girar, ejeMuro, vanosDe, fondoTotal, muros, limites, hojasMin, MAX_HOJA } from './modelo.js';
import { ARTEFACTOS, DE_CUBIERTA } from './artefactos.js';
import { esSub } from './secciones.js';

export const TECHO_AEREOS = 221.8; // canto de arriba de los aéreos si la cocina aún no tiene: 88 + 3,8 + 60 + 70
const NOMBRE_MEDIDA = { ancho: 'ancho', alto: 'alto', fondo: 'fondo' };
const copia = (x) => JSON.parse(JSON.stringify(x));
const r1 = (v) => Math.round(v * 10) / 10;
const cm = (v) => String(r1(v)).replace('.', ',');

// Reparte un total: las fijas mantienen su medida y el resto se reparte en proporción. Devuelve null si no hay fijas o si
// a las demás les quedaría menos del mínimo (ahí manda el reparto de siempre, todas en proporción).
export function repartirFijas(lista, clave, total, minimo = 5) {
  const fijas = lista.filter((x) => x.fijo && +x[clave] > 0); if (!fijas.length || fijas.length === lista.length) return null;
  const queda = total - fijas.reduce((s, x) => s + +x[clave], 0), peso = (x) => +x[clave] || 0, libres = lista.filter((x) => !fijas.includes(x));
  const suma = libres.reduce((s, x) => s + peso(x), 0);
  const out = lista.map((x) => (fijas.includes(x) ? +x[clave] : suma ? (peso(x) * queda) / suma : queda / libres.length));
  return lista.some((x, i) => !fijas.includes(x) && out[i] < minimo) ? null : out;
}
// Igual, para una lista recién sacada de un predefinido: las que no traen medida valen lo mismo que el promedio de las demás
function repartir(lista, clave, total) {
  const con = lista.filter((x) => !x.fijo && +x[clave] > 0), prom = con.length ? con.reduce((s, x) => s + +x[clave], 0) / con.length : total / lista.length;
  const llena = lista.map((x) => ({ ...x, [clave]: +x[clave] || prom })), f = repartirFijas(llena, clave, total), suma = llena.reduce((s, x) => s + x[clave], 0);
  return f || llena.map((x) => (x[clave] * total) / suma);
}
function armarFilas(frentes, alto) {
  const h = repartir(frentes, 'alto', alto).map(r1);
  const j = Math.max(0, frentes.findLastIndex((f) => !f.fijo)); // cierra exacto en una que no sea fija
  h[j] = r1(alto - h.reduce((s, v, i) => s + (i === j ? 0 : v), 0));
  return frentes.map((f, i) => ({ ...copia(f), alto: h[i] }));
}
// Una hoja no pasa de MAX_HOJA: la misma regla que aplica el editor (limitarPuertas)
function conHojas(f, ancho) {
  const n = hojasMin(ancho);
  if ((f.tipo === 'puerta_doble' && n > (+f.hojas || 2)) || (f.tipo === 'puerta' && ancho > MAX_HOJA + .35)) return { ...f, tipo: 'puerta_doble', hojas: Math.max(2, n) };
  return f;
}
export function armarColumnas(columnas, ancho, alto) {
  const w = repartir(columnas, 'ancho', ancho);
  return columnas.map((c, i) => ({ ...(c.fijo ? { fijo: true } : {}), ancho: Math.round(w[i] * 1000) / 1000, frentes: armarFilas(c.frentes, alto).map((f) => conHojas(f, w[i])) }));
}
// Encimeras y lavaplatos del predefinido, centrados en su columna (o en todo el mueble)
function armarArtefactos(lista, columnas, ancho, fondo) {
  return (lista || []).filter((a) => ARTEFACTOS[a.tipo]).map(({ col, ...a }) => {
    const def = ARTEFACTOS[a.tipo], c = columnas[col], x0 = c ? columnas.slice(0, col).reduce((s, k) => s + k.ancho, 0) : 0, W = c ? c.ancho : ancho;
    const w = Math.min(+a.ancho || def.ancho, Math.max(30, W)), f = Math.min(+a.fondo || def.fondo, fondo);
    return { ...a, id: uid('a'), ancho: r1(w), fondo: f, desde: r1(x0 + (W - w) / 2), frente: +a.frente || 5, ...(def.cubas ? { lado: a.lado || 'derecha' } : {}) };
  });
}
const acotar = (v, k) => Math.min(Math.max(v, k?.min || 0), k?.max || Infinity);

// Arma el mueble: medidas = { ancho, alto, fondo } pedidas (opcionales); variante = una de pre.variantes
export function armarModulo(pre, medidas = {}, variante = null) {
  const med = (k) => +(medidas[k] ?? variante?.medidas?.[k] ?? pre.medidas[k].de);
  const ancho = med('ancho'), alto = med('alto'), fondo = med('fondo'), aereo = pre.tipo === 'aereo', zocalo = aereo ? 0 : +(medidas.zocalo ?? pre.zocalo ?? 10);
  const m = nuevoModulo({ ancho, alto, profundidad: fondo, zocalo, elevacion: aereo ? r1(TECHO_AEREOS - alto) : 0 });
  Object.assign(m, copia(pre.extra || {}), { nombre: pre.nombre, tipo: pre.tipo, zocalo, cubierta: !!pre.cubierta, predef: pre.id });
  m.columnas = armarColumnas(variante?.columnas || pre.columnas, ancho, alto - zocalo);
  const arts = armarArtefactos(variante?.artefactos || pre.artefactos, m.columnas, ancho, fondo);
  if (arts.length) m.artefactos = arts;
  return m;
}
// Cambia un mueble que ya está puesto a una modificación del predefinido (o a la de partida, con null): reemplaza sus
// puertas y cajones y conserva su lugar, su alto y su fondo, sus colores generales y lo demás que se le haya hecho.
export function aplicarVariante(m, pre, variante) {
  const pide = variante?.medidas || {}, k = (v, med) => acotar(+v, pre.medidas[med]);
  const n = armarModulo(pre, { ancho: pide.ancho ?? k(m.ancho, 'ancho'), alto: pide.alto ?? +m.alto, fondo: pide.fondo ?? +m.profundidad, zocalo: +m.zocalo || 0 }, variante);
  Object.assign(m, { ancho: n.ancho, alto: n.alto, profundidad: n.profundidad, columnas: n.columnas, tiradores: [] });
  delete m.puertas_manual;
  const deSeccion = (c) => /^(f|div)\|/.test(c);
  for (const g of ['materiales', 'recortes', 'cantos']) if (m[g]) for (const c of Object.keys(m[g])) if (deSeccion(c)) delete m[g][c]; // eran de las secciones que se fueron
  if (m.fondos_melamina) m.fondos_melamina = m.fondos_melamina.filter((c) => !deSeccion(c));
  if (m.luces) m.luces = m.luces.filter((l) => !deSeccion(String(l.en).replace(/^p:/, '')));
  const suyos = new Set([pre, ...(pre.variantes || [])].flatMap((v) => (v.artefactos || []).map((a) => a.tipo)));
  if (suyos.size) m.artefactos = [...(m.artefactos || []).filter((a) => !suyos.has(a.tipo)), ...(n.artefactos || [])];
}

// ----- guardar los propios -----
const EXTRA = ['trasera', 'techo', 'quitar', 'tablero', 'zocalo_retiro', 'zocalo_atras', 'zocalo_izq', 'zocalo_der', 'vuelo_frente', 'vuelo_atras', 'vuelo_izq', 'vuelo_der',
  'costados_atras', 'costado_grosor', 'cubierta_sinterizada', 'cubierta_regrueso', 'cubierta_respaldo', 'cubierta_respaldo_alto', 'cubierta_reborde', 'luces', 'placas', 'fondos_melamina', 'puertas_manual', 'tirador_margen'];
export const puedeGuardarse = (m) => !!m && !m.artefacto && !m.anexo && !m.tapa_sube && m.tipo !== 'esquinero';
// Un mueble del modelo → predefinido. Sin materiales, tiradores ni posición: esos los pone la cocina donde se use.
export function desdeModulo(m, datos) {
  const columnas = copia(m.columnas), cols = columnas.map((c) => +c.ancho);
  const colDe = (x) => { let a = 0; for (let i = 0; i < cols.length; i++) { a += cols[i]; if (x <= a) return i; } return 0; };
  const artefactos = (m.artefactos || []).filter((a) => DE_CUBIERTA.includes(a.tipo)).map(({ id, desde, ...a }) => ({ ...copia(a), col: colDe(+desde + +a.ancho / 2) }));
  const extra = Object.fromEntries(EXTRA.filter((k) => m[k] != null && m[k] !== false && !(Array.isArray(m[k]) && !m[k].length)).map((k) => [k, copia(m[k])]));
  return { tipo: m.tipo, ...(m.tipo === 'aereo' ? {} : { zocalo: +m.zocalo || 0 }), ...(m.cubierta ? { cubierta: true } : {}), columnas, ...(artefactos.length ? { artefactos } : {}), ...(Object.keys(extra).length ? { extra } : {}), ...datos };
}
export const idDe = (nombre, usados) => {
  const base = String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'propio';
  let id = `mio-${base}`; for (let i = 2; usados.has(id); i++) id = `mio-${base}-${i}`;
  return id;
};
// Revisa un predefinido antes de guardarlo: devuelve el problema en palabras, o null
export function problemaDe(p) {
  if (!String(p.nombre || '').trim()) return 'Ponle un nombre.';
  for (const k of Object.keys(p.medidas || {})) {
    const { de, min, max } = p.medidas[k], n = NOMBRE_MEDIDA[k];
    if (!(min > 0) || !(max > 0) || (de != null && !(de > 0))) return `Falta una medida de ${n}.`;
    if (min > max) return `El ${n} mínimo es mayor que el máximo.`;
    if (de != null && (de < min || de > max)) return `El ${n} de partida (${cm(de)}) tiene que estar entre el mínimo y el máximo.`;
  }
  return null;
}
// Los de partida con los propios encima
export function mezclar(base, propios) {
  const junta = (k) => {
    const b = base?.[k] || [], p = propios?.[k] || [], de = new Map(p.map((x) => [x.id, x]));
    return [...b.map((x) => (de.has(x.id) ? { ...de.get(x.id), deFabrica: true, propio: true } : { ...x, deFabrica: true })), ...p.filter((x) => !b.some((y) => y.id === x.id)).map((x) => ({ ...x, propio: true }))].filter((x) => !x.oculto);
  };
  return { modulos: junta('modulos'), secciones: junta('secciones') };
}
const sinMarcas = ({ deFabrica, propio, ...x }) => x;
export function guardarEn(propios, clase, x) {
  const o = { modulos: [], secciones: [], ...copia(propios || {}) };
  o[clase] = [...o[clase].filter((y) => y.id !== x.id), sinMarcas(x)];
  return o;
}
export function quitarDe(propios, clase, id) {
  const o = { modulos: [], secciones: [], ...copia(propios || {}) };
  o[clase] = o[clase].filter((y) => y.id !== id);
  return o;
}

// ----- secciones (sets) propias -----
// Filas de una sección guardada → filas de un set: la fija trae su alto; las demás se reparten según su peso
export const comoSet = (s) => ({ ...s, grupo: s.grupo || 'Mis secciones', filas: s.filas.map(({ alto, ...f }) => (f.fijo ? { ...f, alto } : { ...f, ...(+alto > 0 ? { peso: +alto } : {}) })) });
// Un set de partida → sección editable
export const comoSeccion = (s) => ({ ...copia(s), filas: s.filas.map((f) => (f.alto ? { ...f, fijo: true } : { ...f })) });
export const setEditable = (s) => !s.rincon && !s.basurero;
export const filasGuardables = (frentes) => !!frentes?.length && !frentes.some((f) => esSub(f) || f.rincon || f.caja === 'basurero');

// ----- dónde va -----
const altoCon = (m) => +m.alto + (m.cubierta && m.tipo !== 'aereo' ? 4 : 0);
// Tramos ocupados de un muro para un mueble de ese alto y fondo: muebles y electrodomésticos (también los del muro de al
// lado que llegan al rincón), puertas y ventanas que se cruzan con su altura
export function ocupadoEn(modelo, w, { y0, y1, fondo, sin }) {
  const E = ejeMuro(w), out = [];
  const suma = (puntos, a, b) => {
    if (a >= y1 - .1 || b <= y0 + .1) return;
    const s = puntos.map(([x, z]) => (x - E.O[0]) * E.u[0] + (z - E.O[1]) * E.u[1]), d = puntos.map(([x, z]) => x * w.n[0] + z * w.n[1] - E.linea);
    if (Math.max(...d) > .5 && Math.min(...d) < fondo - .5) out.push([Math.min(...s), Math.max(...s)]);
  };
  const caja = (x, z, rot, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => { const [dx, dz] = girar(a, b, rot); return [x + dx, z + dz]; });
  for (const m of modelo.modulos || []) {
    if (m.id === sin) continue;
    const e = +m.elevacion || 0;
    suma(caja(+m.x, +m.z, +m.rotacion || 0, 0, +m.ancho, 0, m.tipo === 'esquinero' ? +m.profundidad : fondoTotal(m)), e, e + altoCon(m));
  }
  for (const o of modelo.objetos || []) suma(caja(+o.x, +o.z, +o.rotacion || 0, -o.ancho / 2, o.ancho / 2, -o.fondo / 2, o.fondo / 2), +o.elevacion || 0, (+o.elevacion || 0) + +o.alto);
  for (const v of vanosDe(w)) if (v.antepecho < y1 - .1 && v.antepecho + v.alto > y0 + .1) out.push([v.desde, v.desde + v.ancho]);
  return out.sort((a, b) => a[0] - b[0]);
}
function huecos(modelo, w, franja) {
  const out = []; let x = 0;
  for (const [a, b] of ocupadoEn(modelo, w, franja)) { if (a > x) out.push([x, Math.min(a, w.largo)]); x = Math.max(x, b); }
  if (w.largo > x) out.push([x, w.largo]);
  return out;
}
const medidasComo = (pre, modelo) => { // los basales de cocina toman el alto, zócalo y fondo de los que ya hay, si caben en su rango
  const v = pre.iguala && (modelo.modulos || []).find((m) => m.tipo === 'base' && !m.artefacto && !m.anexo && m.cubierta); if (!v) return {};
  const ok = (x, k) => x >= pre.medidas[k].min && x <= pre.medidas[k].max;
  return { ...(ok(+v.alto, 'alto') ? { alto: +v.alto, zocalo: +v.zocalo || 0 } : {}), ...(ok(+v.profundidad, 'fondo') ? { fondo: +v.profundidad } : {}) };
};
// Arma el predefinido y lo ubica en el primer espacio libre del muro preferido (o de los demás). Si no cabe con su ancho
// de partida, usa el hueco más grande que respete su mínimo. Devuelve { m, muro, notas }
export function ubicarPredefinido(pre, modelo, preferido = null, variante = null) {
  const ws = muros(modelo.espacio).filter((w) => !w.oculto), notas = [], otro = (modelo.modulos || []).find((x) => x.tipo === 'aereo');
  const orden = [...ws.filter((w) => w.i === preferido), ...ws.filter((w) => w.i !== preferido)];
  const medidas = medidasComo(pre, modelo);
  const armar = (ancho, techo) => {
    let med = { ...medidas, ...(ancho ? { ancho } : {}) }, m = armarModulo(pre, med, variante);
    if (pre.tipo === 'aereo') m.elevacion = r1(Math.min(techo, otro ? +otro.elevacion + +otro.alto : TECHO_AEREOS) - m.alto); // alineado por arriba
    else if (+m.alto > techo && techo >= pre.medidas.alto.min) { med = { ...med, alto: techo }; m = armarModulo(pre, med, variante); notas.push(`Quedó de ${cm(techo)} cm de alto, lo que mide el muro.`); }
    return m;
  };
  const poner = (m, w, s) => { const E = ejeMuro(w); m.x = r1(E.O[0] + s * E.u[0]); m.z = r1(E.O[1] + s * E.u[1]); m.rotacion = E.rot; return { m, muro: w.i, notas }; };
  let mejor = null;
  for (const w of orden) {
    notas.length = 0;
    const m = armar(null, +w.alto || 240), libres = huecos(modelo, w, { y0: +m.elevacion, y1: +m.elevacion + altoCon(m), fondo: fondoTotal(m) });
    const h = libres.find(([a, b]) => b - a >= +m.ancho - .05); if (h) return poner(m, w, h[0]);
    const g = libres.reduce((x, y) => (!x || y[1] - y[0] > x[1] - x[0] ? y : x), null);
    if (g && g[1] - g[0] >= pre.medidas.ancho.min && (!mejor || g[1] - g[0] > mejor.ancho)) mejor = { w, s: g[0], ancho: Math.floor((g[1] - g[0]) * 10) / 10 };
  }
  notas.length = 0;
  if (mejor) { const m = armar(mejor.ancho, +mejor.w.alto || 240); notas.push(`No cabía con su ancho de partida: quedó de ${cm(mejor.ancho)} cm, el espacio libre más grande.`); return poner(m, mejor.w, mejor.s); }
  const m = armar(null, 999), L = limites(modelo, { conMuros: true });
  m.x = Number.isFinite(L.x1) && (ws.length || modelo.modulos?.length) ? r1(L.x1 + 10) : 0; m.z = 0;
  if (ws.length) notas.push('No hay un espacio libre en los muros: quedó al lado de la cocina. Muévelo en Planta.');
  return { m, muro: null, notas };
}

// ----- avisos de un mueble puesto: fuera de su rango, cruzado con una ventana o una puerta, o encima de otro -----
export function avisosPredef(m, pre, modelo) {
  const out = [], e = +m.elevacion || 0;
  for (const [k, v] of [['ancho', m.ancho], ['alto', m.alto], ['fondo', m.profundidad]]) {
    const r = pre.medidas[k];
    if (+v < r.min - .05 || +v > r.max + .05) out.push(`El ${NOMBRE_MEDIDA[k]} (${cm(+v)} cm) se sale de su rango: de ${cm(r.min)} a ${cm(r.max)} cm.`);
  }
  for (const w of muros(modelo.espacio)) {
    if (w.oculto) continue;
    const E = ejeMuro(w), giro = Math.abs((((+m.rotacion || 0) - E.rot) % 360 + 540) % 360 - 180);
    if (giro > 1 || Math.abs(+m.x * w.n[0] + +m.z * w.n[1] - E.linea) > 5) continue;
    const s0 = (+m.x - E.O[0]) * E.u[0] + (+m.z - E.O[1]) * E.u[1], s1 = s0 + +m.ancho, cruza = (a, b) => a < s1 - .5 && b > s0 + .5;
    if (s0 < -.5 || s1 > w.largo + .5) out.push('Se sale del muro donde está apoyado.');
    for (const v of vanosDe(w)) if (cruza(v.desde, v.desde + v.ancho) && v.antepecho < e + altoCon(m) - .1 && v.antepecho + v.alto > e + .1) { out.push('Tapa una ventana o una puerta del muro.'); break; }
    const sinVanos = { ...w, vanos: [] };
    if (ocupadoEn(modelo, sinVanos, { y0: e, y1: e + altoCon(m), fondo: fondoTotal(m), sin: m.id }).some(([a, b]) => cruza(a, b))) out.push('Queda encima de otro mueble o electrodoméstico.');
  }
  return out;
}
