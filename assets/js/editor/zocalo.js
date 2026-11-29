// Zócalo con placas por cara (dueño, 2026-11-29). El zócalo es siempre de pino tapa (la estructura) y cada cara puede
// llevar su propia placa: melamina de 15 mm o cholguán / Durolac de 3 mm («durolac:<id>»), guardada en
// materiales['zocalo|<cara>']. La cara de la placa queda en el retiro de siempre y el pino se corre hacia adentro lo que
// mida esa placa. materiales.zocalo con un color básico solo pinta el pino; con una melamina (proyectos anteriores)
// forra el frente y las caras marcadas en zocalo_enchape_*. De aquí salen el dibujo y el despiece.
const CHOL = .3;

export const CARAS_ZOCALO = ['frente', 'izq', 'der', 'atras']; // mueble recto
export const CARAS_ZOCALO_L = ['frente', 'frenteb', 'a', 'b', 'atras', 'atrasb']; // zócalo en L (esquinero o muebles en L)
// Nombres de cada cara en un mueble recto, en un esquinero y en dos muebles unidos en L
export const NOMBRES_ZOCALO = {
  recto: { frente: 'frente', izq: 'costado izquierdo', der: 'costado derecho', atras: 'atrás' },
  esquinero: { frente: 'frente del lado 1', frenteb: 'frente del lado 2', a: 'extremo del lado 1', b: 'extremo del lado 2', atras: 'atrás del lado 1', atrasb: 'atrás del lado 2' },
  union: { frente: 'frente', frenteb: 'frente del mueble en L', a: 'extremo de la esquina', b: 'extremo del mueble en L', atras: 'atrás', atrasb: 'atrás del mueble en L' },
};

export const pinturaZocalo = (m) => { const v = m?.materiales?.zocalo; return String(v || '').startsWith('color:') ? v : null; };
export const esCholguanZocalo = (v) => String(v || '').startsWith('durolac:');
export const espesorPlacaZocalo = (v, T) => (!v ? 0 : esCholguanZocalo(v) ? CHOL : T);
// Material de la placa de una cara (null = pino a la vista)
export function materialCaraZocalo(m, cara) {
  const propio = m?.materiales?.[`zocalo|${cara}`]; if (propio) return propio;
  const general = m?.materiales?.zocalo; if (!general || pinturaZocalo(m)) return null;
  return cara === 'frente' || cara === 'frenteb' || m[`zocalo_enchape_${cara}`] ? general : null;
}
// Pone (o quita, con v = null) la placa de una cara. Deja todas las caras guardadas por separado (así los proyectos
// anteriores pasan al formato nuevo al tocarlos). caras = las que tiene ese mueble.
export function fijarCaraZocalo(m, cara, v, caras) {
  const todas = Object.fromEntries(caras.map((c) => [c, materialCaraZocalo(m, c)]));
  todas[cara] = v;
  const mats = { ...(m.materiales || {}) };
  if (!pinturaZocalo(m)) delete mats.zocalo;
  for (const c of caras) {
    delete m[`zocalo_enchape_${c}`];
    if (todas[c]) mats[`zocalo|${c}`] = todas[c];
    else { delete mats[`zocalo|${c}`]; for (const k of Object.keys(mats)) if (k.startsWith(`zocalo|${c}|canto:`)) delete mats[k]; }
  }
  m.materiales = mats;
}
const leerCaras = (m, caras, T) => {
  const v = Object.fromEntries(caras.map((c) => [c, materialCaraZocalo(m, c)]));
  return { v, e: Object.fromEntries(caras.map((c) => [c, espesorPlacaZocalo(v[c], T)])) };
};
const conMaterial = (placas, { v, e }) => placas.filter((p) => v[p.cara] && p.x1 > p.x0 && p.z1 > p.z0)
  .map((p) => ({ ...p, v: v[p.cara], esp: e[p.cara], largo: Math.max(p.x1 - p.x0, p.z1 - p.z0) }));

// Mueble recto. vis = rectángulo de las caras a la vista (los retiros del panel). Devuelve el pino (más adentro donde hay
// placa) y las placas. Frente y atrás pasan de largo; los costados van entre ambos.
export function placasZocalo(m, vis, T) {
  const c = leerCaras(m, CARAS_ZOCALO, T), { e } = c, { x0, x1, z0, z1 } = vis;
  return {
    x0: x0 + e.izq, x1: x1 - e.der, z0: z0 + e.atras, z1: z1 - e.frente,
    placas: conMaterial([
      { cara: 'frente', x0, x1, z0: z1 - e.frente, z1 },
      { cara: 'izq', x0, x1: x0 + e.izq, z0: z0 + e.atras, z1: z1 - e.frente },
      { cara: 'der', x0: x1 - e.der, x1, z0: z0 + e.atras, z1: z1 - e.frente },
      { cara: 'atras', x0, x1, z0, z1: z0 + e.atras },
    ], c),
  };
}
// Zócalo en L de 6 tablas, con el rincón a la derecha. vis: xa = extremo del lado 1, za = atrás, xw = atrás del lado 2,
// zend = extremo del lado 2, zf = frente del lado 1, xf = frente del lado 2 (todas, caras a la vista). e = espesor del pino.
// El frente del lado 1 llega hasta el rincón y el del lado 2 topa contra él; los extremos topan contra los frentes.
export function marcoZocaloL(m, vis, T, e, nombres) {
  const c = leerCaras(m, CARAS_ZOCALO_L, T), t = c.e;
  const xa = vis.xa + t.a, za = vis.za + t.atras, xw = vis.xw - t.atrasb, zend = vis.zend - t.b, zf = vis.zf - t.frente, xf = vis.xf + t.frenteb;
  const pino = [
    { x0: xa, x1: xw, z0: za, z1: za + e, largo: xw - xa },
    { x0: xa, x1: xf + e, z0: zf - e, z1: zf, largo: xf + e - xa },
    { x0: xf, x1: xw, z0: zend - e, z1: zend, largo: xw - xf },
    { x0: xa, x1: xa + e, z0: za + e, z1: zf - e, largo: zf - za - 2 * e },
    { x0: xw - e, x1: xw, z0: za + e, z1: zend - e, largo: zend - za - 2 * e },
    { x0: xf, x1: xf + e, z0: zf, z1: zend - e, largo: zend - zf - e },
  ].map((tabla, i) => ({ nombre: nombres[i], ...tabla })).filter((tabla) => tabla.largo > 0);
  return {
    pino,
    placas: conMaterial([
      { cara: 'frente', x0: vis.xa, x1: vis.xf + t.frenteb, z0: zf, z1: vis.zf },
      { cara: 'frenteb', x0: vis.xf, x1: xf, z0: vis.zf, z1: vis.zend },
      { cara: 'atras', x0: vis.xa, x1: vis.xw, z0: vis.za, z1: za },
      { cara: 'atrasb', x0: xw, x1: vis.xw, z0: za, z1: vis.zend },
      { cara: 'a', x0: vis.xa, x1: xa, z0: za, z1: zf },
      { cara: 'b', x0: xf, x1: xw, z0: zend, z1: vis.zend },
    ], c),
  };
}
// Cantos a la vista de una placa (el canto va en las puntas que nada tapa). hay = caras que llevan placa.
export function cantosPlacaZocalo(cara, hay) {
  const n = { frente: (hay.izq ? 0 : 1) + (hay.der ? 0 : 1), izq: hay.frente ? 0 : 1, der: hay.frente ? 0 : 1 };
  return { ancho: 0, alto: n[cara] ?? (hay.izq ? 0 : 1) + (hay.der ? 0 : 1) };
}
export const cantosPlacaZocaloL = (cara, hay) => ({ ancho: 0, alto: cara === 'atras' ? (hay.a ? 0 : 1) : cara === 'atrasb' ? (hay.b ? 0 : 1) : 1 });
// La placa como pieza de corte (melamina con sus cantos, o cholguán sin canto). add = el de despiece.js
export function piezaPlacaZocalo(add, p, nombre, alto, cantos, colorCholguan) {
  const k = `zocalo|${p.cara}`, largo = Math.round(p.largo * 10) / 10, h = Math.round(alto * 10) / 10, mid = String(p.v).replace(/^(durolac|liston):/, '');
  if (esCholguanZocalo(p.v)) add(k, `Enchape del zócalo, ${nombre} (cholguán 3 mm sobre el pino)`, `cholguan:${colorCholguan(mid)}`, largo, h, undefined, 'cholguan');
  else add(k, `Enchape del zócalo, ${nombre} (melamina 15 mm sobre el pino)`, mid, largo, h, cantos);
}
