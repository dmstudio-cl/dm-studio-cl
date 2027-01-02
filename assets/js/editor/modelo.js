// Modelo de mueble por capas y su dibujo en CSS 3D (1 unidad = 1 cm).
//
// Formato (compatible con los "modulos" del portal / three/mueble.js):
// {
//   nombre, frente: <id melamina>,
//   modulos: [{
//     id, nombre, tipo, ancho, alto, profundidad, zocalo, x, elevacion, z, cubierta,
//     tablero,                                        // espesor de la melamina en mm (15 normal, 18 a veces)
//     materiales: { [pieza]: idMaterial },            // material propio de una pieza (editor): 'f|col|fila', 'cuerpo|izq', 'zocalo'…
//     quitar: ['piso', 'techo', 'fondo', 'izq', 'der'], // tableros del cuerpo que no lleva
//     zocalo_retiro,                                  // cm que el zócalo queda hacia adentro desde el frente
//     zocalo_atras, zocalo_izq, zocalo_der,           // retiros del marco del zócalo hacia la pared y los costados
//     vuelo_frente, vuelo_atras, vuelo_izq, vuelo_der, // cuánto sobresale la cubierta del cuerpo (barra de desayuno)
//     costados_atras,                                  // cm que los costados se alargan hacia atrás, hasta el piso (hueco para sillas)
//     luces: [{ id, en: 'modulo' | 'f|col|fila', lado: arriba|abajo|izq|der|atras, tono: calida|neutra|fria, intensidad }]
//     columnas: [{ ancho, frentes: [{ tipo, alto, bisagra, repisas, hojas }] }],   // hojas: puertas de la sección (puerta_doble)   // de izq. a der. / de arriba a abajo
//     tiradores: [{ id, modelo, color, col, fila, dx, dy, rot }],  // dx,dy: cm desde el centro del frente
//   }]
// }
// Capas: zócalo → cuerpo (costados, piso, techo, fondo) → frentes (puertas, cajones…) → tiradores → cubierta.

import { fondoAcabado } from '../css3d/acabados.js';
import { ubicacionesTirador, margenTirador } from './tirador-auto.js';
import { dibujarObjeto, dibujarTapaConservadora, OBJETOS } from './objetos.js';
import { ARTEFACTOS, cubiertaCoccion, acabado, cubaDe, escurridorDe, partesLavaplatos, caladosLavaplatos, ajustarArtefacto, agujeroDe } from './artefactos.js';
import { dibujarEsquinero, geoEsquinero, zonasCubiertaEsq } from './esquinero.js';
import { placasZocalo, marcoZocaloL, pinturaZocalo } from './zocalo.js';
import { esSub, frenteDe, recorrer, codigoDivision } from './secciones.js';
import { BLANCA } from './colores.js';
import { rincones, dibujarRincon } from './rincon.js';
import { apoyoMovil } from './sitios.js';
import { APERTURA } from './herrajes.js';
import { planPiston, PISTON_25, APOYO_ABAJO } from './pistones.js';

export const T = 1.5;     // espesor de tablero por defecto: melamina de 15 mm
export const tablero = (m) => (+m?.tablero || 15) / 10; // espesor del módulo en cm (15 o 18 mm)
export const MAX_HOJA = 60; // ancho máximo de una hoja de puerta (cm): más ancha daña las bisagras
export const MAX_HOJA_BRAZO = 60; // en el brazo de un esquinero se puede pedir 1 sola puerta hasta este ancho (como la del esquinero)
// Hojas de una sección con puertas (puerta_doble): al menos 2 y las necesarias para no pasar de 60 cm cada una
export const hojasMin = (w) => Math.max(2, Math.ceil(w / MAX_HOJA - 1e-6));
export const hojasDe = (fr, w) => Math.max(hojasMin(w), Math.round(+fr?.hojas || 0));
export const GAP = .3;    // luz entre frentes
// Cajón vertical de tablas (dueño, 2026-11-29): un cajón con armazón abierto y travesaños (alto estándar 10 cm)
export const esTablas = (f) => f?.tipo === 'cajon' && f.caja === 'tablas';
export const TRAVESANO = 10;
// Especiero (dueño, 2026-11-29): como el de tablas, con repisas; cada nivel lleva una baranda (travesaño) a cada lado
export const esEspeciero = (f) => f?.tipo === 'cajon' && f.caja === 'especiero';
// Basurero extraíble (dueño, 2026-12-12; Kutz de Imperial 133952): herraje de 26 × 41,8 × 48 cm, 2 tarros (20 + 10 L) sobre su propio bastidor y
// correderas; el frente de melamina va fijo a su bandeja. Solo entra en una sección de 26 cm interiores y 43,8 cm de alto libre.
export const BASURERO = { ancho: 26, alto: 41.8, largo: 48, altoLibre: 43.8, tol: .5, salida: 45 };
// Cajón con tachos sueltos (dueño, 2026-12-12, fotos de Houseware): caja de cajón normal con 2 tachos que se ajustan al interior (referencia, sin precio).
export const TACHO = { alto: 36, holgura: 1, tira: 10, tira2_desde: 20 }; // costados en 2 tiras de 10 cm: una sobre la base y otra desde los 20 cm
export const esTachos = (f) => f?.tipo === 'cajon' && f.caja === 'tachos';
export const esBasurero = (f) => f?.tipo === 'cajon' && f.caja === 'basurero';
export const esExtraible = (f) => esTablas(f) || esEspeciero(f); // extraíbles verticales: 3 rieles y tirador vertical
export const nivelesEspeciero = (f) => Math.max(2, Math.min(4, Math.round(+f?.niveles || 3)));
// alto = lo que hay sobre la base de la caja. Las barandas no pasan del alto de un nivel; topa = el travesaño de arriba
// (el del tercer riel) se cruza con la baranda del último nivel y tiene que ir encima
export function repartoEspeciero(f, alto) {
  const n = nivelesEspeciero(f), paso = alto / n, tr = Math.min(Math.max(3, +f.travesano || TRAVESANO), Math.floor(paso * 10) / 10);
  return { n, paso, tr, topa: 2 * tr > paso + .05 };
}
// Puerta escondida (dueño, 2026-11-29): abre con 2 bisagras rectas sobre una tira de 10 cm que va en correderas, y se
// guarda en un bolsillo de 5 cm libres junto al costado de las bisagras (una división interior de 15 mm lo forma)
export const esEscondida = (f) => (f?.tipo === 'puerta' || f?.tipo === 'puerta_doble') && !!f.escondida;
export const BOLSILLO = 5, TIRA = 10;
// Puerta abatible (bisagras arriba o abajo); una sección ancha lleva varias hojas abatibles, una al lado de otra
export const esAbatible = (f) => (f?.tipo === 'puerta' || f?.tipo === 'puerta_doble') && (f.bisagra === 'arriba' || f.bisagra === 'abajo');
// Reparte el ancho del mueble en n puertas de la MISMA medida final. Cada puerta pierde 1,5 mm hacia cada vecino
// (3 mm de luz entre hojas) y nada hacia afuera, así que las columnas de los extremos quedan 1,5 mm más angostas que
// las del medio. divisiones: 'cada' (una división entre cada puerta) o 'pares' (una división cada 2 puertas: cada
// par es una sección de 2 hojas que abren hacia afuera; con 2 puertas, sin división). Las puertas sueltas abren hacia
// el centro del mueble; después se cambia con «Bisagra» en cada una. Devuelve la medida final de cada puerta (cm).
export function repartirPuertas(m, n, divisiones = 'cada') {
  const W = +m.ancho, H = +m.alto, Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0);
  n = Math.max(1, Math.round(n));
  const d = (W - (n - 1) * GAP) / n;
  const grupos = divisiones === 'pares' ? [...Array(Math.floor(n / 2)).fill(2), ...(n % 2 ? [1] : [])] : Array(n).fill(1);
  const repisas = m.columnas?.[0]?.frentes?.find((f) => f.tipo !== 'cajon')?.repisas;
  let i0 = 0; // índice de la primera puerta del grupo
  m.columnas = grupos.map((k, gi) => {
    const ancho = k * d + (k - 1) * GAP + (gi > 0 ? GAP / 2 : 0) + (gi < grupos.length - 1 ? GAP / 2 : 0);
    const fr = k === 1 ? { tipo: 'puerta', alto: H - Z, bisagra: i0 + .5 <= n / 2 ? 'izquierda' : 'derecha' } : { tipo: 'puerta_doble', alto: H - Z, hojas: k };
    if (repisas != null) fr.repisas = repisas;
    i0 += k;
    return { ancho: Math.round(ancho * 1000) / 1000, frentes: [fr] };
  });
  return d;
}
export const CT = 3.8;    // espesor de cubierta
// Cubierta de sinterizado (dueño, 2026-12-25): terciado estructural de 15 mm + pegamento (~5 mm) + sinterizado de 12 mm = 3 cm.
// Lleva una tira frontal (regrueso) de 4 cm como mínimo, unida a 45° con el sinterizado de la cubierta: al terciado se le
// descuentan 12 mm donde hay regrueso. Los frentes bajan lo justo para dejar 2 cm de aire bajo la tira o el reborde (arribaFrentes).
// El respaldo (opcional) mide 6 cm como mínimo y cada pieza cabe en la plancha de sinterizado de 320 × 160 cm.
export const CT_SIN = 3, REGRUESO_MIN = 4, RESPALDO_MIN = 6, RESPALDO_STD = 10, LUZ_PUERTA_CUB = 2, GROSOR_SIN = 1.2;
export const PLANCHA_SIN = { largo: 320, ancho: 160 };
export const sinterizada = (m) => !!m?.cubierta && !m.artefacto && !!m.cubierta_sinterizada;
export const espesorCub = (m) => (sinterizada(m) ? CT_SIN : CT);
// Reborde por canto (dueño, 2026-12-29): faldón que cuelga bajo el canto elegido de la cubierta; alto total visible desde 4 cm
// (como el regrueso) hasta 30; 0 = sin reborde. m.cubierta_reborde = { frente, atras, izq, der }. Por ahora solo dibujo: no cobra.
export const REBORDE_MIN = 4, REBORDE_MAX = 30;
export const rebordeDe = (m, lado) => { const v = +m?.cubierta_reborde?.[lado]; return v > 0 ? Math.min(REBORDE_MAX, Math.max(REBORDE_MIN, v)) : 0; };
export const regruesoDe = (m) => Math.max(REGRUESO_MIN, +m?.cubierta_regrueso || REGRUESO_MIN);
export const respaldoAlto = (m) => Math.max(RESPALDO_MIN, +m?.cubierta_respaldo_alto || RESPALDO_STD);
// cuánto bajan los frentes del borde superior: 7 cm bajo una cubierta común, 1 cm sin cubierta; con sinterizado, lo que sobresale
// la tira (regrueso − 3 cm de cubierta) más 1 cm de aire
// Una sección dentro de un esquinero con sinterizado trae `anexo.sin_regrueso` (el regrueso del esquinero): sus frentes suben igual que los del esquinero
export const arribaFrentes = (m, anexo) => {
  if (!(m?.cubierta || anexo?.bajo_cubierta)) return 1;
  const r1 = (v) => Math.round(v * 10) / 10;
  // lo que cuelga bajo el borde del mueble en el frente: regrueso (sinterizado) o reborde del canto delantero, el que baje más
  const colgante = Math.max(sinterizada(m) ? regruesoDe(m) - CT_SIN : 0, m.tipo !== 'esquinero' && m.cubierta ? rebordeDe(m, 'frente') - espesorCub(m) : 0, +anexo?.sin_regrueso > 0 ? +anexo.sin_regrueso - CT_SIN : 0, 0);
  // regla del dueño (2026-12-29): siempre 2 cm de aire bajo la línea de la cubierta o de su regrueso/reborde; sin nada colgando, 7 cm bajo una cubierta común
  return r1(colgante > 0 ? Math.max(colgante + LUZ_PUERTA_CUB, sinterizada(m) || anexo?.sin_regrueso > 0 ? 0 : 7) : 7);
};
export const OVER = 6;    // vuelo frontal de la cubierta desde la cara de las puertas (regla del estudio: cubierta = cuerpo + 7,8 cm)
export const CHOLGUAN = .3; // trasera de cholguán (3 mm), dentro de la profundidad del módulo

export const TIPOS_FRENTE = {
  puerta: 'Puerta',
  puerta_doble: 'Puertas (2 o más hojas)',
  cajon: 'Cajón',
  panel: 'Panel fijo',
  abierto: 'Abierto (sin puerta)',
};

// ----- Biblioteca de tiradores prehechos -----
// Cada pieza es una caja en coordenadas locales del tirador: x a lo largo, y vertical, z hacia afuera
// del frente (0 = superficie del frente). rot = 0 → horizontal.
// cc = distancia entre centros (cm); g = grosor del tubo (cm). La barra sobresale 1,5 cm a cada lado de las patas.
const barra = (cc, g = 1) => ({
  nombre: `Barra ${Math.round(cc * 10)} mm`, largo: cc + 3,
  piezas: [
    { w: cc + 3, h: g, d: g, x: 0, y: 0, z: 2.4 + g / 2 },
    { w: g, h: g, d: 2.4, x: -cc / 2, y: 0, z: 1.2 },
    { w: g, h: g, d: 2.4, x: cc / 2, y: 0, z: 1.2 },
  ],
});
// Perilla o botón de diámetro d (cm)
const perilla = (d) => ({
  nombre: `Perilla ${Math.round(d * 10)} mm`, largo: d,
  piezas: [{ w: d, h: d, d: 1.2, x: 0, y: 0, z: 2 }, { w: d * .55, h: d * .55, d: 1.6, x: 0, y: 0, z: .8 }],
});
export const TIRADORES = {
  'barra-96': barra(9.6),
  'barra-128': barra(12.8),
  'barra-192': barra(19.2),
  'barra-320': barra(32),
  boton: { nombre: 'Botón', largo: 2.6, piezas: [{ w: 2.2, h: 2.2, d: 1.2, x: 0, y: 0, z: 2 }, { w: 1.2, h: 1.2, d: 1.6, x: 0, y: 0, z: .8 }] },
  canto: { nombre: 'Tirador de canto', largo: 15, piezas: [{ w: 15, h: .5, d: 2, x: 0, y: 0, z: 1 }, { w: 15, h: 1.6, d: .5, x: 0, y: .55, z: 2 }] },
  perfil: { nombre: 'Perfil gola 40 cm', largo: 40, piezas: [{ w: 40, h: 1.4, d: 1.8, x: 0, y: 0, z: .9 }] },
  concha: { nombre: 'Concha', largo: 9, piezas: [{ w: 9, h: 3.2, d: .7, x: 0, y: 0, z: .35 }, { w: 7, h: .8, d: 1.4, x: 0, y: -1.2, z: 1 }] },
};
export const COLORES_TIRADOR = { negro: '#151312', acero: '#a9aaa7', dorado: '#b8975a', blanco: '#e8e6e1' };

// Modelo de tirador por su nombre: los de la biblioteca, o a escala según medidas del catálogo:
// 'barra-<cc mm>[-<grosor mm>]' (ej. barra-160-12) y 'boton-<diámetro mm>' (ej. boton-25).
const TIR_CACHE = {};
export function tiradorDef(id) {
  if (!id) return null;
  if (TIRADORES[id]) return TIRADORES[id];
  if (TIR_CACHE[id]) return TIR_CACHE[id];
  let m = /^barra-(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/.exec(id);
  if (m) return (TIR_CACHE[id] = barra(+m[1] / 10, m[2] ? +m[2] / 10 : 1));
  m = /^boton-(\d+(?:\.\d+)?)$/.exec(id);
  if (m) return (TIR_CACHE[id] = perilla(+m[1] / 10));
  return null;
}
// Nombre del modelo a escala para un tirador del catálogo { forma, largo (cm), grosor (cm) }
export function modeloCatalogo(t) {
  const mm = (v) => Math.round(+v * 10);
  if (t?.forma === 'boton') return +t.largo > 0 && +t.largo <= 8 ? `boton-${mm(t.largo)}` : 'boton'; // sin diámetro real: el botón estándar
  if (t?.forma === 'perfil') return 'perfil';
  return `barra-${mm(+t?.largo || 16)}${+t?.grosor > 0 ? `-${mm(t.grosor)}` : ''}`;
}

// ----- utilidades de datos -----
let nid = 0;
export const uid = (p = 'm') => `${p}${Date.now().toString(36)}${(nid++).toString(36)}`;

export function nuevoModulo({ x = 0, pz = 0, rotacion = 0, elevacion = 0, ancho = 60, alto = 85, profundidad, zocalo } = {}) {
  const aereo = elevacion > 100;
  const z = aereo ? 0 : (zocalo ?? 10);
  return {
    id: uid(), nombre: aereo ? 'Aéreo' : 'Módulo', tipo: aereo ? 'aereo' : 'base',
    ancho, alto, profundidad: profundidad ?? (aereo ? 35 : 58), zocalo: z, zocalo_retiro: 5,
    x, elevacion, z: pz, rotacion, cubierta: false,
    columnas: [{ ancho, frentes: [{ tipo: ancho > MAX_HOJA ? 'puerta_doble' : 'puerta', alto: alto - z, bisagra: 'izquierda' }] }],
    tiradores: [],
  };
}

// Celdas (frentes) de un módulo en coordenadas locales: x desde el costado izquierdo, y desde el piso.
// Cada celda: { col, fila, x, y, w, h } con x,y = centro. Misma lógica que three/mueble.js.
// ----- placas de 15 mm agregadas por fuera (dueño, 2026-11-28): m.placas = [{ id, lado }] con lado = izq | der | atras |
// sup | inf. La medida del mueble es la definitiva: cada placa le quita 1,5 cm al cuerpo hacia adentro. Su material
// es m.materiales['placa|<id>'] (sin él, la melamina general). Tiene el tamaño de la cara donde se agregó.
export const PLACA = 1.5;
export const NOMBRE_PLACA = { izq: 'costado izquierdo', der: 'costado derecho', atras: 'atrás', sup: 'arriba', inf: 'abajo', a: 'extremo del lado 1', b: 'extremo del lado 2', atras_b: 'atrás del lado 2' };
// Esquinero: lado = a | b (las puntas de cada lado) | atras (trasera del lado 1) | atras_b (trasera del lado 2)
export const nombrePlaca = (m, l) => (m?.tipo === 'esquinero' && l === 'atras' ? 'atrás del lado 1' : NOMBRE_PLACA[l] || l);
const red = (v) => Math.round(v * 1000) / 1000;
// El cuerpo del mueble sin sus placas: { m: copia achicada, dx, dy, dz = dónde parte dentro del mueble }
export function cuerpoDe(m) {
  const ps = m?.placas;
  if (!ps?.length || m.artefacto) return { m, dx: 0, dy: 0, dz: 0 };
  const n = (l) => ps.filter((p) => p.lado === l).length * PLACA;
  if (m.tipo === 'esquinero') { // las puntas acortan su lado; una trasera acorta el fondo de ese lado (y el otro lado)
    const g = geoEsquinero({ ...m, placas: undefined }), izq = m.esquina === 'izq';
    const b = { ...m, ancho: red(+m.ancho - n('a') - n('atras_b')), profundidad: red(+m.profundidad - n('b') - n('atras')), fondo_a: red(g.fa - n('atras')), fondo_b: red(g.fb - n('atras_b')) };
    delete b.placas;
    for (const [l, k] of [['a', 'cuerpo|izq'], ['b', 'cuerpo|der']]) if (n(l) && !b.materiales?.[k]) b.materiales = { ...(b.materiales || {}), [k]: BLANCA };
    return { m: b, dx: izq ? n('atras_b') : n('a'), dy: 0, dz: n('atras') };
  }
  const b = { ...m, ancho: red(+m.ancho - n('izq') - n('der')), profundidad: red(+m.profundidad - n('atras')), alto: red(+m.alto - n('sup') - n('inf')) };
  delete b.placas;
  // el costado tapado por una placa ya no se ve: va en blanco, salvo que tenga su propio material
  for (const l of ['izq', 'der']) if (n(l) && !b.materiales?.[`cuerpo|${l}`]) b.materiales = { ...(b.materiales || {}), [`cuerpo|${l}`]: BLANCA };
  return { m: b, dx: n('izq'), dy: n('inf'), dz: n('atras') };
}
// Cajas de las placas en coordenadas del mueble (completo): x ancho, y alto desde su base, z fondo desde atrás.
// Costados: desde la base del cuerpo hasta arriba y todo el fondo (las puertas quedan por delante).
export function cajasPlacas(m) {
  if (!m?.placas?.length || m.artefacto) return [];
  const W = +m.ancho, H = +m.alto, D = +m.profundidad, Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0), c = cuerpoDe(m), n = {};
  if (m.tipo === 'esquinero') { // medidas con el rincón a la derecha y, si está a la izquierda, en espejo
    const g = geoEsquinero({ ...m, placas: undefined }), izq = m.esquina === 'izq', tot = (l) => m.placas.filter((p) => p.lado === l).length * PLACA;
    return m.placas.map((p) => {
      const k = (n[p.lado] = (n[p.lado] || 0) + 1) - 1, a = k * PLACA, b = a + PLACA;
      const q = {
        a: { x0: a, x1: b, y0: Z, y1: H, z0: 0, z1: g.fa }, b: { x0: W - g.fb, x1: W, y0: Z, y1: H, z0: D - b, z1: D - a },
        atras: { x0: tot('a'), x1: W, y0: Z, y1: H, z0: a, z1: b }, // la del lado 1 pasa hasta el rincón
        atras_b: { x0: W - b, x1: W - a, y0: Z, y1: H, z0: tot('atras'), z1: D - tot('b') }, // la del lado 2 topa contra ella
      }[p.lado];
      return q && { p, ...q, ...(izq ? { x0: W - q.x1, x1: W - q.x0 } : {}) };
    }).filter(Boolean);
  }
  const x0 = c.dx, x1 = c.dx + c.m.ancho;
  return m.placas.map((p) => {
    const k = (n[p.lado] = (n[p.lado] || 0) + 1) - 1, a = k * PLACA, b = a + PLACA; // varias en el mismo lado: de afuera hacia adentro
    const caja = {
      izq: { x0: a, x1: b, y0: Z, y1: H, z0: 0, z1: D },
      der: { x0: W - b, x1: W - a, y0: Z, y1: H, z0: 0, z1: D },
      atras: { x0, x1, y0: Z, y1: H, z0: a, z1: b },
      sup: { x0, x1, y0: H - b, y1: H - a, z0: c.dz, z1: D },
      inf: { x0, x1, y0: Z + a, y1: Z + b, z0: c.dz, z1: D },
    }[p.lado];
    return caja && { p, ...caja };
  }).filter(Boolean);
}

export function celdas(m) {
  if (m?.tipo === 'esquinero') return []; // el esquinero tiene sus propios frentes (esquinero.js)
  m = cuerpoDe(m).m; // con placas, las columnas se reparten en el cuerpo
  const W = +m.ancho, H = +m.alto, Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0);
  const cols = m.columnas?.length ? m.columnas : [{ ancho: W, frentes: [{ tipo: 'puerta', alto: H - Z }] }];
  const sumW = cols.reduce((a, c) => a + (+c.ancho || 0), 0) || W;
  const kx = W / sumW;
  const out = [];
  let x0 = 0;
  cols.forEach((col, ci) => {
    const cw = (+col.ancho || 0) * kx;
    const frentes = col.frentes?.length ? col.frentes : [{ tipo: 'puerta', alto: H - Z }];
    recorrer(frentes, x0, cw, H, H - Z, 0, ({ fr, fila, x0: sx, w, y0, y1, h }) => { // también las secciones dentro de secciones
      if (esSub(fr)) return;
      const repisas = fr.repisas != null && fr.repisas !== '' ? Math.max(0, Math.round(+fr.repisas) || 0) : fr.tipo === 'abierto' ? 1 : 0;
      const hojas = fr.tipo === 'puerta_doble' ? hojasDe(fr, w) : 1;
      out.push({ col: ci, fila, tipo: fr.tipo || 'puerta', repisas, hojas, x: sx + w / 2, y: y1 - h / 2, w, h, x0: sx, x1: sx + w, y0, y1 });
    });
    x0 += cw;
  });
  if (esBrazo(m)) { // lo que se afirma del lado del rincón termina en su división, antes del final del brazo
    const der = ladoRincon(m) === 'der', n = insetBrazo(m);
    for (const c of n ? out : []) {
      const f = frenteDe(m, c.col, c.fila);
      if (!(der ? c.x1 > W - .05 : c.x0 < .05) || !apoyaRincon(m, f)) continue;
      if (der) c.x1 -= n; else c.x0 += n;
      c.w = c.x1 - c.x0; c.x = c.x0 + c.w / 2; if (c.tipo === 'puerta_doble') c.hojas = hojasDe(f, c.w);
    }
  }
  return out;
}
// ----- brazo de un esquinero armado como basal (dueño, 2026-11-29) -----
// La puerta de ese lado pasa a ser un mueble con las reglas de un basal. Del lado del rincón no tiene costado: donde algo
// necesita afirmarse (cajón, hueco, 2 hojas o una puerta con la bisagra a ese lado) lleva una división solo en esa fila, con
// la horizontal fija debajo o encima; el resto queda abierto al rincón. Los cajones dejan el espacio para no topar con el
// tirador de la otra puerta, tapado con una tira del color del frente.
export const esBrazo = (m) => !!m?.anexo?.brazo;
export const ladoRincon = (m) => (m.anexo.fuera === 'izq' ? 'der' : 'izq');
// Desde el final del brazo hasta el centro de la división. «franja» = del canto del cajón a la puerta del otro brazo.
// Sin franja (space corner: el cajón vecino va en el mismo plano) es 0: la división va al ras del final, como un costado
export function insetBrazo(m) {
  const T = tablero(m), franja = m.franja != null && m.franja !== '' ? Math.max(0, +m.franja || 0) : +m.anexo?.franja || 0;
  return franja > 0 ? Math.max(T / 2, Math.round((franja - (+m.anexo?.rincon || .3) - .15) * 10) / 10) : 0;
}
export function apoyaRincon(m, fr) {
  const der = ladoRincon(m) === 'der';
  if (esSub(fr)) { const c = fr.columnas[der ? fr.columnas.length - 1 : 0]; return (c.frentes || []).some((f) => apoyaRincon(m, f)); }
  if (esAbatible(fr)) return false; // cuelga de arriba o de abajo
  const tipo = fr?.tipo || 'puerta';
  return tipo !== 'puerta' || fr?.bisagra === (der ? 'derecha' : 'izquierda') || +fr?.repisas > 0; // sus repisas necesitan dónde apoyarse
}
// Divisiones verticales del brazo (una por cada tramo que se afirma) y su tira de ajuste: { i, x, y0, y1, piso, tope, tira }
export function apoyosBrazo(m) {
  if (!esBrazo(m)) return [];
  const b = cuerpoDe(m).m, Z = +b.zocalo || 0, H = +b.alto, W = +b.ancho, T = tablero(b), der = ladoRincon(b) === 'der', n = insetBrazo(b);
  const borde = der ? W - n : n, x = n ? borde : der ? W - T / 2 : T / 2; // borde de las secciones que se afirman y centro de la división
  const hs = divisionesH(m), corte = (y) => hs.some((d) => Math.abs(d.y - y) < .05 && (der ? d.x1 > x - .05 : d.x0 < x + .05));
  const tramos = [];
  for (const c of celdas(m).filter((k) => Math.abs((der ? k.x1 : k.x0) - borde) < .05 && apoyaRincon(b, frenteDe(b, k.col, k.fila))).sort((p, q) => p.y0 - q.y0)) {
    const u = tramos[tramos.length - 1];
    if (u && Math.abs(u.y1 - c.y0) < .05 && !corte(c.y0)) u.y1 = c.y1; else tramos.push({ y0: c.y0, y1: c.y1 });
  }
  return tramos.map((t, i) => {
    const piso = t.y0 <= Z + .05, tope = t.y1 >= H - .05;
    return { i, x, der, piso, tope, y0: piso ? Z + T : t.y0 + (corte(t.y0) ? T / 2 : 0), y1: tope ? H : t.y1 - (corte(t.y1) ? T / 2 : 0), fy0: t.y0, fy1: t.y1, tira: n ? Math.round((n - .15) * 10) / 10 : 0 };
  });
}

// ----- luces LED (ilusión en CSS: una tira que brilla y un halo con degradado que suma luz) -----
export const TONOS_LUZ = { calida: ['Cálida (2700 K)', '255, 176, 96'], neutra: ['Neutra (4000 K)', '255, 232, 196'], fria: ['Fría (6500 K)', '196, 222, 255'] };
export const LADOS_LUZ = { arriba: 'Arriba', abajo: 'Abajo', izq: 'Izquierda', der: 'Derecha', atras: 'Atrás' };
function dibujarLuz(G, m, L, { T, W, H, D, Z, cs }) {
  const rgb = (TONOS_LUZ[L.tono] || TONOS_LUZ.calida)[1], a = Math.max(.15, Math.min(1, L.intensidad == null ? .8 : +L.intensidad));
  const c = (k) => `rgba(${rgb}, ${Math.min(1, k * a).toFixed(2)})`;
  const halo = (dir) => (dir === 'radial' ? `radial-gradient(ellipse at 50% 50%, ${c(.7)}, ${c(.22)} 45%, rgba(${rgb}, 0) 72%)`
    : `linear-gradient(${dir}, ${c(.8)}, ${c(.3)} 35%, rgba(${rgb}, 0) 90%)`);
  const caja = (b, bg, caras) => G.box({ ...b, tex: { bg }, emisiva: true, ...(caras ? { caras } : {}) });
  const tira = (b) => caja(b, `linear-gradient(rgb(255, 255, 255), rgb(${rgb}))`);
  if (L.en === 'modulo') { // luz del mueble completo
    if (L.lado === 'abajo') { tira({ w: W - 4, h: .6, d: 1.2, x: W / 2, y: -.4, z: D - 5 }); caja({ w: W, h: 70, d: .01, x: W / 2, y: -35, z: .25 }, halo('to bottom'), ['front']); }
    if (L.lado === 'arriba') { tira({ w: W - 4, h: .6, d: 1.2, x: W / 2, y: H + .4, z: D - 5 }); caja({ w: W, h: 60, d: .01, x: W / 2, y: H + 30, z: .25 }, halo('to top'), ['front']); }
    if (L.lado === 'atras') caja({ w: W + 50, h: H + 40, d: .01, x: W / 2, y: H / 2, z: -.4 }, halo('radial'), ['front']);
    if (L.lado === 'izq') caja({ w: 50, h: H, d: .01, x: -25, y: H / 2, z: .25 }, halo('to left'), ['front']);
    if (L.lado === 'der') caja({ w: 50, h: H, d: .01, x: W + 25, y: H / 2, z: .25 }, halo('to right'), ['front']);
    return;
  }
  if (L.en === 'cubierta') { // bajo el vuelo de la cubierta (ej. el lado de las sillas de una isla): ilumina el costado del mueble
    const cb = cubiertaDe(m), yt = H - .4, alto = H - Z, g = halo('to bottom');
    if (L.lado === 'atras') { tira({ w: W - 4, h: .6, d: 1.2, x: W / 2, y: yt, z: -1.5 }); caja({ w: W, h: alto, d: .01, x: W / 2, y: Z + alto / 2, z: -.15 }, g, ['back']); }
    if (L.lado === 'frente') { tira({ w: W - 4, h: .6, d: 1.2, x: W / 2, y: yt, z: cb.z1 - 2 }); caja({ w: W, h: alto, d: .01, x: W / 2, y: Z + alto / 2, z: D + T + .2 }, g, ['front']); }
    if (L.lado === 'izq') { tira({ w: 1.2, h: .6, d: D - 4, x: -1.5, y: yt, z: D / 2 }); caja({ w: .01, h: alto, d: D, x: -.15, y: Z + alto / 2, z: D / 2 }, g, ['left']); }
    if (L.lado === 'der') { tira({ w: 1.2, h: .6, d: D - 4, x: W + 1.5, y: yt, z: D / 2 }); caja({ w: .01, h: alto, d: D, x: W + .15, y: Z + alto / 2, z: D / 2 }, g, ['right']); }
    return;
  }
  // Dentro de una sección: una luz por espacio (el hueco entre dos repisas), montada arriba de ese espacio
  // ("bajo la repisa"). esp = índice del espacio desde abajo (0 = sobre la base); sin esp = el espacio de arriba.
  const [, col, fila] = String(L.en).split('|').map(Number), k = cs.find((x) => x.col === col && x.fila === fila); if (!k) return;
  const xa = k.x0 + (k.x0 < .05 ? T : T / 2), xb = k.x1 - (k.x1 > W - .05 ? T : T / 2);
  const ya = k.y0 + (k.y0 <= Z + .05 ? T : T / 2), yb = k.y1 - (k.y1 >= H - .05 ? T : T / 2);
  const reps = nivelesRepisa(k), bordes = [ya, ...reps.flatMap((y) => [y - T / 2, y + T / 2]), yb]; // [piso, techo] de cada espacio
  const n = reps.length, e = Math.max(0, Math.min(n, L.esp == null ? n : +L.esp));
  const y0 = bordes[2 * e], y1 = bordes[2 * e + 1], w = xb - xa, h = y1 - y0, xm = (xa + xb) / 2, ym = (y0 + y1) / 2;
  if (h < 1) return;
  const lado = L.lado || 'arriba', zf = D - 4;
  const fondo = (dir) => caja({ w, h, d: .01, x: xm, y: ym, z: .75 }, halo(dir), ['front']);
  const piso = (y, cara) => caja({ w, h: .01, d: D - 1.5, x: xm, y, z: (D - 1.5) / 2 + .6 }, halo('radial'), [cara]);
  if (lado === 'arriba') { tira({ w: w - 1, h: .5, d: 1.2, x: xm, y: y1 - .35, z: zf }); fondo('to bottom'); piso(y0 + .06, 'top'); }
  if (lado === 'abajo') { tira({ w: w - 1, h: .5, d: 1.2, x: xm, y: y0 + .35, z: zf }); fondo('to top'); piso(y1 - .06, 'bottom'); }
  if (lado === 'izq') { tira({ w: .5, h: h - 1, d: 1.2, x: xa + .35, y: ym, z: zf }); fondo('to right'); }
  if (lado === 'der') { tira({ w: .5, h: h - 1, d: 1.2, x: xb - .35, y: ym, z: zf }); fondo('to left'); }
  if (lado === 'atras') { tira({ w: w - 2, h: .5, d: .6, x: xm, y: y1 - 1, z: 1.2 }); fondo('radial'); piso(y0 + .06, 'top'); }
}

// ----- luz sobre cualquier placa (dueño, 2026-11-29): él decide dónde integrarla -----
// L.en = 'p:<ref de la placa sin el id del mueble>' · L.cara = cara de la placa · L.pos = dónde va la tira a lo ancho
// de esa cara ('inicio' | 'centro' | 'fin') · L.giro = la tira a lo corto en vez de a lo largo
export const CARAS_LUZ = { top: ['Arriba', [0, 1, 0]], bottom: ['Abajo', [0, -1, 0]], left: ['Izquierda', [-1, 0, 0]], right: ['Derecha', [1, 0, 0]], front: ['Adelante', [0, 0, 1]], back: ['Atrás', [0, 0, -1]] };
// Ejes de la tira en una cara: u = a lo largo de la tira, v = a lo ancho de la cara (0 = x, 1 = y, 2 = z)
export function ejesLuz(tam, cara, giro) {
  const n = (CARAS_LUZ[cara] || CARAS_LUZ.front)[1], na = n.findIndex((v) => v), [a, b] = [0, 1, 2].filter((i) => i !== na);
  const largo = tam[a] >= tam[b] ? a : b, u = giro ? (largo === a ? b : a) : largo;
  return { n, na, u, v: u === a ? b : a };
}
export const POSICIONES_LUZ = [{ inicio: 'Borde izquierdo', centro: 'Al centro', fin: 'Borde derecho' }, { inicio: 'Borde de abajo', centro: 'Al centro', fin: 'Borde de arriba' }, { inicio: 'Borde de atrás', centro: 'Al centro', fin: 'Borde delantero' }];
// Hacia dónde apunta, en cada cara dibujada, el eje del mundo (para que el degradado salga de la tira)
const HACIA = { front: ['right', 'top'], back: ['left', 'top'], right: [null, 'top', 'left'], left: [null, 'top', 'right'], top: ['right', null, 'bottom'], bottom: ['right', null, 'top'] };
const OPUESTO = { right: 'left', left: 'right', top: 'bottom', bottom: 'top' };
const CARAS_DE_PLANO = [['left', 'right'], ['top', 'bottom'], ['front', 'back']]; // caras de una lámina delgada en ese eje
// caja = { x, y, z, w, h, d } de la placa, en las coordenadas del grupo del mueble
export function geometriaLuz(caja, L) {
  const tam = [caja.w, caja.h, caja.d], centro = [caja.x || 0, caja.y || 0, caja.z || 0], cara = CARAS_LUZ[L.cara] ? L.cara : 'front';
  let { n, na, u, v } = ejesLuz(tam, cara, L.giro);
  // brazo de una pieza en L (esquinero): la tira corre a lo largo del brazo, no por su lado más largo
  if (caja.eje != null && caja.eje !== na) { const otro = 3 - na - caja.eje; u = L.giro ? otro : caja.eje; v = u === caja.eje ? otro : caja.eje; }
  const lado = n[na], enCara = centro[na] + lado * tam[na] / 2, margen = Math.min(3, tam[v] / 2);
  const pos0 = caja.invertir && v === 0 && L.pos !== 'centro' ? (L.pos === 'inicio' ? 'fin' : 'inicio') : L.pos; // «adelante» del brazo 2 mira al otro lado
  const pv = pos0 === 'inicio' ? centro[v] - tam[v] / 2 + margen : pos0 === 'centro' ? centro[v] : centro[v] + tam[v] / 2 - margen;
  const caja3 = (vals) => ({ w: vals[0], h: vals[1], d: vals[2] }), pos = (vals) => ({ x: vals[0], y: vals[1], z: vals[2] });
  const arma = (t, c) => ({ ...caja3(t), ...pos(c) }), t = [0, 0, 0], c = [0, 0, 0];
  const poner = (eje, medida, en) => { t[eje] = medida; c[eje] = en; };
  poner(u, Math.max(1, tam[u] - 2), centro[u]); poner(v, Math.min(1.2, tam[v]), pv); poner(na, .5, enCara + lado * .3);
  const tira = arma(t, c);
  const ancho = Math.min(tam[v], 30); poner(u, tam[u], centro[u]); poner(v, ancho, Math.max(centro[v] - tam[v] / 2 + ancho / 2, Math.min(centro[v] + tam[v] / 2 - ancho / 2, pv))); poner(na, .01, enCara + lado * .15);
  const sobre = arma(t, c);                     // resplandor sobre la misma cara
  const salida = 45; poner(u, tam[u], centro[u]); poner(v, .01, pv); poner(na, salida, enCara + lado * salida / 2);
  const haz = arma(t, c);                       // haz que sale de la cara
  return { cara, na, u, v, lado, tira, sobre, haz };
}
// Base o techo de un esquinero: 2 brazos que siguen la L. Las 2 tiras se juntan donde se cruzan sus líneas, adelante,
// al centro o atrás (dueño, 2026-11-29: la tira hace la L en cualquiera de las posiciones)
export function brazosEsquinero(m, caja, luz = {}) {
  const g = geoEsquinero(cuerpoDe(m).m), cu = cuerpoDe(m), { W, L, fa, xb } = g, margen = 3;
  const brazo = (x0, x1, z0, z1, extra) => { const [a, b] = [g.X(x0), g.X(x1)].sort((p, q) => p - q); return { y: caja.y, h: caja.h, x: cu.dx + (a + b) / 2, w: b - a, z: cu.dz + (z0 + z1) / 2, d: z1 - z0, ...extra }; };
  const z1 = luz.pos === 'inicio' ? margen : luz.pos === 'centro' ? fa / 2 : fa - margen;           // línea del brazo 1
  const x2 = luz.pos === 'inicio' ? W - margen : luz.pos === 'centro' ? (xb + W) / 2 : xb + margen; // línea del brazo 2
  const [fin1, ini2] = luz.giro ? [xb, fa] : [x2 + 1, z1 - 1]; // girada: tiras cortas a lo ancho de cada brazo
  return [brazo(0, fin1, 0, fa, { eje: 0 }), brazo(xb, W, ini2, L, { eje: 2, invertir: !g.izq })];
}
// «Bajo / sobre el mueble» en un esquinero: la misma tira y el mismo halo de los demás muebles, en L por los 2 muros
export function dibujarLuzEsquinero(G, m, L) {
  if (L.en !== 'modulo' || (L.lado !== 'abajo' && L.lado !== 'arriba')) return;
  const g = geoEsquinero(m), { W, H, fa, xb } = g, largo = g.L, abajo = L.lado === 'abajo';
  const rgb = (TONOS_LUZ[L.tono] || TONOS_LUZ.calida)[1], a = Math.max(.15, Math.min(1, L.intensidad == null ? .8 : +L.intensidad)), c = (k) => `rgba(${rgb}, ${Math.min(1, k * a).toFixed(2)})`;
  const z = fa - 5, x = xb + 5, y = abajo ? -.4 : H + .4, brillo = { bg: `linear-gradient(rgb(255, 255, 255), rgb(${rgb}))` };
  G.box({ w: x + .6 - 2, h: .6, d: 1.2, x: g.X((2 + x + .6) / 2), y, z, tex: brillo, emisiva: true });
  G.box({ w: 1.2, h: .6, d: largo - 2 - z, x: g.X(x), y, z: (z + largo - 2) / 2, tex: brillo, emisiva: true });
  const alto = abajo ? 70 : 60, ym = abajo ? -35 : H + 30, halo = { bg: `linear-gradient(${abajo ? 'to bottom' : 'to top'}, ${c(.8)}, ${c(.3)} 35%, rgba(${rgb}, 0) 90%)` };
  G.box({ w: W, h: alto, d: .01, x: W / 2, y: ym, z: .25, tex: halo, emisiva: true, caras: ['front'] });
  G.box({ w: .01, h: alto, d: largo, x: g.X(W - .25), y: ym, z: largo / 2, tex: halo, emisiva: true, caras: [g.izq ? 'right' : 'left'] });
}
// Una trasera lleva soportes por delante: la luz de esa cara se mide sobre lo que queda a la vista entre ellos
export function areaLibre(c, cara, soportes) {
  if (cara === 'top' || cara === 'bottom') return c;
  const [k, o, ow] = cara === 'left' || cara === 'right' ? ['x', 'z', 'd'] : ['z', 'x', 'w'], lado = cara === 'left' || cara === 'back' ? -1 : 1;
  let y0 = c.y - c.h / 2, y1 = c.y + c.h / 2;
  for (const s of soportes) {
    if ((s[k] - c[k]) * lado <= 0 || Math.abs(s[o] - c[o]) >= (s[ow] + c[ow]) / 2 - .5) continue; // al otro lado de la placa o a un costado
    const a = s.y - s.h / 2, b = s.y + s.h / 2;
    if (b >= y1 - 3 && a < y1) y1 = a; else if (a <= y0 + 3 && b > y0) y0 = b;
  }
  return y1 - y0 > 6 ? { ...c, y: (y0 + y1) / 2, h: y1 - y0 } : c;
}
function dibujarLuzPlaca(G, caja, L) {
  const rgb = (TONOS_LUZ[L.tono] || TONOS_LUZ.calida)[1], a = Math.max(.15, Math.min(1, L.intensidad == null ? .8 : +L.intensidad));
  const c = (k) => `rgba(${rgb}, ${Math.min(1, k * a).toFixed(2)})`, g = geometriaLuz(caja, L);
  G.box({ ...g.tira, tex: { bg: `linear-gradient(rgb(255, 255, 255), rgb(${rgb}))` }, emisiva: true });
  // resplandor sobre la cara: una franja simétrica a lo ancho (el degradado cruza la tira)
  G.box({ ...g.sobre, emisiva: true, caras: [g.cara], tex: (k) => { const d = HACIA[k][g.v] || 'bottom'; return { bg: `linear-gradient(to ${d}, rgba(${rgb}, 0), ${c(.55)} 50%, rgba(${rgb}, 0))` }; } });
  // haz perpendicular: nace en la cara y se apaga hacia afuera (se dibuja por sus 2 lados)
  G.box({ ...g.haz, emisiva: true, caras: CARAS_DE_PLANO[g.v], tex: (k) => { let d = HACIA[k][g.na] || 'bottom'; if (g.lado < 0) d = OPUESTO[d]; return { bg: `linear-gradient(to ${d}, ${c(.75)}, ${c(.25)} 35%, rgba(${rgb}, 0) 92%)` }; } });
}
// Guarda la caja de cada pieza dibujada (para poner luces sobre ellas); los grupos girados no se registran
function registrarCajas(g, cajas, dx = 0, dy = 0, dz = 0) {
  return { el: g.el, box: (o) => { if (o.ref) cajas.push({ ref: o.ref, w: o.w, h: o.h, d: o.d, x: (o.x || 0) + dx, y: (o.y || 0) + dy, z: (o.z || 0) + dz }); return g.box(o); },
    group: (o = {}) => (o.ry || o.rz ? g.group(o) : registrarCajas(g.group(o), cajas, dx + (o.x || 0), dy + (o.y || 0), dz + (o.z || 0))) };
}

// Marco del zócalo en coordenadas locales (x desde el costado izq., z desde la pared), con medidas válidas
// Clave de la pieza (la que leen el dibujo y el despiece en m.materiales) a partir de su ref del 3D sin el id del mueble
export function claveDePieza(sub) {
  let k = String(sub).replace(/^(cuerpo\|(?:izq|der))\|p\d+$/, '$1'); // una parte de un costado: su material es el del costado
  if (k === 'soporte|frente') k = 'soporte';
  else if (/^soporte\|(atras|anclaje)$/.test(k)) k = `soporte_${k.slice(8)}`; // soportes traseros (pino): con una melamina pasan a melamina 15 mm
  else if (/^esq34\|giro\|bandeja$/.test(k)) k = 'esq|bandeja'; // bandejas de la puerta giratoria
  else if (/^cuerpo\|dv\d+$/.test(k)) k = `div|${k.match(/\d+$/)[0]}`; // división vertical entre columnas
  else if (/^cuerpo\|brt?\d+$/.test(k)) k = `brazo|${k.includes('brt') ? 'tira' : ''}${k.match(/\d+$/)[0]}`; // brazo de esquinero: su división y su tira
  else if (/^f\|\d+\|\d+\|h\d+$/.test(k)) k = k.replace(/\|h\d+$/, ''); // una hoja: el frente de su sección
  else if (k === 'esq|int') k = 'esq|repisa'; // repisas y bandejas del esquinero
  return k;
}
// ----- tapacanto por borde (dueño, 2026-11-28): al soltar un material sobre un canto, ese borde lleva ese tapacanto.
// m.materiales['<pieza>|canto:<lado>'] con lado = sup | inf | izq | der | frente | atras (ejes del mueble).
// Cada hoja de una puerta doble tiene su propia clave ('f|0|0|h1|canto:sup').
export const LADO_CARA = { front: 'frente', back: 'atras', left: 'izq', right: 'der', top: 'sup', bottom: 'inf' };
// Borde de cada cara de una caja en u = 0, u = ancho, v = 0, v = alto (ejes del mueble)
export const BORDES_CARA = { front: ['izq', 'der', 'sup', 'inf'], back: ['der', 'izq', 'sup', 'inf'], right: ['frente', 'atras', 'sup', 'inf'], left: ['atras', 'frente', 'sup', 'inf'], top: ['izq', 'der', 'atras', 'frente'], bottom: ['izq', 'der', 'frente', 'atras'] };
// ----- medidas propias de una placa (dueño, 2026-11-28): m.recortes[clave] = { izq, der, sup, inf, frente, atras } =
// cm que se le quitan por cada lado a una trasera ('cuerpo|fondo', 'cuerpo|fondo_b') o a una placa agregada ('placa|id').
export const admiteRecorte = (k) => /^cuerpo\|fondo(_b)?$|^placa\|[^|]+$|^f\|\d+\|\d+\|rep\|\d+$/.test(k);
// Trasera de melamina que baja (dueño, 2026-11-28): solo puede crecer hacia abajo, desde la base hasta el piso, por
// delante del zócalo. Se guarda como espacio «inf» negativo de la trasera.
export const puedeBajarTrasera = (m) => traseraMelamina(m) && m.tipo !== 'esquinero' && !m.anexo && !esIsla(m);
export const bajaMaxima = (m) => (puedeBajarTrasera(m) && m.tipo !== 'aereo' ? +m.zocalo || 0 : 0);
export const traseraBaja = (m) => Math.min(bajaMaxima(m), Math.max(0, -(+m.recortes?.['cuerpo|fondo']?.inf || 0)));
// Caja de una placa sin medidas propias, en coordenadas del mueble (x ancho, y alto desde su base, z fondo desde atrás)
export function cajaPieza(m, k) {
  if (k.startsWith('placa|')) { const c = cajasPlacas(m).find((x) => x.p.id === k.slice(6)); return c ? { ...c } : null; }
  const cu = cuerpoDe(m), b = cu.m, T = tablero(b), W = +b.ancho, H = +b.alto, Z = b.tipo === 'aereo' ? 0 : (+b.zocalo || 0);
  const en = (x0, x1, y0, y1, z0, z1) => ({ x0: x0 + cu.dx, x1: x1 + cu.dx, y0: y0 + cu.dy, y1: y1 + cu.dy, z0: z0 + cu.dz, z1: z1 + cu.dz });
  if (/^cuerpo\|fondo(_b)?$/.test(k)) {
    if (b.tipo === 'esquinero') {
      const g = geoEsquinero(b), lado2 = k === 'cuerpo|fondo_b', x = (a, c) => (g.izq ? [g.W - c, g.W - a] : [a, c]);
      const y = (mel) => (mel ? [g.Z + g.T, g.aereo ? g.H - g.T : g.H] : [g.Z, g.H]); // la melamina va sobre la base (y bajo el techo)
      if (lado2) return en(...x(g.W - (g.melB ? g.T : .3), g.W), ...y(g.melB), g.melB ? g.trA : g.melA ? 0 : .3, g.melB ? g.L - g.T : g.L);
      return en(...x(g.melA ? g.T : 0, g.melA && !g.melB ? g.W - .3 : g.W), ...y(g.melA), 0, g.melA ? g.T : .3);
    }
    if (!traseraMelamina(b)) return en(0, W, Z, H, 0, CHOLGUAN);
    if (traseraDentro(b)) { // sobre la base y entre los costados; si baja hasta el piso, tapa la base por detrás
      const quita = (p) => Array.isArray(b.quitar) && b.quitar.includes(p), G = grosorCostado(b);
      // sin base o sin techo (las mismas reglas de estructura() del despiece)
      const sinBase = quita('piso') || (b.tipo === 'torre' && !Z && (+b.elevacion || 0) > 20);
      const conTecho = !quita('techo') && (b.techo === 'si' || (b.techo !== 'no' && (b.tipo === 'aereo' || b.tipo === 'torre')));
      const abajo = traseraBaja(b) > 0 || sinBase ? 0 : T, arriba = conTecho ? T : 0;
      return en(quita('izq') ? 0 : G, W - (quita('der') ? 0 : G), Z + abajo, H - arriba, 0, T);
    }
    const G = +b.costados_atras > 0 ? grosorCostado(b) : 0; // con costados alargados hacia atrás queda entre ellos
    return en(G, W - G, Z, H, 0, T);
  }
  const r = /^f\|(\d+)\|(\d+)\|rep\|(\d+)$/.exec(k);
  if (r) {
    const c = celdas(b).find((x) => x.col === +r[1] && x.fila === +r[2]); if (!c) return null;
    const atras = traseraMelamina(b) ? T : CHOLGUAN, fija = repisaFija(b, c, +r[3]);
    return en(c.x0 + (c.x0 < .05 ? T : T / 2), c.x1 - (c.x1 > W - .05 ? T : T / 2), c.y0, c.y1, atras, +b.profundidad - (fija ? 0 : 1));
  }
  return null;
}
// Cuánto puede crecer una placa por cada lado sin salirse de la medida del mueble (dueño, 2026-11-28). La trasera de
// melamina ya cubre todo el ancho: solo crece hacia abajo.
export function margenPieza(m, k) {
  const c = cajaPieza(m, k), cero = { izq: 0, der: 0, inf: 0, sup: 0, atras: 0, frente: 0 }; if (!c) return cero;
  const f = (v) => Math.max(0, Math.round(v * 10) / 10);
  const M = { izq: f(c.x0), der: f(+m.ancho - c.x1), inf: f(c.y0), sup: f(+m.alto - c.y1), atras: f(c.z0), frente: f(fondoTotal(m) - c.z1) };
  if (k === 'cuerpo|fondo' && puedeBajarTrasera(m)) return { ...cero, inf: f(bajaMaxima(m)) };
  if (/\|rep\|/.test(k)) return { ...cero, frente: f(cuerpoDe(m).m.profundidad + cuerpoDe(m).dz - c.z1) }; // repisa: va entre los costados y la trasera; solo crece hasta las puertas
  return M;
}
// Medidas propias que se aplican: positivo = se acorta por ese lado; negativo = crece (hasta su margen)
export function recorteDe(m, k) {
  const r = m.recortes?.[k]; if (!r) return null;
  let M = null; const out = {};
  for (const l of ['izq', 'der', 'inf', 'sup', 'atras', 'frente']) {
    let v = +r[l] || 0;
    if (v < 0) { M ||= margenPieza(m, k); v = Math.max(v, -M[l]); }
    out[l] = v;
  }
  return out;
}
function conRecortes(g, m) {
  const caja = (o) => {
    const r = o.ref && recorteDe(m, claveDePieza(String(o.ref).split('|').slice(1).join('|')));
    if (!r) return g.box(o);
    const n = (l) => r[l], q = { ...o };
    q.w = o.w - n('izq') - n('der'); q.x = (o.x || 0) + (n('izq') - n('der')) / 2;
    q.h = o.h - n('inf') - n('sup'); q.y = (o.y || 0) + (n('inf') - n('sup')) / 2;
    q.d = o.d - n('atras') - n('frente'); q.z = (o.z || 0) + (n('atras') - n('frente')) / 2;
    return q.w > 0 && q.h > 0 && q.d > 0 ? g.box(q) : undefined;
  };
  return { el: g.el, box: caja, group: (o) => conRecortes(g.group(o), m) };
}
export const claveCanto = (sub) => (/^f\|\d+\|\d+\|h\d+$/.test(sub) ? sub : claveDePieza(sub));
// Envuelve el grupo de un mueble para pintar la cara delgada (el canto) de cada pieza con su tapacanto propio
function conCantos(g, m, mats) {
  const caja = (o) => {
    if (!o.ref) return g.box(o);
    const sub = String(o.ref).split('|').slice(1).join('|'), base = o.tex;
    const claves = o.hoja != null && !/\|h\d+$/.test(sub) ? [`${sub}|h${o.hoja}`, claveCanto(sub)] : [claveCanto(sub), claveDePieza(sub)]; // la hoja y, si no tiene, su sección
    if (!Object.keys(m.materiales).some((x) => claves.some((k) => x.startsWith(`${k}|canto:`)))) return g.box(o);
    const dims = { front: [o.w, o.h], back: [o.w, o.h], left: [o.d, o.h], right: [o.d, o.h], top: [o.w, o.d], bottom: [o.w, o.d] };
    return g.box({ ...o, tex: (c, fw, fh) => {
      const mid = Math.min(...dims[c]) <= 2.1 && claves.map((k) => m.materiales[`${k}|canto:${LADO_CARA[c]}`]).find(Boolean), bg = mid && mats.material?.(mid);
      return bg ? { bg } : typeof base === 'function' ? base(c, fw, fh) : base;
    } });
  };
  return { el: g.el, box: caja, group: (o) => conCantos(g.group(o), m, mats) };
}
export function marcoZocalo(m, T = tablero(m)) {
  const W = +m.ancho, D = +m.profundidad, min = 2 * T + 5;
  // Por defecto (regla del estudio): el marco de pino se retira 5 cm del frente, 4 cm de la trasera de la base y 2 cm de cada costado
  const def = (v, d) => (v == null || v === '' ? d : Math.max(0, +v || 0));
  const izq = def(m.zocalo_izq, 2), der = def(m.zocalo_der, 2);
  const frente = def(m.zocalo_retiro, 5), atras = Math.max(def(m.zocalo_atras, 4 + CHOLGUAN), traseraBaja(m) > 0 ? T : 0); // con la trasera que baja hasta el zócalo, este queda por delante de ella
  const x0 = Math.min(izq, W - min), x1 = Math.max(x0 + min, W - der);
  const z0 = Math.min(atras, D - min), z1 = Math.max(z0 + min, D - frente);
  // retiros a la vista (lo que se escribe en el panel); el pino va detrás de la placa de cada cara (zocalo.js)
  const vis = { x0, x1, z0, z1 };
  return { ...placasZocalo(m, vis, T), izq: x0, der: W - x1, atras: z0, frente: D - z1, vis };
}

// ----- muebles en L (decisión del dueño, 2026-11-22) -----
// Dos módulos a la misma altura y en escuadra, donde la espalda de uno (B) sigue la línea del costado del otro (A,
// el que ocupa la esquina) y B parte en el frente de A. Así se fabrican: bases separadas, pero
//  · una sola trasera de cholguán por ese muro: la de B se alarga y tapa el costado de A (ej. 150 + 60 = 210 cm);
//  · un solo zócalo en L (6 tablas) con los mismos retiros de un zócalo normal; lo lleva A.
// Devuelve [{ A, B, s, ladoB, caja }]: s = costado de A en la esquina ('izq' | 'der'); ladoB = extremo de B que toca a A;
// caja = rectángulo del cuerpo de B en coordenadas locales de A.
export function unionesL(modelo) {
  const ms = (modelo.modulos || []).filter((m) => m && !m.artefacto && m.tipo !== 'esquinero' && !m.anexo), out = [];
  const aLocal = (A, [x, z]) => girar(x - +A.x, z - +A.z, -(+A.rotacion || 0));
  const mundo = (m, lx, lz) => { const [dx, dz] = girar(lx, lz, +m.rotacion || 0); return [+m.x + dx, +m.z + dz]; };
  for (const A of ms) for (const B of ms) {
    if (A === B || Math.abs((+A.elevacion || 0) - (+B.elevacion || 0)) > 1 || (A.tipo === 'aereo') !== (B.tipo === 'aereo')) continue;
    const dr = ((((+B.rotacion || 0) - (+A.rotacion || 0)) % 360) + 360) % 360;
    if (Math.abs(dr - 90) > 1 && Math.abs(dr - 270) > 1) continue;
    const WA = +A.ancho, DA = +A.profundidad, WB = +B.ancho, DB = +B.profundidad;
    const pts = [[0, 0], [WB, 0], [WB, DB], [0, DB]].map(([x, z]) => aLocal(A, mundo(B, x, z)));
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const caja = { bx0: Math.min(...xs), bx1: Math.max(...xs), bz0: Math.min(...zs), bz1: Math.max(...zs) };
    if (Math.abs(caja.bz0 - DA) > 3) continue; // B parte en el frente de A
    const espalda = aLocal(A, mundo(B, WB / 2, 0)); // medio de la espalda de B
    const s = Math.abs(espalda[0] - WA) < 2 && Math.abs(caja.bx1 - WA) < 2 ? 'der' : Math.abs(espalda[0]) < 2 && Math.abs(caja.bx0) < 2 ? 'izq' : null;
    if (!s) continue;
    const z0 = aLocal(A, mundo(B, 0, 0))[1], z1 = aLocal(A, mundo(B, WB, 0))[1];
    out.push({ A, B, s, ladoB: Math.abs(z0 - DA) < Math.abs(z1 - DA) ? 'izq' : 'der', caja });
  }
  return out;
}
// Zócalo en L en coordenadas locales de A: 6 tablas de pino de espesor e (las que van a lo largo, completas; las otras,
// entre ellas) y las placas de las caras (materiales de A). Retiros: los de A (atrás, frente y su extremo libre) y los de
// B (atrás = muro, frente y su extremo libre). vis y espejo: las caras a la vista con la esquina a la derecha.
export function zocaloL(u, e) {
  const { A, B, s, ladoB, caja } = u, WA = +A.ancho, DA = +A.profundidad;
  const rA = marcoZocalo(A), rB = marcoZocalo(B);
  const fx = (x) => (s === 'der' ? x : WA - x); // se calcula con la esquina a la derecha y se refleja si va a la izquierda
  const bx0 = s === 'der' ? caja.bx0 : WA - caja.bx1, bx1 = s === 'der' ? caja.bx1 : WA - caja.bx0;
  const xa = s === 'der' ? rA.izq : rA.der, za = rA.atras, zf = DA - rA.frente;
  const xw = bx1 - rB.atras, xb = bx0 + rB.frente, zend = caja.bz1 - (ladoB === 'izq' ? rB.der : rB.izq);
  const vis = { xa, za, xw, zend, zf, xf: xb };
  const z = marcoZocaloL(A, vis, tablero(A), e, ['atrás', 'frente', 'extremo del mueble en L', 'extremo de la esquina', 'muro', 'frente del mueble en L']);
  const volver = (t) => ({ ...t, x0: Math.min(fx(t.x0), fx(t.x1)), x1: Math.max(fx(t.x0), fx(t.x1)) }); // con la esquina a la izquierda, reflejado
  return { pino: z.pino.map(volver), placas: z.placas.map(volver), vis, espejo: s !== 'der' };
}

// Soportes superiores de los basales en L (regla del dueño, 2026-11-22): el delantero (melamina) y el trasero (pino)
// de cada mueble se unen a 45° en la esquina. Largo = desde la cara interior del costado libre hasta la punta larga
// del corte a 45° (Imperial corta el rectángulo; el inglete se hace en el taller). Devuelve, en x local de cada mueble,
// el tramo a dibujar (sin encimarse en la esquina) y el largo de corte: { A: { frente, atras }, B: { frente, atras } },
// cada uno { x0, x1, largo }.
export function soportesL(u, e = 2) {
  const { A, B, s, ladoB, caja } = u, WA = +A.ancho, DA = +A.profundidad;
  const tA = tablero(A), tB = tablero(B);
  const bx0 = s === 'der' ? caja.bx0 : WA - caja.bx1; // frente de B, con la esquina a la derecha
  const fx = (a, b) => (s === 'der' ? { x0: a, x1: b } : { x0: WA - b, x1: WA - a });
  const bz = (z) => (ladoB === 'izq' ? z - caja.bz0 : caja.bz1 - z); // z local de A → x local de B
  const tramoB = (z0, z1) => { const a = bz(z0), b = bz(z1); return { x0: Math.min(a, b), x1: Math.max(a, b) }; };
  const zFin = caja.bz1 - tB; // cara interior del costado libre de B
  return {
    A: {
      frente: { ...fx(tA, bx0 + tB), largo: bx0 + tB - tA },          // hasta la cara de atrás del soporte de B
      atras: { ...fx(tA, WA - e), largo: WA - tA },                    // hasta el rincón del muro (borde del mueble)
    },
    B: {
      frente: { ...tramoB(DA, zFin), largo: zFin - (DA - tA) },       // entra hasta la cara de atrás del soporte de A
      atras: { ...tramoB(0, zFin), largo: zFin },                       // sigue por el muro hasta el rincón
    },
  };
}

// Alturas (y local) de las repisas de una celda: repartidas parejo en su alto.
export const nivelesRepisa = (c) => Array.from({ length: c.repisas || 0 }, (_, i) => c.y0 + c.h * (i + 1) / (c.repisas + 1));
// Repisa fija o móvil (dueño, 2026-11-25). Fija: medida justa (ancho interior y fondo completo), va atornillada.
// Móvil: 2 mm más corta de ancho y 1 cm menos de fondo, se corre por dentro sobre soportes. Se marca en el panel de la
// repisa (fr.repisas_tipo = { [i]: 'fija' | 'movil' }); por defecto, fija en las torres y móvil en el resto.
export const repisaFija = (m, c, i) => { const t = c && frenteDe(m, c.col, c.fila)?.repisas_tipo?.[i]; return t ? t === 'fija' : m?.tipo === 'torre'; };
// Divisiones horizontales entre secciones (dueño, 2026-11-25): un tablero fijo (justo, atornillado) en el borde entre
// dos filas de una misma columna. Va solo si al menos una de las dos secciones es abierta, y se pone o se quita a mano
// (fr.division = true | false en la fila de arriba). El 3D y el despiece usan esta misma lista.
export function divisionesH(m) {
  if (m?.tipo === 'esquinero') return [];
  const b = cuerpoDe(m).m, Z = b.tipo === 'aereo' ? 0 : (+b.zocalo || 0), out = [];
  const puertas = (f) => PUERTAS_ISLA.has(f.tipo);
  const filas = filasDe(m);
  for (const n of filas) {
    if (n.ultima) continue;
    const s = filas.find((o) => o.col === n.col && o.fila === n.fila + 1); if (!s) continue;
    // entre dos filas va división fija si alguna es abierta o está dividida en partes (ahí se afirma la vertical corta)
    let x0 = n.x0, x1 = n.x0 + n.w, brazo = false;
    if (esBrazo(b) && (ladoRincon(b) === 'der' ? x1 > +b.ancho - .05 : x0 < .05)) { // en un brazo, la fila que se afirma sobre una abierta (o bajo ella)
      const p = apoyaRincon(b, n.fr), q = apoyaRincon(b, s.fr), T = tablero(b), k = insetBrazo(b);
      brazo = p !== q;
      if (p || q) { // llega hasta debajo de la división del rincón
        if (ladoRincon(b) === 'der') x1 = k ? Math.min(x1, +b.ancho - k + T) : +b.ancho + T; else x0 = k ? Math.max(x0, k - T) : -T;
      }
    }
    const def = brazo || esSub(n.fr) || esSub(s.fr) || esEscondida(n.fr) || esEscondida(s.fr) || n.fr.tipo === 'abierto' || s.fr.tipo === 'abierto' || (esIsla(b) && (puertas(n.fr) || puertas(s.fr)));
    if (n.fr.division ?? def) out.push({ col: n.col, fila: n.fila, y: n.y0, x0, x1, def });
  }
  return out;
}
// Todas las filas de un mueble, también las divididas en partes, con su geometría en el cuerpo
export function filasDe(m) {
  const b = cuerpoDe(m).m, Z = b.tipo === 'aereo' ? 0 : (+b.zocalo || 0), out = [];
  columnasX(b).forEach(({ col, x0, w }) => recorrer(b.columnas?.[col]?.frentes?.length ? b.columnas[col].frentes : [{ tipo: 'puerta', alto: +b.alto - Z }], x0, w, +b.alto, +b.alto - Z, 0, (n) => out.push({ ...n, col })));
  return out;
}
// Los bolsillos de las puertas escondidas: uno por hoja, al lado de sus bisagras (con 2 hojas, uno a cada lado)
export function bolsillos(m) {
  if (m?.tipo === 'esquinero' || esIsla(m)) return [];
  const b = cuerpoDe(m).m, Z = b.tipo === 'aereo' ? 0 : (+b.zocalo || 0), H = +b.alto, W = +b.ancho, T = tablero(b), out = [];
  let hs = null;
  for (const c of celdas(m)) {
    const f = frenteDe(b, c.col, c.fila); if (!esEscondida(f)) continue;
    hs ||= divisionesH(m);
    const libre = Math.max(3, +f.bolsillo || BOLSILLO), tira = Math.max(3, +f.tira || TIRA), tope = c.y1 >= H - .05, piso = c.y0 <= Z + .05;
    for (const lado of c.tipo === 'puerta_doble' ? ['izq', 'der'] : [f.bisagra === 'derecha' ? 'der' : 'izq']) {
      const izq = lado === 'izq', cara = izq ? c.x0 + (c.x0 < .05 ? T : T / 2) : c.x1 - (c.x1 > W - .05 ? T : T / 2), s = izq ? 1 : -1;
      out.push({ col: c.col, fila: c.fila, lado, cara, libre, tira, tope, piso, centro: cara + s * libre / 2, x: cara + s * (libre + T / 2),
        y0: piso ? Z : c.y0 + (hs.some((d) => divideEn(d, c, c.y0)) ? T / 2 : 0), y1: tope ? H : c.y1 - (hs.some((d) => divideEn(d, c, c.y1)) ? T / 2 : 0) });
    }
  }
  return out;
}
// ¿La división d pasa por el borde «y» de la celda c?
export const divideEn = (d, c, y) => Math.abs(d.y - y) < .05 && Math.min(d.x1, c.x1) - Math.max(d.x0, c.x0) > 1;
// Columnas del mueble (sus bordes) en el cuerpo
function columnasX(b) {
  const W = +b.ancho, cols = b.columnas?.length ? b.columnas : [{ ancho: W }], suma = cols.reduce((a, c) => a + (+c.ancho || 0), 0) || W, k = W / suma;
  let x = 0;
  return cols.map((c, col) => { const w = (+c.ancho || 0) * k, r = { col, x0: x, w }; x += w; return r; });
}
// ¿Ese borde x es el costado o una división entre columnas del mueble (no una división corta)?
export const bordeDeColumna = (m, col, x) => { const c = columnasX(cuerpoDe(m).m)[col]; return !!c && (Math.abs(c.x0 - x) < .05 || Math.abs(c.x0 + c.w - x) < .05); };
// Divisiones verticales cortas: las que separan las partes de una fila dividida. Van entre la base o la división de abajo
// y la de arriba (en la fila de arriba llegan hasta el techo o los soportes, como las divisiones entre columnas).
export function divisionesV(m) {
  if (m?.tipo === 'esquinero') return [];
  const b = cuerpoDe(m).m, Z = b.tipo === 'aereo' ? 0 : (+b.zocalo || 0), H = +b.alto, T = tablero(b), hs = divisionesH(m), out = [];
  columnasX(b).forEach(({ col, x0, w }) => recorrer(b.columnas?.[col]?.frentes || [], x0, w, H, H - Z, 0, (n) => {
    if (!esSub(n.fr)) return;
    const c = { x0: n.x0, x1: n.x0 + n.w }, tope = n.y1 >= H - .05, piso = n.y0 <= Z + .05;
    const sw = n.fr.columnas.reduce((a, s) => a + (+s.ancho || 0), 0) || n.w;
    let x = n.x0;
    n.fr.columnas.slice(0, -1).forEach((s, i) => {
      x += (+s.ancho || 0) * n.w / sw;
      out.push({ col, fila: n.fila, i, code: codigoDivision(col, n.fila, i), x, tope, piso,
        y0: piso ? Z : n.y0 + (hs.some((d) => divideEn(d, c, n.y0)) ? T / 2 : 0), y1: tope ? H : n.y1 - (hs.some((d) => divideEn(d, c, n.y1)) ? T / 2 : 0) });
    });
  }));
  return out;
}

// ----- bordes de cubierta -----
// Luz y sombra sobre el canto (frente y costados de la cubierta) que sugieren el perfil del borde.
const CANTOS = {
  recto: '',
  redondeado: 'linear-gradient(to bottom, rgba(255,255,255,.5), rgba(255,255,255,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,.35))',
  biselado: 'linear-gradient(to bottom, rgba(255,255,255,.6) 0 32%, rgba(0,0,0,.12) 32% 100%)',
  boleado: 'linear-gradient(to bottom, rgba(0,0,0,.15), rgba(255,255,255,.6) 35%, rgba(0,0,0,0) 60%, rgba(0,0,0,.5))',
  'media-cana': 'linear-gradient(to bottom, rgba(255,255,255,.45) 0 18%, rgba(0,0,0,.4) 45%, rgba(255,255,255,.3) 78%, rgba(0,0,0,.25))',
};
// Ícono del perfil (corte de la cubierta; el canto queda a la derecha)
export function iconoBorde(perfil) {
  const d = {
    recto: 'M4 6 H56 V18 H4 Z',
    redondeado: 'M4 6 H52 Q56 6 56 10 V18 H4 Z',
    biselado: 'M4 6 H50 L56 12 V18 H4 Z',
    boleado: 'M4 6 H50 A6 6 0 0 1 50 18 H4 Z',
    'media-cana': 'M4 6 H56 V8 Q50 12 56 16 V18 H4 Z',
  }[perfil] || 'M4 6 H56 V18 H4 Z';
  return `<svg viewBox="0 0 60 24" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
}

// ----- tiradores para el portal del cliente -----
// El cliente elige un tirador del catálogo de precios: { forma: barra|boton|perfil|sin, color, largo (cm) }.
// Si el estudio ubicó tiradores a mano en el editor, se respetan sus posiciones y se cambia el modelo;
// si no, se ubican automáticamente con las mismas reglas que tenía three/mueble.js.
// Puerta alta (dueño, 2026-11-25): si su canto de abajo queda a más de 140 cm del piso, el tirador va en la parte de
// abajo de la puerta, como en los aéreos (ej. las puertas de una torre sobre el nicho del refrigerador).
export const ALTURA_TIRADOR_ABAJO = 140;
export const puertaAlta = (m, c) => m?.tipo === 'aereo' || (+m?.elevacion || 0) + +c.y0 > ALTURA_TIRADOR_ABAJO;
export function tiradoresCliente(m, sel) {
  const forma = sel?.forma || 'barra';
  if (forma === 'sin') return [];
  const color = sel?.color || COLORES_TIRADOR.negro;
  // esquinero: un solo dato con el modelo y el color; sus frentes dicen dónde va cada tirador (esquinero.js)
  if (m?.tipo === 'esquinero') return sel ? [{ id: 'esq', esq: true, modelo: modeloCatalogo({ forma, largo: sel.largo, grosor: sel.grosor }), color }] : (m.tiradores || []).filter((t) => t?.esq);
  const cs = celdas(m);
  const celda = (t) => cs.find((k) => k.col === t.col && k.fila === t.fila);
  // el modelo a escala con las medidas reales del tirador elegido (barra: entre centros y grosor; perilla: diámetro)
  const modeloDe = (f, c, rot) => {
    if (f === 'perfil') return { modelo: 'perfil', largo: (Math.abs(rot % 180) === 90 ? c.h : c.w) * .96 };
    return { modelo: modeloCatalogo({ forma: f, largo: sel?.largo, grosor: sel?.grosor }) };
  };
  // Tiradores ubicados a mano en el editor
  if (m.tiradores?.length) {
    return m.tiradores.filter(celda).map((t) => ({ ...t, ...(sel ? { ...modeloDe(forma, celda(t), +t.rot || 0), color } : {}) }));
  }
  // Ubicación automática
  const out = [];
  const largoBarra = tiradorDef(modeloCatalogo({ forma: 'barra', largo: sel?.largo, grosor: sel?.grosor })).largo;
  for (const c of cs) {
    const f = frenteDe(m, c.col, c.fila), tipo = f.tipo || 'puerta';
    if (!['puerta', 'puerta_doble', 'cajon'].includes(tipo)) continue;
    const id = `auto-${c.col}-${c.fila}`;
    const base = { col: c.col, fila: c.fila, color };
    if (esExtraible(f)) { // tirador vertical al centro, arriba
      const dyT = forma === 'perfil' ? 0 : Math.max(0, c.h / 2 - (forma === 'boton' ? 6 : largoBarra / 2 + 4));
      out.push({ id, ...base, ...modeloDe(forma, c, 90), dx: 0, dy: dyT, rot: forma === 'boton' ? 0 : 90 });
      continue;
    }
    // Reglas de tirador-auto.js: hoja con el tirador al lado contrario de sus bisagras, esquina de arriba (abajo en aéreos y
    // puertas altas, a altura de mano en puertas de más de 100 cm), cajón ancho centrado y cajón alto como puerta
    const def = tiradorDef(modeloCatalogo({ forma, largo: sel?.largo, grosor: sel?.grosor })), grosor = def?.piezas?.[0]?.h || 1;
    const ub = ubicacionesTirador({ c, f: { ...f, tipo }, forma, largo: largoBarra, grosor: forma === 'boton' ? def?.largo || 2.6 : grosor, margen: margenTirador(m, f), alta: puertaAlta(m, c), piso: (+m.elevacion || 0) + +c.y0, gap: GAP });
    ub.forEach((u, i) => out.push({ id: ub.length > 1 ? `${id}-${i}` : id, ...base, ...modeloDe(forma, { ...c, w: u.ancho }, u.rot), dx: u.dx, dy: u.dy, rot: u.rot }));
  }
  return out;
}

// Espacio de proyectos antiguos (solo largo × ancho): se dibujan el muro del fondo y el izquierdo,
// como lo hacía el visor Three.js.
export function espacioPortal(esp) {
  if (!esp) return null;
  if (esp.puntos?.length >= 2 || esp.tramos?.length) return esp;
  const L = +esp.largo, A = +esp.ancho;
  if (!L && !A) return null;
  return { alto: +esp.alto || 240, cerrado: false, puntos: [{ x: 0, z: A || 260 }, { x: 0, z: 0 }, { x: L || 360, z: 0 }], muros: [{ espesor: 15 }, { espesor: 15 }] };
}

// ----- geometría en planta (x a lo largo del muro principal, z hacia la habitación) -----
// Rotación en planta igual que Three.js (rotation.y): con 90° el frente (+z) mira hacia +x.
// Costado dividido en partes (dueño, 2026-11-25): m.partes = { izq: [{ y0, y1, z0, z1 }], der: [...] }, en cm del mueble
// (y desde abajo del mueble, z desde atrás); null = hasta el borde del costado. Las partes borradas no están en la lista
// y cada parte que queda se pide como pieza aparte (ej. el costado de la caja del refrigerador que se apoya en el mesón).
export const partesCostado = (m, p) => (Array.isArray(m?.partes?.[p]) && m.partes[p].length ? m.partes[p] : null);
// Bordes del costado en el 3D: desde el zócalo (o el piso si se alarga atrás) hasta arriba; de atrás hacia el frente
export function bordesCostado(m) {
  const ext = Math.max(0, +m.costados_atras || 0), Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0);
  return { y0: ext ? 0 : Z, y1: +m.alto, z0: -ext, z1: +m.profundidad };
}
// Rectángulo real de una parte dentro de unos bordes (las medidas null llegan al borde)
export function rectParte(q, b) {
  const lim = (v, def, lo, hi) => (v == null || v === '' ? def : Math.max(lo, Math.min(hi, +v)));
  return { y0: lim(q.y0, b.y0, b.y0, b.y1), y1: lim(q.y1, b.y1, b.y0, b.y1), z0: lim(q.z0, b.z0, b.z0, b.z1), z1: lim(q.z1, b.z1, b.z0, b.z1) };
}

export const girar = (x, z, deg) => { const a = deg * Math.PI / 180; return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]; };
export const fondoTotal = (m) => +m.profundidad + (m.artefacto || m.tipo === 'esquinero' || m.tipo === 'isla' ? 0 : tablero(m)); // cuerpo + frentes (el esquinero ya los incluye; la isla los lleva empotrados)
// ----- Isla (directrices del dueño, 2026-11-25) -----
// · La medida (ej. 120 cm de ancho) es la total. Cada costado es doble (2 caras, con tiras de melamina de 15 mm entre
//   ellas arriba, abajo y adelante, y una tapa adelante del ancho del grosor, unida a 45°) y se engruesa HACIA ADENTRO:
//   m.costado_grosor (cm, 5 por defecto; 1,5 = costado simple). El interior es lo que queda entre las caras interiores.
// · Puertas y cajones EMPOTRADOS: al ras del borde de los costados, entre costados y divisiones, con 3 mm de luz.
// · Una división en cada unión de puertas (entre columnas, entre las hojas de una sección y entre filas de puertas),
//   fija a la base, a la trasera y al soporte delantero; sus cantos quedan a la vista.
// · Trasera de melamina de 15 mm por detrás, tapando los cantos (dueño, 2026-11-30; no lleva cholguán). El soporte
//   trasero de pino va por dentro, tapado por la trasera (dueño, 2026-11-25).
// · Todo lo que se ve, del color del frente (cara exterior de los costados, tapa, trasera y el tapacanto de los cantos).
// · Bisagras: se cotizan todas semicurvas (el dueño las define en persona después de aprobar).
// · Cubierta: 6 cm de vuelo en los 4 lados.
export const esIsla = (m) => m?.tipo === 'isla';
// Trasera del mueble: cholguán de 3 mm o melamina de 15 mm (la isla siempre). Las dos van por detrás y tapan los cantos
// de costados, base, techo y divisiones (dueño, 2026-11-30): todo lo de adelante se corta ese grosor menos de fondo.
export const traseraMelamina = (m) => !!m && !m.anexo && m.tipo !== 'esquinero' && (m.tipo === 'isla' || m.trasera === 'melamina');
// Melamina «por dentro» (dueño, 2026-12-10; reemplaza «por detrás» del 11-30): se arma como un costado, sobre la base y
// entre los costados; base, techo y costados llegan hasta el muro. El cholguán sigue por detrás. La isla (trasera a la
// vista) y los costados alargados hacia atrás quedan como estaban.
export const traseraDentro = (m) => traseraMelamina(m) && !esIsla(m) && !(+m.costados_atras > 0);
// Trasera de melamina en una pieza de trasera (clave 'cuerpo|fondo' o, en el lado 2 del esquinero, 'cuerpo|fondo_b')
export const traseraMelaminaEn = (m, k) => (m?.tipo === 'esquinero' ? m[k === 'cuerpo|fondo_b' ? 'trasera_b' : 'trasera_a'] === 'melamina' : traseraMelamina(m));
// Grosor (cm) de la melamina que va por detrás de un mueble; 0 si es cholguán. En una sección de un esquinero manda la
// trasera del lado donde está.
export function traseraPorDetras(m, modelo) {
  if (m.anexo) {
    const e = modelo?.modulos?.find((x) => x.id === m.anexo.esq);
    return e && traseraMelaminaEn(e, m.anexo.lado === 'b' ? 'cuerpo|fondo_b' : 'cuerpo|fondo') ? tablero(e) : 0;
  }
  return traseraMelamina(m) ? tablero(m) : 0;
}
// Cholguán que existe en el color pedido (las blancas usan el cholguán blanco)
export const colorCholguan = (c) => { const k = String(c || '').replace(/^liston:/, ''); return !k || /^blanc/.test(k) ? 'blanco' : k; };
export const grosorCostado = (m) => {
  const T = tablero(m); if (!esIsla(m)) return T;
  const g = m.costado_grosor == null || m.costado_grosor === '' ? 5 : +m.costado_grosor;
  return Math.max(T, Math.min(15, Number.isFinite(g) ? g : 5));
};
const PUERTAS_ISLA = new Set(['puerta', 'puerta_doble', 'panel']);
// Frentes empotrados de una sección de isla: hueco libre con 3 mm de luz y, si son varias hojas, cada una separada por
// una división de 15 mm. { x0, x1, y0, y1, n, w (ancho de cada hoja), sep, hojas: [{ x0, x1 }] }
export function frentesIsla(m, c) {
  const T = tablero(m), G = grosorCostado(m), W = +m.ancho, H = +m.alto, Z = +m.zocalo || 0, L = .3;
  const q = Array.isArray(m.quitar) ? m.quitar : [], dvs = divisionesH(m);
  const arriba = dvs.some((d) => divideEn(d, c, c.y1)), abajo = dvs.some((d) => divideEn(d, c, c.y0));
  const x0 = c.x0 < .05 ? G + L : c.x0 + T / 2 + L, x1 = c.x1 > W - .05 ? W - G - L : c.x1 - T / 2 - L;
  const y0 = c.y0 <= Z + .05 ? Z + (q.includes('piso') ? 0 : T) + L : abajo ? c.y0 + T / 2 + L : c.y0 + L / 2;
  const y1 = c.y1 >= H - .05 ? H - (q.includes('soporte') ? 0 : 10) - L : arriba ? c.y1 - T / 2 - L : c.y1 - L / 2;
  const n = c.tipo === 'puerta_doble' ? Math.max(1, c.hojas || 1) : 1, sep = T + 2 * L;
  // uniones de hojas (1..n−1): con división de 15 mm, salvo las que se quitaron (fr.sin_div): ahí 3 mm entre hojas
  const sin = new Set(((frenteDe(m, c.col, c.fila) || {}).sin_div || []).map(Number));
  const seps = Array.from({ length: n - 1 }, (_, j) => (sin.has(j + 1) ? L : sep)), w = (x1 - x0 - seps.reduce((a, b) => a + b, 0)) / n;
  const hojas = [], divs = [], juntas = []; let x = x0;
  for (let i = 0; i < n; i++) {
    hojas.push({ x0: x, x1: x + w }); x += w;
    if (i < n - 1) { const s = seps[i]; juntas.push(x + s / 2); if (s > L + .01) divs.push({ i: i + 1, x: x + s / 2 }); x += s; }
  }
  return { x0, x1, y0, y1, n, w, sep, hojas, divs, juntas };
}
// Cubierta de un módulo en coordenadas locales: ancho W y fondo Dc (desde la pared hasta el canto)
// Vuelos de la cubierta (cm que sobresale del cuerpo por cada lado). Frente: 2 cm por defecto.
export const vuelosDe = (m) => {
  const v = (k, def) => (m[k] != null && m[k] !== '' ? Math.max(0, +m[k] || 0) : def), d = esIsla(m) ? OVER : 0; // isla: 6 cm en los 4 lados
  return { frente: v('vuelo_frente', OVER), atras: v('vuelo_atras', d), izq: v('vuelo_izq', d), der: v('vuelo_der', d) };
};
// Cubierta en coordenadas locales: x0..x1 (desde el costado izq.), z0..z1 (desde la pared; z1 = canto del frente)
export const cubiertaDe = (m) => {
  const v = vuelosDe(m), W = +m.ancho, z1 = +m.profundidad + (esIsla(m) ? 0 : tablero(m)) + v.frente; // la isla no tiene frentes por delante
  return { W, Dc: z1, x0: -v.izq, x1: W + v.der, z0: -v.atras, z1, v };
};
// Zonas de cubierta de un mueble en coordenadas locales ([{ x0, x1, z0, z1 }]): una en los muebles derechos y dos
// (la L) en el esquinero. Vacío si no lleva cubierta.
export function zonasCubierta(m) {
  if (!m?.cubierta || m.artefacto) return [];
  if (m.tipo === 'esquinero') return zonasCubiertaEsq(m);
  const c = cubiertaDe(m); return [{ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1 }];
}
const cubiertaArriba = (m) => (+m.elevacion || 0) + +m.alto + CT;
const dentroZonas = (zs, x, z, e = .5) => zs.some((r) => x >= r.x0 - e && x <= r.x1 + e && z >= r.z0 - e && z <= r.z1 + e);
// Artefactos sobre la cubierta, con medidas válidas y su rectángulo local (x0..x1, z0..z1; z crece hacia el frente).
// Se guardan con desde (del costado izquierdo) y frente (del canto del brazo 1 de la cubierta). Desde el 2026-11-25
// pueden quedar montados sobre la unión con el mueble vecino (cubierta continua), así que solo su centro queda dentro
// de este mueble. En el esquinero llevan giro (0 = de frente al brazo 1, ±90 = brazo 2, ±45 = en el rincón).
// pts = sus 4 esquinas en planta (locales, con el giro).
export function artefactosDe(m) {
  const zs = zonasCubierta(m); if (!zs.length) return [];
  const Dc = zs[0].z1, cl = (v, a, b) => Math.min(Math.max(v, a), b);
  const bx0 = Math.min(...zs.map((r) => r.x0)), bx1 = Math.max(...zs.map((r) => r.x1)), bz0 = Math.min(...zs.map((r) => r.z0)), bz1 = Math.max(...zs.map((r) => r.z1));
  return (m.artefactos || []).filter(Boolean).map((a) => {
    const def = ARTEFACTOS[a.tipo] || ARTEFACTOS.encimera_gas;
    const ancho = cl(+a.ancho || def.ancho, 20, 250), fondo = cl(+a.fondo || def.fondo, 20, 90);
    const cx = cl((+a.desde || 0) + ancho / 2, bx0, bx1), cz = cl(Dc - (+a.frente || 0) - fondo / 2, bz0, bz1);
    const giro = m.tipo === 'esquinero' ? +a.giro || 0 : 0;
    const pts = [[-ancho / 2, -fondo / 2], [ancho / 2, -fondo / 2], [ancho / 2, fondo / 2], [-ancho / 2, fondo / 2]].map(([x, z]) => { const [dx, dz] = girar(x, z, giro); return [cx + dx, cz + dz]; });
    const desde = cx - ancho / 2, frente = Dc - cz - fondo / 2;
    return { ...a, ancho, fondo, desde, frente, giro, cx, cz, x0: desde, x1: desde + ancho, z0: cz - fondo / 2, z1: cz + fondo / 2, pts };
  });
}
// Centro de un artefacto en planta (coordenadas del espacio)
export function centroArtefacto(m, aId) {
  const v = artefactosDe(m).find((x) => x.id === aId); if (!v) return null;
  const [dx, dz] = girar(v.cx, v.cz, +m.rotacion || 0); return [+m.x + dx, +m.z + dz];
}
// Mueve un artefacto de cubierta para que su centro quede en (wx, wz) del espacio (dueño, 2026-11-25): pasa al mueble
// cuya cubierta queda debajo de su centro y solo se acepta si las 4 esquinas se apoyan en alguna cubierta a la misma
// altura (cubierta continua entre muebles pegados). En el esquinero toma el giro del brazo donde cae (en el rincón
// conserva el que tenía); giro fuerza uno. Devuelve el id del mueble donde quedó, o null si ahí no se puede.
export function moverArtefacto(modelo, mId, aId, wx, wz, giro = null) {
  const m0 = modelo.modulos.find((x) => x.id === mId), raw = m0?.artefactos?.find((x) => x?.id === aId); if (!raw) return null;
  const v0 = artefactosDe(m0).find((x) => x.id === aId); if (!v0) return null;
  const local = (m, x, z) => girar(x - +m.x, z - +m.z, -(+m.rotacion || 0));
  const conCub = modelo.modulos.filter((m) => zonasCubierta(m).length);
  const dest = [m0, ...conCub.filter((m) => m !== m0)].find((m) => { const zs = zonasCubierta(m), [x, z] = local(m, wx, wz); return zs.length && dentroZonas(zs, x, z, 0); });
  if (!dest) return null;
  const zs = zonasCubierta(dest), [cx, cz] = local(dest, wx, wz);
  let gi = 0;
  if (dest.tipo === 'esquinero') {
    const izq = dest.esquina === 'izq', enB = dentroZonas([zs[1]], cx, cz, 0), rincon = !enB && cx >= zs[1].x0 && cx <= zs[1].x1;
    gi = giro != null ? giro : rincon ? (dest === m0 ? +raw.giro || 0 : 0) : enB ? (izq ? 90 : -90) : 0;
  }
  const cand = { ...raw, giro: gi, desde: cx - v0.ancho / 2, frente: zs[0].z1 - cz - v0.fondo / 2 };
  const v = artefactosDe({ ...dest, artefactos: [cand] })[0], y = cubiertaArriba(dest);
  const apoyada = v.pts.every(([lx, lz]) => {
    const [dx, dz] = girar(lx, lz, +dest.rotacion || 0), px = +dest.x + dx, pz = +dest.z + dz;
    return conCub.some((o) => Math.abs(cubiertaArriba(o) - y) < 1 && dentroZonas(zonasCubierta(o), ...local(o, px, pz)));
  });
  if (!apoyada) return null;
  raw.desde = Math.round(v.desde * 10) / 10; raw.frente = Math.round(v.frente * 10) / 10;
  if (dest.tipo === 'esquinero') raw.giro = gi; else delete raw.giro;
  if (dest !== m0) { m0.artefactos = m0.artefactos.filter((x) => x !== raw); dest.artefactos = [...(dest.artefactos || []), raw]; }
  return dest.id;
}

// Esquinas del mueble en planta (atrás-izq, atrás-der, frente-der, frente-izq), en coordenadas del espacio.
export function huella(m) {
  const W = +m.ancho, D = fondoTotal(m), r = +m.rotacion || 0;
  return [[0, 0], [W, 0], [W, D], [0, D]].map(([x, z]) => { const [a, b] = girar(x, z, r); return [+m.x + a, +m.z + b]; });
}
// Centro del mueble en planta
export function centro(m) { const h = huella(m); return [(h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2]; }
// Gira el mueble alrededor de su centro (mantiene el centro en su lugar)
export function rotarEnCentro(m, deg) {
  const [cx, cz] = centro(m);
  m.rotacion = ((deg % 360) + 360) % 360;
  const [lx, lz] = girar(+m.ancho / 2, fondoTotal(m) / 2, m.rotacion);
  m.x = Math.round((cx - lx) * 10) / 10; m.z = Math.round((cz - lz) * 10) / 10;
}

// Segmentos de muro (cara interior) del espacio: [{ i, a:[x,z], b:[x,z], largo, n:[nx,nz] hacia adentro, espesor, alto, etiqueta }]
// Muros sueltos (dueño, 2026-11-25): esp.tramos = [{ a:{x,z}, b:{x,z}, espesor, alto, etiqueta, vanos, oculto, invertir }],
// cada uno de 2 puntos, dibujado con 2 clics. Van después de los del contorno (i = n + j) y guardan sus datos en el tramo.
export const murosContorno = (esp) => { const P = esp?.puntos || []; return P.length < 2 ? 0 : esp.cerrado && P.length > 2 ? P.length : P.length - 1; };
// Datos (etiqueta, espesor, alto, vanos, oculto) del muro i, sea del contorno o suelto; se crean si faltan
export function metaMuro(esp, i) {
  const n = murosContorno(esp);
  if (i >= n) return esp.tramos?.[i - n] || {};
  esp.muros = Array.isArray(esp.muros) ? esp.muros : [];
  return (esp.muros[i] ||= {});
}
// Acabados del espacio (dueño, 2026-11-25): son la habitación real del proyecto (el botón «Muros» del portal la oculta
// completa y quedan solo los muebles). Suelo: esp.acabados.suelo. Muro: meta.acabado para el muro entero, o
// meta.zonas = [{ x0, x1, y0, y1, acabado }] si se dividió en la vista Frente (x desde el extremo izquierdo mirado desde
// adentro, y desde el piso; null = hasta el borde) para combinar materiales. Acabado = pintura lisa, azulejo, etc.
export const metaMuroLeer = (esp, i) => { const n = murosContorno(esp); return (i < n ? esp?.muros?.[i] : esp?.tramos?.[i - n]) || {}; };
export function rectZona(q, L, H) {
  const lim = (v, d, hi) => (v == null || v === '' ? d : Math.max(0, Math.min(hi, +v)));
  return { x0: lim(q?.x0, 0, L), x1: lim(q?.x1, L, L), y0: lim(q?.y0, 0, H), y1: lim(q?.y1, H, H) };
}
const conAcabado = (a) => (a?.patron && a.patron !== 'ninguno' ? a : null);
export function zonasMuro(esp, i, L, H) {
  const meta = metaMuroLeer(esp, i), zs = Array.isArray(meta.zonas) && meta.zonas.length ? meta.zonas : [{ acabado: meta.acabado }];
  return zs.map((q, z) => ({ ...rectZona(q, L, H), z, acabado: conAcabado(q?.acabado), dividido: zs.length > 1 }));
}
export function muros(esp) {
  const P = esp?.puntos || [], T = (esp?.tramos || []).filter((t) => t?.a && t?.b);
  if (P.length < 2 && !T.length) return [];
  const n = murosContorno(esp);
  const todos = [...P, ...T.flatMap((t) => [t.a, t.b])];
  const cx = (P.length ? P : todos).reduce((a, p) => a + +p.x, 0) / (P.length || todos.length), cz = (P.length ? P : todos).reduce((a, p) => a + +p.z, 0) / (P.length || todos.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = [+P[i].x, +P[i].z], b = [+P[(i + 1) % P.length].x, +P[(i + 1) % P.length].z];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    let nn = [-dz / L, dx / L];
    // "Adentro" = hacia el centro de los puntos (sirve para habitaciones y para cocinas en L o en U)
    if ((cx - (a[0] + b[0]) / 2) * nn[0] + (cz - (a[1] + b[1]) / 2) * nn[1] < 0) nn = [-nn[0], -nn[1]];
    const meta = esp.muros?.[i] || {};
    out.push({ i, a, b, largo: L, n: nn, espesor: +meta.espesor || 15, alto: +meta.alto || +esp.alto || 240, etiqueta: meta.etiqueta || '', oculto: !!meta.oculto, sol: !!meta.sol, vanos: Array.isArray(meta.vanos) ? meta.vanos : [], desfases: Array.isArray(meta.desfases) ? meta.desfases : [] });
  }
  // Muros que se mantienen unidos (dueño, 2026-12-25): si el muro de al lado está retraído (o adelantado) en la esquina, este se
  // alarga (o acorta) hasta tocar su cara real: ext0 al inicio (a) y ext1 al final (b), en cm a lo largo del muro.
  if (n > 2) for (const w of out) {
    const prev = out[w.i - 1] || (esp.cerrado ? out[n - 1] : null), next = out[w.i + 1] || (esp.cerrado ? out[0] : null);
    w.ext0 = extensionPorVecino(w, prev, false); w.ext1 = extensionPorVecino(w, next, true);
    // esquina hacia afuera: este muro rellena el cuadro que deja el grosor del vecino (en Planta); en esquinas hacia adentro no
    const dirF = [(w.b[0] - w.a[0]) / w.largo, (w.b[1] - w.a[1]) / w.largo];
    w.cierre = next && !next.oculto && dirF[0] * next.n[0] + dirF[1] * next.n[1] < -.2 ? next.espesor : 0;
  }
  (esp.tramos || []).forEach((t, j) => { // muros sueltos: adentro = hacia el centro del espacio (se puede invertir)
    if (!t?.a || !t?.b) return;
    const a = [+t.a.x, +t.a.z], b = [+t.b.x, +t.b.z], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    let nn = [-dz / L, dx / L];
    if ((cx - (a[0] + b[0]) / 2) * nn[0] + (cz - (a[1] + b[1]) / 2) * nn[1] < -1e-6) nn = [-nn[0], -nn[1]];
    if (t.invertir) nn = [-nn[0], -nn[1]];
    out.push({ i: n + j, tramo: j, a, b, largo: L, n: nn, espesor: +t.espesor || 15, alto: +t.alto || +esp.alto || 240, etiqueta: t.etiqueta || '', oculto: !!t.oculto, sol: !!t.sol, vanos: Array.isArray(t.vanos) ? t.vanos : [], desfases: Array.isArray(t.desfases) ? t.desfases : [] });
  });
  return out;
}

// cuánto debe alargarse el muro w en su extremo (fin = b) para tocar la cara real del vecino A, retraído o adelantado en esa esquina
function extensionPorVecino(w, A, fin) {
  if (!A || A.oculto) return 0;
  const q = fin ? w.b : w.a, cerca = (p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
  if (!cerca(A.a) && !cerca(A.b)) return 0;
  const O = ejeMuro(A).O, dJ = Math.hypot(O[0] - q[0], O[1] - q[1]) < 1 ? 0 : A.largo; // d de la esquina en el muro vecino
  const c = desfaseEn(desfasesDe(A), dJ); if (Math.abs(c) < .001) return 0;
  const u = fin ? [(w.b[0] - w.a[0]) / w.largo, (w.b[1] - w.a[1]) / w.largo] : [(w.a[0] - w.b[0]) / w.largo, (w.a[1] - w.b[1]) / w.largo];
  const den = u[0] * A.n[0] + u[1] * A.n[1]; if (Math.abs(den) < .2) return 0; // casi paralelos: no se alarga
  return -c / den;
}
// alargues del muro en su extremo izquierdo y derecho (mirado desde adentro, como los vanos)
export function extremosLocales(w) {
  const aEsO = ejeMuro(w).O === w.a, e0 = +w.ext0 || 0, e1 = +w.ext1 || 0;
  return { izq: aEsO ? e0 : e1, der: aEsO ? e1 : e0 };
}

// ----- ventanas y puertas (vanos) en los muros -----
// Modelos de referencia: se insertan con estas medidas y luego se ajustan (ancho, alto, antepecho).
export const VANOS = {
  ventana: { nombre: 'Ventana', ancho: 120, alto: 110, antepecho: 100, hojas: 2 },
  ventana_cocina: { nombre: 'Ventana sobre cubierta', ancho: 100, alto: 70, antepecho: 110, hojas: 2 },
  ventana_alta: { nombre: 'Ventana alta', ancho: 80, alto: 40, antepecho: 170, hojas: 1 },
  ventanal: { nombre: 'Ventanal corredero', ancho: 180, alto: 210, antepecho: 0, hojas: 2 },
  puerta: { nombre: 'Puerta', ancho: 80, alto: 200, antepecho: 0, hojas: 1, puerta: true },
  puerta_doble: { nombre: 'Puerta doble', ancho: 140, alto: 200, antepecho: 0, hojas: 2, puerta: true },
  vano: { nombre: 'Vano libre', ancho: 90, alto: 210, antepecho: 0, hojas: 0 },
};
// Eje de un muro mirado desde adentro: u = de izquierda a derecha, O = extremo izquierdo (desde = 0),
// rot = giro de un mueble apoyado en él, linea = posición de su cara interior a lo largo de n.
export function ejeMuro(w) {
  const u = [w.n[1], -w.n[0]];
  const sa = w.a[0] * u[0] + w.a[1] * u[1], sb = w.b[0] * u[0] + w.b[1] * u[1];
  const O = sa <= sb ? w.a : w.b;
  const rot = ((Math.round(Math.atan2(w.n[0], w.n[1]) * 180 / Math.PI) % 360) + 360) % 360;
  return { u, O, rot, linea: w.a[0] * w.n[0] + w.a[1] * w.n[1] };
}
// Desfases del muro (dueño, 2026-12-25): un tramo del muro que no está a ras del resto, medido en terreno. cm > 0 = retraído
// (más hacia atrás, alejado de la habitación); cm < 0 = adelantado. desde/hasta como los vanos: desde el extremo izquierdo mirando desde adentro.
export function desfasesDe(w) {
  return (w.desfases || []).map((f, k) => f && ({ f, k })).filter(Boolean).map(({ f, k }) => { // k = lugar en la lista guardada (para editarlo)
    const desde = Math.min(Math.max(0, +f.desde || 0), w.largo), hasta = Math.min(Math.max(desde, +f.hasta || 0), w.largo);
    return { id: f.id || '', k, desde, hasta, cm: Math.max(-100, Math.min(100, +f.cm || 0)) };
  }).filter((f) => f.hasta - f.desde > .05 && Math.abs(f.cm) > .01).sort((a, b) => a.desde - b.desde);
}
// cuánto está retraído el muro a d cm de su extremo izquierdo (suma de los desfases que lo cubren)
export const desfaseEn = (F, d) => F.reduce((s, f) => (d > f.desde - 1e-6 && d < f.hasta + 1e-6 ? s + f.cm : s), 0);
// Vanos del muro con medidas válidas (dentro del muro). desde = distancia desde el extremo izquierdo.
export function vanosDe(w) {
  return (w.vanos || []).filter(Boolean).map((v) => {
    const def = VANOS[v.tipo] || VANOS.vano;
    const ancho = Math.min(Math.max(10, +v.ancho || def.ancho), w.largo);
    const alto = Math.min(Math.max(10, +v.alto || def.alto), w.alto);
    const antepecho = def.puerta ? 0 : Math.min(Math.max(0, +v.antepecho || 0), w.alto - alto);
    const desde = Math.min(Math.max(0, +v.desde || 0), w.largo - ancho);
    // abre / bisagra (dueño, 2026-12-29): hacia dónde abre una puerta del muro (de partida adentro, bisagra a la izquierda: como se dibujaba)
    return { id: v.id || '', tipo: VANOS[v.tipo] ? v.tipo : 'vano', ancho, alto, antepecho, desde, abre: v.abre === 'afuera' ? 'afuera' : 'adentro', bisagra: v.bisagra === 'der' ? 'der' : 'izq', ...(v.material ? { material: v.material } : {}) };
  });
}

// Huecos que parten el muro a ras de piso: una ventana que va encima de una puerta (u otro hueco) no lo parte otra vez,
// queda «sobre» el de abajo y lo acompaña al moverlo. Primero mandan las puertas y después el hueco más bajo.
const SOLAPE = 2; // cm: hasta ahí son dos huecos vecinos; más, uno está encima del otro
function huecosDelMuro(w) {
  const V = vanosDe(w), base = [], encima = [], puerta = (v) => (VANOS[v.tipo].puerta ? 0 : 1);
  for (const v of [...V].sort((a, b) => puerta(a) - puerta(b) || a.antepecho - b.antepecho || b.ancho - a.ancho)) {
    const bajo = base.find((o) => Math.min(o.desde + o.ancho, v.desde + v.ancho) - Math.max(o.desde, v.desde) > SOLAPE);
    if (bajo) encima.push({ v, bajo: bajo.id }); else base.push(v);
  }
  return { base: base.sort((a, b) => a.desde - b.desde), encima };
}
// Paños de un muro entre sus puertas, ventanas y vanos: [{ d0, d1, vano, id }] medidos desde el extremo izquierdo (mirado
// desde adentro); vano = '' donde hay muro, o el tipo de hueco que ocupa ese paño.
export function tramosMuro(w) {
  const out = []; let x = 0;
  for (const v of huecosDelMuro(w).base) {
    const d0 = v.desde - x >= .5 ? v.desde : x, d1 = v.desde + v.ancho;
    if (d0 > x) out.push({ d0: x, d1: d0, vano: '', id: '' });
    out.push({ d0, d1, vano: VANOS[v.tipo].puerta ? 'puerta' : v.tipo === 'vano' ? 'vano' : 'ventana', id: v.id });
    x = d1;
  }
  if (w.largo - x >= .5) out.push({ d0: x, d1: w.largo, vano: '', id: '' });
  return out;
}

// Escribir la medida del paño j del muro i (dueño, 2026-12-21). El largo del muro no cambia: si el paño es un hueco,
// cambia su ancho (parte en el mismo lugar); si es muro, se corre el hueco que viene después (en el último paño, el de
// antes). Lo que va encima de ese hueco se mueve con él. Devuelve '' si quedó hecho, o por qué no se puede.
export function cambiarTramo(esp, i, j, valor) {
  const w = muros(esp).find((x) => x.i === i), T = w ? tramosMuro(w) : [], t = T[j]; if (!t) return 'Ese paño ya no existe.';
  const { base, encima } = huecosDelMuro(w), L = w.largo, r = (v) => Math.round(v * 10) / 10, de = (q) => q && base.find((x) => x.id === q.id);
  let v, desde, ancho;
  if (t.vano) {
    v = de(t); desde = v.desde; ancho = valor;
    if (ancho < 10) return 'Una puerta, ventana o vano mide al menos 10 cm.';
  } else {
    if (valor < 0) return 'La medida no puede ser negativa.';
    v = de(T[j + 1]);
    if (v) { desde = t.d0 + valor; ancho = v.ancho; }
    else { v = de(T[j - 1]); if (!v) return 'Este muro no tiene huecos: cambia su largo total.'; ancho = v.ancho; desde = L - valor - ancho; }
  }
  if (desde < -.05 || desde + ancho > L + .05) return `No cabe: el muro mide ${r(L)} cm.`;
  const pisa = (o, a, b) => a < o.desde + o.ancho - .05 && b > o.desde + .05;
  if (base.some((o) => o.id !== v.id && pisa(o, desde, desde + ancho) && !pisa(o, v.desde, v.desde + v.ancho))) return 'No cabe: se montaría sobre otra puerta o ventana de este muro.';
  const lista = metaMuro(esp, i).vanos || [], raw = (id) => lista.find((x) => x && (x.id || '') === id);
  if (!raw(v.id)) return 'No encontré ese hueco.';
  Object.assign(raw(v.id), { desde: r(Math.max(0, desde)), ancho: r(ancho) });
  for (const e of encima.filter((x) => x.bajo === v.id)) {
    const q = raw(e.v.id); if (!q) continue;
    const an = Math.abs(e.v.ancho - v.ancho) <= SOLAPE ? ancho : e.v.ancho; // del mismo ancho: sigue igual de ancho
    Object.assign(q, { desde: r(Math.max(0, Math.min(L - an, e.v.desde + desde - v.desde))), ancho: r(an) });
  }
  return '';
}

// Distancia desde el punto p, en la dirección dir, hasta la cara interior del muro más cercano.
// Cara interior real del muro, de a a b, con sus desfases (dueño, 2026-12-25): un tramo retraído deja un hueco que es suelo
// (la habitación se agranda ahí) y uno adelantado es muro que se mete en ella; cada escalón es un trozo de muro perpendicular.
export function polilineaMuro(w) {
  const F = desfasesDe(w), X = extremosLocales(w);
  if (!F.length && !X.izq && !X.der) return [w.a, w.b];
  const E = ejeMuro(w), cs = [...new Set([0, w.largo, ...F.flatMap((f) => [f.desde, f.hasta])])].sort((p, q) => p - q);
  const P = (d, off) => [E.O[0] + E.u[0] * d - w.n[0] * off, E.O[1] + E.u[1] * d - w.n[1] * off], pts = [];
  for (const d of cs) {
    const o1 = desfaseEn(F, Math.max(0, d - .01)), o2 = desfaseEn(F, Math.min(w.largo, d + .01));
    pts.push(P(d <= 0 ? -X.izq : d >= w.largo ? w.largo + X.der : d, d <= 0 ? o2 : o1)); if (d > 0 && d < w.largo && Math.abs(o1 - o2) > .001) pts.push(P(d, o2));
  }
  const dA = (q) => Math.hypot(q[0] - w.a[0], q[1] - w.a[1]);
  return dA(pts[0]) <= dA(pts[pts.length - 1]) ? pts : pts.reverse();
}
export const segmentosMuro = (w) => { const q = polilineaMuro(w); return q.slice(1).map((b, i) => [q[i], b]); };
// Contorno del muro como masa (dueño, 2026-12-25): la cara interior con sus escalones (`dentro`, = polilineaMuro) y la de afuera
// a espesor constante (`fuera`). Cada tramo del muro (también el escalón perpendicular de un retranque) tiene su grosor:
// un nicho de 40 cm queda con sus 2 costados de muro, como en una planta de arquitectura. Los giros son de 90°, así que la
// esquina de afuera es el vértice más los dos espesores. Con eso Planta dibuja una sola masa y el 3D cierra los cantos.
export function contornoMuro(w) {
  const P = polilineaMuro(w).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .01);
  if (P.length < 2) return { dentro: P, fuera: P };
  const e = w.espesor, segs = P.slice(1).map((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
  // de qué lado de la marcha queda la masa: el de afuera (−n) en un tramo paralelo al muro
  const eje = segs.find((t) => Math.abs(t[0] * w.n[0] + t[1] * w.n[1]) < .1) || segs[0];
  const lado = Math.sign(-eje[1] * -w.n[0] + eje[0] * -w.n[1]) || 1;
  const nm = segs.map((t) => [-t[1] * lado, t[0] * lado]); // normal hacia la masa de cada tramo
  const fuera = P.map((q, i) => {
    const a = nm[Math.max(0, i - 1)], b = nm[Math.min(nm.length - 1, i)];
    const mismo = a[0] * b[0] + a[1] * b[1] > .99; // dos tramos en línea: un solo espesor
    return [q[0] + (mismo ? a[0] : a[0] + b[0]) * e, q[1] + (mismo ? a[1] : a[1] + b[1]) * e];
  });
  if (w.cierre > 0) { // rellena la esquina del final con el grosor del muro vecino
    const t = segs[segs.length - 1], c = w.cierre, d = P[P.length - 1], f = fuera[fuera.length - 1];
    return { dentro: [...P, [d[0] + t[0] * c, d[1] + t[1] * c]], fuera: [...fuera, [f[0] + t[0] * c, f[1] + t[1] * c]] };
  }
  return { dentro: P, fuera };
}
export function distanciaAMuro(esp, p, dir) {
  let best = Infinity;
  for (const w of muros(esp)) {
    if (w.oculto) continue; // muro eliminado: no hay pared ahí
    for (const [a, b] of segmentosMuro(w)) {
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const den = dir[0] * ez - dir[1] * ex;
      if (Math.abs(den) < 1e-9) continue; // paralelo
      const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den;   // avance sobre el rayo
      const u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den; // posición en el muro (0..1)
      if (t > -1 && u >= -0.001 && u <= 1.001 && t < best) best = t;
    }
  }
  return best;
}

// Distancias del mueble a los muros desde el centro de cada lado: { atras, derecha, frente, izquierda } → { d, desde, dir }
export function distancias(m, esp) {
  const h = huella(m), out = {};
  const lados = { atras: [h[0], h[1]], derecha: [h[1], h[2]], frente: [h[2], h[3]], izquierda: [h[3], h[0]] };
  const [cx, cz] = centro(m);
  for (const [k, [a, b]] of Object.entries(lados)) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let dir = [mid[0] - cx, mid[1] - cz]; const L = Math.hypot(...dir) || 1; dir = [dir[0] / L, dir[1] / L];
    const d = distanciaAMuro(esp, mid, dir);
    if (isFinite(d)) out[k] = { d, desde: mid, dir };
  }
  return out;
}

// Distancias de un artefacto de cubierta a los muros (dueño, 2026-11-25), igual que las de un mueble: desde el centro
// de cada lado, hacia afuera. { atras, derecha, frente, izquierda } → { d, desde, dir } (en el espacio).
export function distanciasArtefacto(m, aId, esp) {
  const v = artefactosDe(m).find((x) => x.id === aId); if (!v) return {};
  const r = +m.rotacion || 0, mundo = ([lx, lz]) => { const [dx, dz] = girar(lx, lz, r); return [+m.x + dx, +m.z + dz]; };
  const h = v.pts.map(mundo), c = mundo([v.cx, v.cz]), out = {};
  const lados = { atras: [h[0], h[1]], derecha: [h[1], h[2]], frente: [h[2], h[3]], izquierda: [h[3], h[0]] };
  for (const [k, [a, b]] of Object.entries(lados)) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let dir = [mid[0] - c[0], mid[1] - c[1]]; const L = Math.hypot(...dir) || 1; dir = [dir[0] / L, dir[1] / L];
    const d = distanciaAMuro(esp, mid, dir);
    if (isFinite(d)) out[k] = { d, desde: mid, dir };
  }
  return out;
}

// Límites del modelo completo (cm) para encuadrar: muebles girados y muros.
export function limites(modelo, { conMuros = true } = {}) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y1 = 0;
  for (const m of modelo.modulos) {
    for (const [x, z] of huella(m)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    y1 = Math.max(y1, +m.elevacion + +m.alto + (m.cubierta ? espesorCub(m) : 0));
  }
  for (const o of modelo.objetos || []) { // electrodomésticos sueltos
    const r = Math.max(+o.ancho || 0, +o.fondo || 0) / 2;
    x0 = Math.min(x0, +o.x - r); x1 = Math.max(x1, +o.x + r); z0 = Math.min(z0, +o.z - r); z1 = Math.max(z1, +o.z + r);
    y1 = Math.max(y1, (+o.elevacion || 0) + (+o.alto || 0));
  }
  if (conMuros) for (const w of muros(modelo.espacio)) {
    for (const [x, z] of [w.a, w.b]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    y1 = Math.max(y1, w.alto);
  }
  if (!isFinite(x0)) { x0 = 0; x1 = 120; z0 = 0; z1 = 60; y1 = 90; }
  return { x0, x1, y0: 0, y1, z0, z1, w: x1 - x0, h: y1, d: z1 - z0 };
}

// ----- dibujo CSS 3D -----
// st: escenario de css3d/engine.js. capas: { zocalo, cuerpo, frentes, tiradores, cubierta, muros } (true = visible).
// mats: { cuerpo, frente, zocalo, cubierta } → valores CSS "background" para cada material.
// Cada mueble se dibuja en un grupo con origen en su esquina trasera izquierda y girado en planta
// (igual que three/mueble.js), así el editor y el portal ubican todo en el mismo lugar.
// fabricacion: dibuja el mueble tal como se arma (basales sin techo, con soportes de 10 cm; puertas 7 cm bajo la
// cubierta o 1 cm sin ella; zócalo de pino). Por ahora solo lo usa el editor; el portal del cliente va sin él.
export function dibujar(st, modelo, { capas = {}, mats = {}, sel = null, fabricacion = false, interior = null, abrir = null, pisoClic = false } = {}) {
  st.clear();
  const ver = (k) => capas[k] !== false;
  const SOPORTE = 10;                       // alto de los soportes horizontales (cm)
  const PINO = { bg: mats.pino || 'linear-gradient(180deg, #d8bd94, #c7a877)' }; // pino tapa canteada
  const M = {
    cuerpo: { bg: mats.cuerpo || '#e9e6df' },
    frente: { bg: mats.frente || '#cfc6b8' },
    zocalo: { bg: mats.zocalo || '#3a3836' },
    cubierta: { bg: mats.cubierta || '#cfc9bc' },
    cubiertaDe: mats.cubiertaDe ? (m) => { const bg = mats.cubiertaDe(m); return bg ? { bg } : null; } : null, // fondo propio de la cubierta de cada mueble (cubierta_mat o elegida por mueble); null = la general
    muro: { bg: mats.muro || '#57534e' },     // muros claros sobre el fondo oscuro, para que el espacio se lea
    cantoMuro: { bg: '#b9b2a7' },
    marco: { bg: mats.marco || '#d8d5cf' },
    vidrio: { bg: 'linear-gradient(135deg, rgba(196, 220, 232, .42), rgba(120, 150, 170, .18) 60%, rgba(196, 220, 232, .3))' },
    hoja: { bg: mats.hoja || '#b49a78' },
    costado: { bg: mats.costado || mats.cuerpo || '#e9e6df' }, // costados visibles (cuerpo o igual a la melamina)
    lavaplatos: mats.lavaplatos || 'acero', cocina: mats.cocina || 'acero',
    manilla: { bg: '#2a2725' },
    piso: mats.piso || '#2a2826',
    material: mats.material, // resolver de materiales por pieza (lo usan también las ventanas y puertas)
  };
  if (ver('muros')) dibujarEspacio(st, modelo.espacio, M, { canto: ver('cantoMuro'), acab: ver('acabados'), pisoClic });
  const uniones = unionesL(modelo); // muebles en L: zócalo y trasera compartidos

  const conLuz = []; // muebles con luces sobre alguna placa: se dibujan al final, ya con sus cajas
  modelo.modulos.forEach((orig) => {
    const cu = cuerpoDe(orig), m = cu.m; // con placas agregadas, el cuerpo se achica por dentro de la medida
    const W = +m.ancho, H = +m.alto, D = +m.profundidad;
    const Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0);
    const id = m.id;
    const T = tablero(m); // 1,5 cm (melamina 15 mm) o 1,8 cm
    const TC = grosorCostado(m), isla = esIsla(m), zT = traseraPorDetras(m, modelo), tm = zT > 0; // costado (doble en la isla, crece hacia adentro); zT: melamina por detrás
    const Di = D - zT, zi = zT + Di / 2; // fondo y centro de todo lo que va delante de la trasera
    const ZF = isla ? D : D + T;                  // cara de adelante de los frentes (en la isla, empotrados al ras)
    // canto a la vista de una división: el material que se le soltó encima (clave «…|canto») o, en la isla, el color del frente
    const canto = (base, key) => {
      const pc = key && propio(`${key}|canto`); if (!isla && !pc) return base;
      const f = pc || M.frente; return (c) => (c === 'front' ? f : typeof base === 'function' ? base(c) : base);
    };
    let G0 = st.group({ x: +orig.x, y: +orig.elevacion, z: +orig.z, ry: +orig.rotacion || 0 });
    const lucesPlaca = (orig.luces || []).filter((L) => String(L?.en).startsWith('p:'));
    if (lucesPlaca.length) { const cajas = []; conLuz.push({ id, mueble: orig, grupo: G0, cajas, luces: lucesPlaca }); G0 = registrarCajas(G0, cajas); }
    if (Object.keys(m.materiales || {}).some((k) => k.includes('|canto:'))) G0 = conCantos(G0, m, mats); // tapacantos por borde
    if (orig.recortes) G0 = conRecortes(G0, orig); // traseras y placas con medidas propias
    const G = m === orig ? G0 : G0.group({ x: cu.dx, y: cu.dy, z: cu.dz });
    if (ver('cuerpo')) for (const c of cajasPlacas(orig)) {
      const mid = orig.materiales?.[`placa|${c.p.id}`], bg = mid && mats.material?.(mid);
      G0.box({ w: c.x1 - c.x0, h: c.y1 - c.y0, d: c.z1 - c.z0, x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, z: (c.z0 + c.z1) / 2, tex: bg ? { bg } : M.frente, ref: `${id}|placa|${c.p.id}` });
    }
    const B = (o, mat, ref) => G.box({ ...o, tex: mat, ref });
    if (m.artefacto) { dibujarCocinaPiso(G, m, M.cocina); return; } // cocina de piso: no lleva cuerpo de melamina
    const propioE = (...claves) => { for (const k of claves) { const mid = m.materiales?.[k]; const bg = mid && mats.material?.(mid); if (bg) return { bg }; } return null; };
    const deMaterial = (v) => { const bg = mats.material?.(String(v).replace(/^durolac:/, '')); return bg ? { bg } : null; };
    if (m.tipo === 'esquinero') {
      // lo de adentro y las partes que se mueven: en la vista 3/4, o con puertas abiertas en la vista normal (como los basales)
      const abre = interior || abrir, deSuBrazo = (x) => !!abre && modelo.modulos.some((a) => a.id === abre.id && a.anexo?.brazo && a.anexo.esq === x.id); // al abrir su brazo se ve lo de adentro
      const adentro = (x) => (abre?.id === x.id ? abre : deSuBrazo(x) ? { id: x.id, abiertos: [] } : abre && x.union?.con === abre.id ? { id: x.id, abiertos: abre.abiertos, socio: { id: abre.id, lado: modelo.modulos.find((a) => a.id === abre.id)?.union?.lado } } : null);
      const oe = { M, ver: (k) => k !== 'cubierta' && ver(k), fab: fabricacion, propio: propioE, deMaterial, PINO, tiradorDef, colorTirador: (c) => COLORES_TIRADOR[c] || c, interior: adentro(m) }; // el que comparte compartimento también muestra su interior
      dibujarEsquinero(G, m, oe);
      if (ver('luces')) for (const L of m.luces || []) if (L) dibujarLuzEsquinero(G, m, L);
      if (ver('cubierta') && interior?.id !== m.id) { // la cubierta va sobre la medida completa (con las placas)
        dibujarEsquinero(G0, orig, { ...oe, ver: (k) => k === 'cubierta', interior: null, sin: sinterizada(orig) ? { reg: regruesoDe(orig), g: GROSOR_SIN } : null, respaldo: orig.cubierta_respaldo ? { sinA: !!orig.cubierta_respaldo_sin?.a, sinB: !!orig.cubierta_respaldo_sin?.b, al: respaldoAlto(orig), g: sinterizada(orig) ? GROSOR_SIN : 2 } : null });
        for (const a of artefactosDe(orig)) dibujarArtefacto(G0, a, +orig.alto + espesorCub(orig), `${id}|a|${a.id}`, M); // lavaplatos o encimera sobre la L
      }
      return;
    }
    const esBasal = m.tipo !== 'aereo' && m.tipo !== 'torre';
    const fab = fabricacion && !m.artefacto;
    const recorteSup = fab ? arribaFrentes(m, m.anexo) : 0; // cuánto bajan los frentes del borde superior (una sección va bajo la cubierta del esquinero)

    // Material propio de una pieza (si el editor le asignó uno), probando de la clave más específica a la general
    const propio = (...claves) => {
      for (const k of claves) { const mid = m.materiales?.[k]; const bg = mid && mats.material?.(mid); if (bg) return { bg }; }
      return null;
    };
    // Anexo de un esquinero (dueño, 2026-11-26): el basal que absorbió el esquinero va dentro de él, sin zócalo, base,
    // trasera ni soportes propios (los del esquinero siguen por encima) y sin su costado de afuera (lo pone el esquinero)
    const anexo = m.anexo || null;
    const quitada = (p) => (Array.isArray(m.quitar) && m.quitar.includes(p)) || (!!anexo && (p === anexo.fuera || p === 'fondo' || p === 'soporte' || (!!anexo.brazo && (p === 'izq' || p === 'der'))));
    const uA = uniones.find((u) => u.A === orig), uB = uniones.find((u) => u.B === orig);
    // Mueble enfocado en el portal (dueño, 2026-11-25): sus puertas abren según su bisagra (recta 90°, semicurva 110°) y
    // sus cajones salen lo que mide su corredera. Cada parte que se mueve va en un grupo con su posición cerrada y abierta.
    // el brazo de un esquinero va con él: al enfocar el esquinero, sus puertas y cajones también se abren (dueño, 2026-12-07)
    const abre = (abrir?.id === id || (!!m.anexo?.brazo && m.anexo.esq === abrir?.id)) && !m.artefacto, abiertos = abrir?.abiertos || [], grupos = {};
    // esquina con cajones escondidos: entre la placa y su puerta no va división ni repisas
    const rinc = rincones(orig, zT).filter((r) => !r.error), sinDiv = new Set(rinc.filter((r) => !r.division).map((r) => Math.min(r.col, r.puerta))), sinRep = new Set(rinc.flatMap((r) => [r.col, r.puerta]));
    const placaZ = (p) => B({ w: p.x1 - p.x0, h: Z, d: p.z1 - p.z0, x: (p.x0 + p.x1) / 2, y: Z / 2, z: (p.z0 + p.z1) / 2 }, deMaterial(p.v) || M.zocalo, `${id}|zocalo|${p.cara}`);
    const MZ = (pinturaZocalo(m) && propio('zocalo')) || (fab ? PINO : M.zocalo); // el pino: a la vista o pintado
    if (anexo) { /* sin zócalo propio: va el del esquinero */ } else if (ver('zocalo') && Z > 0 && uA) { // mueble en L: un solo zócalo en L (6 tablas) bajo los dos
      const zl = zocaloL(uA, T);
      for (const t of zl.pino) B({ w: t.x1 - t.x0, h: Z, d: t.z1 - t.z0, x: (t.x0 + t.x1) / 2, y: Z / 2, z: (t.z0 + t.z1) / 2 }, MZ, `${id}|zocalo`);
      zl.placas.forEach(placaZ);
    } else if (ver('zocalo') && Z > 0 && !uB) { // marco de 4 tablas bajo el cuerpo (no se ve vacío por los costados)
      const zr = marcoZocalo(m, T), rz = `${id}|zocalo`;
      zr.placas.forEach(placaZ); // placas de melamina o cholguán en las caras elegidas
      const ancho = zr.x1 - zr.x0, fondo = zr.z1 - zr.z0;
      B({ w: ancho, h: Z, d: T, x: (zr.x0 + zr.x1) / 2, y: Z / 2, z: zr.z1 - T / 2 }, MZ, rz);              // frente
      B({ w: ancho, h: Z, d: T, x: (zr.x0 + zr.x1) / 2, y: Z / 2, z: zr.z0 + T / 2 }, MZ, rz);              // atrás
      B({ w: T, h: Z, d: fondo - 2 * T, x: zr.x0 + T / 2, y: Z / 2, z: (zr.z0 + zr.z1) / 2 }, MZ, rz);      // izquierda
      B({ w: T, h: Z, d: fondo - 2 * T, x: zr.x1 - T / 2, y: Z / 2, z: (zr.z0 + zr.z1) / 2 }, MZ, rz);      // derecha
    }
    if (ver('cuerpo')) {
      // costados: por dentro siempre del color del cuerpo; por fuera, como se eligió (general o de este mueble)
      const MC = isla || m.costados === 'frente' ? M.frente : m.costados === 'cuerpo' ? M.cuerpo : M.costado;
      const lado = (cara, p) => propio(`cuerpo|${p}`, 'cuerpo') || ((c) => (c === cara || c === 'front' || c === 'top' || c === 'bottom' ? MC : M.cuerpo));
      const tab = (p) => propio(`cuerpo|${p}`, 'cuerpo') || M.cuerpo;
      const piso = quitada('piso') ? Z : Z + T; // sin base: el interior llega hasta abajo (ej. sobre una cubierta)
      // Costados alargados hacia atrás (isla con barra): llegan hasta la línea de la cubierta y bajan al piso, y el fondo
      // (los listones) queda retirado: el hueco sirve para las sillas.
      const ext = Math.max(0, +m.costados_atras || 0), cy0 = ext ? 0 : Z, dentro = traseraDentro(m), z0c = ext ? -ext : dentro ? 0 : zT; // los costados alargados pasan por detrás de la trasera
      const bajaT = dentro ? traseraBaja(m) : 0; // si la trasera baja hasta el piso, la base se corta delante de ella
      const costado = (p, x, cara) => { // entero, o en partes si se dividió (cada parte se elige y se borra aparte)
        if (quitada(p)) return;
        const ps = partesCostado(m, p);
        if (!ps) { B({ w: TC, h: H - cy0, d: D - z0c, x, y: cy0 + (H - cy0) / 2, z: (D + z0c) / 2 }, lado(cara, p), `${id}|cuerpo|${p}`); return; }
        const bc = { y0: cy0, y1: H, z0: z0c, z1: D };
        ps.forEach((q, i) => {
          const r = rectParte(q, bc);
          if (r.y1 - r.y0 > .1 && r.z1 - r.z0 > .1) B({ w: TC, h: r.y1 - r.y0, d: r.z1 - r.z0, x, y: (r.y0 + r.y1) / 2, z: (r.z0 + r.z1) / 2 }, lado(cara, p), `${id}|cuerpo|${p}|p${i}`);
        });
      };
      costado('izq', TC / 2, 'left'); costado('der', W - TC / 2, 'right');
      if (!quitada('piso') && !anexo) B({ w: W - 2 * TC, h: T, d: dentro && !bajaT ? D : Di, x: W / 2, y: Z + T / 2, z: dentro && !bajaT ? D / 2 : zi }, canto(tab('piso')), `${id}|cuerpo|piso`); // base (el anexo se apoya en la del esquinero)
      if (isla) { // divisiones entre columnas: sus cantos se ven entre las puertas empotradas
        const xs = [...new Set(celdas(m).filter((c) => c.x1 < W - .05 && bordeDeColumna(m, c.col, c.x1)).map((c) => +c.x1.toFixed(2)))];
        xs.forEach((x, i) => B({ w: T, h: H - piso, d: D - T, x, y: piso + (H - piso) / 2, z: T + (D - T) / 2 }, canto(propio(`div|${i}`, 'cuerpo') || M.cuerpo, `div|${i}`), `${id}|cuerpo|dv${i}`));
      }
      // Techo de melamina: por defecto los basales no llevan (quedan abiertos arriba) y aéreos y torres sí;
      // cada mueble puede forzarlo con m.techo = 'si' | 'no' (ej. el nicho del microondas o una torre con placa arriba)
      const conTechoDib = m.techo === 'si' ? true : m.techo === 'no' ? false : !(fab && esBasal);
      if (!quitada('techo') && conTechoDib) B({ w: W - 2 * T, h: T, d: dentro ? D : Di, x: W / 2, y: H - T / 2, z: dentro ? D / 2 : zi }, tab('techo'), `${id}|cuerpo|techo`); // techo
      if (!quitada('fondo') && dentro) { // melamina por dentro: sobre la base y entre los costados
        const x0 = quitada('izq') ? 0 : TC, x1 = W - (quitada('der') ? 0 : TC), y0 = bajaT ? Z : piso, y1 = H - (!quitada('techo') && conTechoDib ? T : 0);
        B({ w: x1 - x0, h: y1 - y0, d: T, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: T / 2 }, tab('fondo'), `${id}|cuerpo|fondo`);
      }
      else if (!quitada('fondo') && tm && !anexo) { // isla o costados alargados: la melamina va por detrás
        B({ w: W - (ext ? 2 * TC : 0), h: H - Z, d: T, x: W / 2, y: Z + (H - Z) / 2, z: T / 2 }, isla ? propio('cuerpo|fondo') || M.frente : tab('fondo'), `${id}|cuerpo|fondo`);
      }
      else if (!quitada('fondo') && !uB) B({ w: W, h: H - Z, d: .3, x: W / 2, y: Z + (H - Z) / 2, z: -.15 }, tab('fondo'), `${id}|cuerpo|fondo`); // cholguán por detrás de los costados, de abajo del cuerpo hasta arriba: tapa los cantos y el soporte de pino
      if (uB && !quitada('fondo') && !tm) { // mueble en L: la trasera es una sola pieza que sigue y tapa el costado del mueble de la esquina
        const ex = +uB.A.profundidad, x0 = uB.ladoB === 'izq' ? -ex : 0, x1 = uB.ladoB === 'izq' ? W : W + ex;
        B({ w: x1 - x0, h: H - Z, d: .3, x: (x0 + x1) / 2, y: Z + (H - Z) / 2, z: -.15 }, tab('fondo'), `${id}|cuerpo|fondo`);
      }
      // Soportes horizontales de 10 cm (fabricación): delantero de melamina, trasero(s) de pino tapa
      if (fab && !anexo && (esBasal || m.tipo === 'aereo')) {
        // en L (basales): cada soporte llega hasta la unión a 45° de la esquina
        const uS = esBasal && (uA || uB), sL = uS ? soportesL(uS)[uA ? 'A' : 'B'] : null;
        const tramo = (k) => (sL ? sL[k] : { x0: TC, x1: W - TC });
        const tf = tramo('frente'), ta = tramo('atras');
        if (!quitada('soporte')) B({ w: tf.x1 - tf.x0, h: SOPORTE, d: T, x: (tf.x0 + tf.x1) / 2, y: H - SOPORTE / 2, z: D - T / 2 }, propio('soporte') || (isla ? M.frente : M.cuerpo), `${id}|soporte|frente`); // color propio por mueble (en la isla se ve: color del frente)
        B({ w: ta.x1 - ta.x0, h: SOPORTE, d: T, x: (ta.x0 + ta.x1) / 2, y: H - SOPORTE / 2, z: tm ? T + T / 2 : T / 2 }, propio('soporte_atras') || PINO, `${id}|soporte|atras`); // con trasera de melamina (isla), por delante de ella
        const li = W - 2 * T;
        if (m.tipo === 'aereo') B({ w: li, h: SOPORTE, d: T, x: W / 2, y: Z + T + SOPORTE / 2, z: tm ? T + T / 2 : T / 2 }, propio('soporte_anclaje') || PINO, `${id}|soporte|anclaje`);
      }
    }
    if (ver('frentes')) {
      if (ver('cuerpo')) for (const bo of bolsillos(m)) { // puertas escondidas: la división que forma el bolsillo y la tira de las bisagras
        const y0 = bo.piso ? Z + (quitada('piso') ? 0 : T) : bo.y0, y1 = bo.tope && !quitada('techo') && (m.techo === 'si' || m.techo !== 'no' && !(fab && esBasal)) ? H - T : bo.y1, kb = `f|${bo.col}|${bo.fila}`;
        if (y1 - y0 < 2) continue;
        B({ w: T, h: y1 - y0, d: tm ? D - T : D, x: bo.x, y: (y0 + y1) / 2, z: tm ? T + (D - T) / 2 : D / 2 }, propio(`${kb}|bolsillo`, 'cuerpo') || M.cuerpo, `${id}|${kb}|bolsillo`);
        B({ w: T, h: y1 - y0 - 1, d: bo.tira + .2, x: bo.cara + (bo.lado === 'izq' ? 1 : -1) * (T / 2 + .3), y: (y0 + y1) / 2, z: D - bo.tira / 2 - .3 }, propio(`${kb}|tira`, 'cuerpo') || M.cuerpo, `${id}|${kb}|tira`);
      }
      if (ver('cuerpo')) for (const dv of divisionesV(m)) { // divisiones verticales cortas (secciones dentro de secciones)
        const y0 = dv.piso ? Z + (quitada('piso') ? 0 : T) : dv.y0, y1 = dv.tope && !quitada('techo') && (m.techo === 'si' || m.techo !== 'no' && !(fab && esBasal)) ? H - T : dv.y1, k = `div|${dv.code}`;
        if (y1 - y0 > .5) B({ w: T, h: y1 - y0, d: tm ? D - T : D, x: dv.x, y: (y0 + y1) / 2, z: tm ? T + (D - T) / 2 : D / 2 }, canto(propio(k, 'cuerpo') || M.cuerpo, k), `${id}|cuerpo|dv${dv.code}`);
      }
      if (ver('cuerpo')) for (const dv of divisionesH(m)) { // divisiones entre secciones: dentro de los costados
        const xa = dv.x0 + (dv.x0 < .05 ? TC : T / 2), xb = dv.x1 - (dv.x1 > W - .05 ? TC : T / 2), kd = `f|${dv.col}|${dv.fila}`;
        B({ w: xb - xa, h: T, d: tm ? D - T : D, x: (xa + xb) / 2, y: dv.y, z: tm ? T + (D - T) / 2 : D / 2 }, canto(propio(`${kd}|div`, 'cuerpo') || M.cuerpo, `${kd}|div`), `${id}|${kd}|div`);
      }
      for (const a of apoyosBrazo(m)) { // brazo de esquinero: división del lado del rincón y su tira de ajuste
        if (ver('cuerpo') && a.y1 - a.y0 > .5) B({ w: T, h: a.y1 - a.y0, d: Di, x: a.x, y: (a.y0 + a.y1) / 2, z: zi }, canto(propio(`brazo|${a.i}`, 'cuerpo') || M.cuerpo, `brazo|${a.i}`), `${id}|cuerpo|br${a.i}`);
        const y0 = a.piso ? Z : a.fy0 + GAP / 2, y1 = a.tope ? H - recorteSup : a.fy1 - GAP / 2;
        if (a.tira >= .3 && y1 - y0 > 1) B({ w: a.tira, h: y1 - y0, d: T, x: a.der ? W - a.tira / 2 : a.tira / 2, y: (y0 + y1) / 2, z: D + T / 2 }, propio(`brazo|tira${a.i}`, 'frentes') || M.frente, `${id}|cuerpo|brt${a.i}`);
      }
      // Repisa: fija (justa, hasta el canto) o móvil (más corta; en el editor lleva una marca roja en su canto)
      const repisas = (c, k, ref, xa, xb) => nivelesRepisa(c).forEach((y, i) => {
        const z0r = tm ? T : 0, zFr = isla && c.tipo !== 'abierto' ? D - T : D; // isla: desde la trasera hasta la puerta empotrada
        const fija = repisaFija(m, c, i), dr = fija ? zFr - z0r : zFr - z0r - .5, h = fija ? 0 : .1, mat = propio(`${k}|rep|${i}`, `${k}|rep`, 'cuerpo') || M.cuerpo;
        B({ w: xb - xa - 2 * h, h: T, d: dr, x: (xa + xb) / 2, y, z: z0r + dr / 2 }, mat, `${ref}|rep|${i}`);
        if (fab && !fija) B({ w: Math.max(1, xb - xa - 6), h: .3, d: .1, x: (xa + xb) / 2, y, z: z0r + dr + .05 }, { bg: '#b4322e' }, `${ref}|rep|${i}`);
      });
      for (const c of celdas(m)) {
        const k = `f|${c.col}|${c.fila}`, ref = `${id}|${k}`;
        // En fabricación, los frentes de la fila de arriba bajan 7 cm (con cubierta) o 1 cm del borde superior
        let cy = c.y, ch = c.h;
        if (fab && recorteSup && c.tipo !== 'abierto' && c.y1 >= H - .05) { ch = Math.max(5, (H - recorteSup) - c.y0); cy = c.y0 + ch / 2; }
        const fw = c.w - GAP, fh = ch - GAP, zf = D + T / 2;
        const MF = propio(k, 'frentes') || M.frente, MD = propio(`${k}|div`, 'cuerpo') || M.cuerpo;
        const FI = isla && c.tipo !== 'abierto' ? frentesIsla(m, c) : null;
        const divHojas = () => { if (FI && ver('cuerpo')) for (const dv of FI.divs) B({ w: T, h: FI.y1 - FI.y0 + .6, d: D - T, x: dv.x, y: (FI.y0 + FI.y1) / 2, z: T + (D - T) / 2 }, canto(propio(`${k}|dh${dv.i}`, `${k}|div`, 'cuerpo') || M.cuerpo, `${k}|dh${dv.i}`), `${ref}|dh${dv.i}`); }; // se elige y se quita con Supr
        if (FI && !abre) { // isla: frentes empotrados al ras de los costados y una división entre hojas
          FI.hojas.forEach((h) => B({ w: h.x1 - h.x0, h: FI.y1 - FI.y0, d: T, x: (h.x0 + h.x1) / 2, y: (FI.y0 + FI.y1) / 2, z: D - T / 2 }, MF, ref));
          divHojas(); continue;
        }
        if (c.tipo === 'abierto') { // sin puerta: se ve el interior blanco, con sus divisiones y repisas
          if (ver('cuerpo')) {
            const rd = `${ref}|div`;
            // regla del dueño (2026-11-25): repisas y divisiones horizontales van siempre DENTRO de los costados (y de las
            // divisiones verticales); los costados son piezas completas y no se ve el canto de ninguna repisa por fuera
            const xa = c.x0 + (c.x0 < .05 ? TC : T / 2), xb = c.x1 - (c.x1 > W - .05 ? TC : T / 2);
            if (c.x0 > .05 && !isla && !sinDiv.has(c.col - 1) && bordeDeColumna(m, c.col, c.x0)) B({ w: T, h: c.h, d: Di, x: c.x0, y: c.y, z: zi }, canto(propio(`div|${c.col - 1}`, 'cuerpo') || M.cuerpo, `div|${c.col - 1}`), `${id}|cuerpo|dv${c.col - 1}`);  // división vertical izq. (la isla las dibuja enteras)
            if (c.x1 < W - .05 && !isla && !sinDiv.has(c.col) && bordeDeColumna(m, c.col, c.x1)) B({ w: T, h: c.h, d: Di, x: c.x1, y: c.y, z: zi }, canto(propio(`div|${c.col}`, 'cuerpo') || M.cuerpo, `div|${c.col}`), `${id}|cuerpo|dv${c.col}`); // división vertical der.
            if (!sinRep.has(c.col)) repisas(c, k, ref, xa, xb); // las divisiones de arriba y abajo van en divisionesH()
          }
        } else if (abre) { // mueble enfocado: divisiones y repisas a la vista al abrir, puertas que giran y cajones que salen
          if (ver('cuerpo')) {
            if (c.x0 > .05 && !isla && !sinDiv.has(c.col - 1) && bordeDeColumna(m, c.col, c.x0)) B({ w: T, h: c.h, d: Di, x: c.x0, y: c.y, z: zi }, propio(`div|${c.col - 1}`, 'cuerpo') || M.cuerpo, `${id}|cuerpo|dv${c.col - 1}`);
            if (c.x1 < W - .05 && !isla && !sinDiv.has(c.col) && bordeDeColumna(m, c.col, c.x1)) B({ w: T, h: c.h, d: Di, x: c.x1, y: c.y, z: zi }, propio(`div|${c.col}`, 'cuerpo') || M.cuerpo, `${id}|cuerpo|dv${c.col}`);
            let xa = c.x0 + (c.x0 < .05 ? TC : T / 2), xb = c.x1 - (c.x1 > W - .05 ? TC : T / 2); // dentro de los costados
            for (const bo of bolsillos(m)) if (bo.col === c.col && bo.fila === c.fila) { if (bo.lado === 'izq') xa = bo.x + T / 2; else xb = bo.x - T / 2; }
            divHojas();
            if (c.tipo !== 'cajon' && !sinRep.has(c.col)) repisas(c, k, ref, xa, xb);
          }
          const fr = frenteDe(m, c.col, c.fila) || {}, x0f = FI ? FI.x0 : c.x - fw / 2;
          const hh = FI ? FI.y1 - FI.y0 : fh, yy = FI ? (FI.y0 + FI.y1) / 2 : cy;
          const hoja = (x0, x1, lado, ang, key) => { // bisagra en el canto izquierdo o derecho; abre hacia afuera
            const w = x1 - x0, izq = lado === 'izq', base = { x: izq ? x0 : x1, y: 0, z: ZF }, rd = rinc.find((q) => q.puerta === c.col);
            const bo = esEscondida(fr) && bolsillos(m).find((b) => b.col === c.col && b.fila === c.fila && b.lado === lado); // escondida: gira 90° y entra
            const abierta = bo ? { x: bo.centro + (izq ? -T / 2 : T / 2), y: 0, z: ZF, ry: izq ? -90 : 90 } // rincón: 180°, apoyada sobre los tiradores de al lado
              : rd ? { ...base, z: ZF + rd.tirador, ry: (izq ? -1 : 1) * 180 } : { ...base, ry: (izq ? -1 : 1) * Math.min(ang, +fr.tope || ang) }; // tope de apertura puesto en el editor
            let gr = grupoMovil(G, key, base, abierta, .9, abiertos);
            if (bo) { // en 2 pasos, como en el taller: primero gira y después entra derecha; al cerrar, al revés
              const gira = gr; gr = grupoMovil(gira, key, { x: 0, y: 0, z: 0 }, { x: (izq ? -1 : 1) * Math.min(w - 1, correderaDe(D - (zT || CHOLGUAN) - 2)), y: 0, z: 0 }, .9, abiertos);
              gira.el.dataset.esperaCierra = '.9'; gr.el.dataset.esperaAbre = '.9';
            }
            gr.box({ w, h: hh, d: T, x: izq ? w / 2 : -w / 2, y: yy, z: -T / 2, tex: MF, ref });
            (grupos[`${c.col}|${c.fila}`] ||= []).push({ gr, x0, x1, ox: base.x, oz: base.z });
          };
          // abatible: gira 90° sobre su canto de arriba o de abajo, hacia la habitación. El grupo que gira va entre dos giros
          // de 90° que se anulan (el motor gira sobre Y y Z); así la hoja y su tirador quedan con sus caras de siempre
          const abatible = (x0, x1, key, i) => {
            const arr = fr.bisagra === 'arriba', yh = yy + (arr ? hh : -hh) / 2, w = x1 - x0, gira = Math.min(90, +fr.tope || 90);
            const gr = grupoMovil(G.group({ x: x0, y: yh, z: ZF, ry: 90 }), key, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, rz: arr ? -gira : gira }, .9, abiertos).group({ x: 0, y: 0, z: 0, ry: -90 });
            gr.box({ w, h: hh, d: T, x: w / 2, y: (arr ? -hh : hh) / 2, z: -T / 2, tex: MF, ref, ...(i == null ? {} : { hoja: i }) });
            (grupos[`${c.col}|${c.fila}`] ||= []).push({ gr, x0, x1, ox: x0, oy: yh, oz: ZF });
          };
          if (c.tipo === 'puerta') {
            if (esAbatible(fr)) abatible(x0f, FI ? FI.x1 : x0f + fw, ref);
            else { const lado = fr.bisagra === 'derecha' ? 'der' : 'izq'; hoja(x0f, FI ? FI.x1 : x0f + fw, lado, gradosHoja(m, c), ref); }
          } else if (c.tipo === 'puerta_doble') {
            const n = c.hojas, lw = FI ? FI.w : (fw - (n - 1) * GAP) / n, paso = FI ? FI.w + FI.sep : lw + GAP;
            if (esAbatible(fr)) for (let i = 0; i < n; i++) { const a = FI ? FI.hojas[i].x0 : x0f + i * paso; abatible(a, a + lw, `${ref}|h${i}`, i); }
            else for (let i = 0; i < n; i++) {
              const a = FI ? FI.hojas[i].x0 : x0f + i * paso, lado = i <= (n - 1) / 2 ? 'izq' : 'der';
              hoja(a, a + lw, lado, gradosHoja(m, c, i), `${ref}|h${i}`);
            }
          } else if (c.tipo === 'cajon') { // sale lo que mide su corredera, con su caja
            const xa = c.x0 + (c.x0 < .05 ? TC : T / 2) + 1.25, xb = c.x1 - (c.x1 > W - .05 ? TC : T / 2) - 1.25;
            const zFr = FI ? D - T : D; // la caja llega hasta la cara de atrás del frente (empotrado en la isla)
            const lc = largoCaja(m, fr, zT), corr = correderaDe(lc);
            const yb = FI ? FI.y0 + .2 : (c.y0 <= Z + .05 ? Z + T : c.y0 + (divisionesH(m).some((d) => divideEn(d, c, c.y0)) ? T / 2 : 0)) + .5, bajo = c.y1 >= H - .05 ? (m.tipo === 'base' ? 10 : m.tipo === 'aereo' ? 10 + T : 0) : 0, // el de arriba: 2 cm bajo el soporte, como el despiece
              yt = Math.max(yb + 6, FI ? FI.y1 - 2 : Math.min(cy + fh / 2, bajo ? H - bajo : Infinity) - 2), ac = yt - yb;
            const gr = grupoMovil(G, ref, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: esBasurero(fr) ? Math.min(corr, BASURERO.salida) : corr }, .8, abiertos), NEG = { bg: '#141210' };
            gr.box({ w: FI ? FI.x1 - FI.x0 : fw, h: hh, d: T, x: FI ? (FI.x0 + FI.x1) / 2 : c.x, y: yy, z: FI ? D - T / 2 : zf, tex: MF, ref });
            const z0 = zFr - lc, bx = (x0, x1, y0, y1, za, zb, tex = M.cuerpo, extra = {}) => gr.box({ w: x1 - x0, h: y1 - y0, d: zb - za, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (za + zb) / 2, tex, ref, ...extra });
            const MCj = propio(`${k}|caja`) || M.cuerpo, MFo = propio(`${k}|fondo`) || { bg: '#e2ddd3' };
            if (esBasurero(fr)) { // herraje Kutz aliviado: bandeja con el frente, 2 correderas, bastidor en U y 2 tarros (20 + 10 L)
              const B = BASURERO, cx = (xa + xb) / 2, zb = Math.min(zFr, z0 + B.largo), zi = zb - B.largo, yt0 = yb + B.alto - 5, NEGH = { bg: '#3d3d3f' }, TAR = { bg: 'rgba(196,214,230,.5)' }, BORDE = { bg: '#2b3138' }, R = { ref: `${ref}|caja` };
              bx(cx - B.ancho / 2, cx + B.ancho / 2, yt0 - .4, yt0, zi, zb - T, NEGH, R); // bandeja superior, donde se fija el frente
              for (const s of [-1, 1]) bx(cx + s * (B.ancho / 2 - .5) - .3, cx + s * (B.ancho / 2 - .5) + .3, yt0 - 3.2, yt0 - .4, zi, zb - T, NEGH, R); // correderas laterales
              const aT = B.ancho - 3, l20 = (B.largo - 4) * .64, l10 = (B.largo - 4) * .32;
              bx(cx - aT / 2, cx + aT / 2, yb, yt0 - .4, zi + 1, zi + 1 + l20, TAR, R); // tarro de 20 L (atrás)
              bx(cx - aT / 2, cx + aT / 2, yb, yt0 - .4, zb - T - 1 - l10, zb - T - 1, TAR, R); // tarro de 10 L (adelante)
              for (const [za, zb2] of [[zi + 1, zi + 1 + l20], [zb - T - 1 - l10, zb - T - 1]]) bx(cx - aT / 2 - .2, cx + aT / 2 + .2, yt0 - 1.6, yt0 - .4, za - .2, zb2 + .2, BORDE, R); // reborde oscuro de cada tarro (se lee la transparencia)
              for (const s of [-1, 1]) bx(cx + s * (aT / 2 + .3) - .15, cx + s * (aT / 2 + .3) + .15, yb + 2, yt0 - .4, zi + 1, zb - T - 1, NEGH, R); // bastidor en U
            } else if (esTablas(fr)) { // base completa abajo, travesaños a los lados (2 abajo, 2 al medio, 1 arriba) y la pieza de atrás
              const tr = Math.min(Math.max(3, +fr.travesano || TRAVESANO), Math.max(3, (yt - yb - T) / 3)), yB = yb + T, ym = (yB + yt) / 2, R = { ref: `${ref}|caja` };
              bx(xa, xb, yb, yB, z0, zFr, MCj, R);
              for (const [y0r, y1r, lados] of [[yB, yB + tr, 2], [ym - tr / 2, ym + tr / 2, 2], [yt - tr, yt, 1]]) { bx(xa, xa + T, y0r, y1r, z0, zFr, MCj, R); if (lados > 1) bx(xb - T, xb, y0r, y1r, z0, zFr, MCj, R); }
              bx(xa + T, xb - T, yB, yt, z0, z0 + T, MCj, R);
            } else if (esEspeciero(fr)) { // base, barandas y repisa en cada nivel, pieza de atrás y travesaño del riel
              const yB = yb + T, { n, paso, tr, topa } = repartoEspeciero(fr, yt - yB), R = { ref: `${ref}|caja` };
              bx(xa, xb, yb, yB, z0, zFr, MCj, R);
              for (let i = 0; i < n; i++) { const y0r = yB + i * paso; bx(xa, xa + T, y0r, y0r + tr, z0, zFr, MCj, R); bx(xb - T, xb, y0r, y0r + tr, z0, zFr, MCj, R); if (i) bx(xa + T, xb - T, y0r, y0r + T, z0 + T, zFr, MCj, R); }
              bx(xa + T, xb - T, yB, yt, z0, z0 + T, MCj, R);
              if (topa) bx(xa, xb, yt, yt + T, z0, zFr, MCj, R); else bx(xa, xa + T, yt - tr, yt, z0, zFr, MCj, R);
            } else {
              if (esTachos(fr)) { // costados en 2 tiras de 10 cm (una sobre la base, otra desde los 20 cm), de frente a fondo
                const RC = { ref: `${ref}|caja` };
                for (const [y0t, y1t] of [[yb, yb + TACHO.tira], [yb + TACHO.tira2_desde, yb + TACHO.tira2_desde + TACHO.tira]]) { if (y0t >= yt - .5) continue; const y1c = Math.min(y1t, yt); bx(xa, xa + T, y0t, y1c, z0, zFr, MCj, RC); bx(xb - T, xb, y0t, y1c, z0, zFr, MCj, RC); }
                bx(xa + T, xb - T, yb, yt - .8, z0, z0 + T, MCj, RC); // trasera
              } else {
              bx(xa, xa + T, yb, yt, z0, zFr, MCj, { ref: `${ref}|caja` }); bx(xb - T, xb, yb, yt, z0, zFr, MCj, { ref: `${ref}|caja` }); bx(xa + T, xb - T, yb, yt - .8, z0, z0 + T, MCj, { ref: `${ref}|caja` }); // laterales y trasera
              }
              bx(xa + T, xb - T, yb + .3, yb + .4, z0 + T, zFr, MFo, { caras: ['top'], ref: `${ref}|fondo` });         // fondo
              if (esTachos(fr)) { // 2 tachos opacos color crema que llenan el interior (autoajustables); asoman sobre la caja como en la foto
                const g = TACHO.holgura, ix0 = xa + T + g, ix1 = xb - T - g, zt0 = z0 + T + g, zt1 = zFr - g, lT = Math.max(6, (zt1 - zt0 - g) / 2), hT = Math.max(8, Math.min(TACHO.alto, fh - 2)), TAC = { bg: 'rgba(168,174,182,.78)' }, INT = { bg: 'rgba(70,76,84,.9)' }, RIM = { bg: '#3a3f46' }, e = .5; // tachos grises algo translúcidos (referencia visual): paredes de .5 cm, base más angosta, borde arriba
                for (const [b0, b1] of [[zt0, zt0 + lT], [zt1 - lT, zt1]]) {
                  const R = { ref: `${ref}|caja` }, y0 = yb + .5, hm = y0 + hT * .45, y1 = y0 + hT, ins = Math.min(1.6, (ix1 - ix0) / 8);
                  const tramo = (ya, yz, a0, a1, c0, c1) => { bx(a0, a0 + e, ya, yz, c0, c1, TAC, R); bx(a1 - e, a1, ya, yz, c0, c1, TAC, R); bx(a0 + e, a1 - e, ya, yz, c0, c0 + e, TAC, R); bx(a0 + e, a1 - e, ya, yz, c1 - e, c1, TAC, R); };
                  bx(ix0 + ins, ix1 - ins, y0, y0 + e, b0 + ins, b1 - ins, INT, R); // fondo
                  tramo(y0, hm, ix0 + ins, ix1 - ins, b0 + ins, b1 - ins); tramo(hm, y1, ix0, ix1, b0, b1); // abajo más angosto, arriba completo
                  bx(ix0 - .3, ix1 + .3, y1 - 1, y1, b0 - .3, b1 + .3, RIM, R); // reborde
                } // en fila hacia el fondo
              }
              if (!esTachos(fr)) for (const [p, q, r, t] of [[xa, xa + T, z0, zFr], [xb - T, xb, z0, zFr], [xa + T, xb - T, z0, z0 + T]]) bx(p, q, yt + .02, yt + .1, r, t, NEG, { caras: ['top'] }); // contorno negro arriba
            }
            (grupos[`${c.col}|${c.fila}`] ||= []).push({ gr, x0: c.x0, x1: c.x1, ox: 0, oz: 0 });
          } else B({ w: fw, h: fh, d: T, x: c.x, y: cy, z: zf }, MF, ref);
        } else if (c.tipo === 'puerta_doble') { // n hojas iguales (máx. 60 cm cada una)
          const n = c.hojas, lw = (fw - (n - 1) * GAP) / n;
          for (let i = 0; i < n; i++) B({ w: lw, h: fh, d: T, x: c.x - fw / 2 + lw / 2 + i * (lw + GAP), y: cy, z: zf, hoja: i }, MF, ref); // hoja: cuál puerta es (sus tapacantos)
        } else {
          B({ w: fw, h: fh, d: T, x: c.x, y: cy, z: zf }, MF, ref);
        }
      }
    }
    if (abre && ver('cuerpo')) for (const r of rinc) { // la jaula y los cajones escondidos
      const ke = `f|${r.col}|0`, kq = `f|${r.puerta}|0`;
      dibujarRincon(G, r, { id, abiertos, grupoMovil, MCe: propio(`${ke}|caja`) || M.cuerpo, MCq: propio(`${kq}|caja`) || M.cuerpo, MFo: { bg: '#e2ddd3' } });
    }
    if (ver('luces') && Array.isArray(m.luces)) { const cs = celdas(m); for (const L of m.luces) if (L && !String(L.en).startsWith('p:')) dibujarLuz(G, m, L, { T, W, H, D, Z, cs }); }
    if (ver('tiradores')) {
      const cs = celdas(m);
      (m.tiradores || []).forEach((t) => {
        const c = cs.find((k) => k.col === t.col && k.fila === t.fila);
        const def = tiradorDef(t.modelo);
        if (!c || !def) return;
        const tx = c.x + (+t.dx || 0), gm = abre && (grupos[`${c.col}|${c.fila}`] || []).find((q) => tx >= q.x0 - .5 && tx <= q.x1 + .5); // se mueve con su puerta o cajón
        const g = gm ? gm.gr.group({ x: tx - gm.ox, y: c.y + (+t.dy || 0) - (gm.oy || 0), z: ZF - gm.oz, rz: +t.rot || 0 }) : G.group({ x: tx, y: c.y + (+t.dy || 0), z: ZF, rz: +t.rot || 0 });
        const color = { bg: COLORES_TIRADOR[t.color] || t.color || COLORES_TIRADOR.negro };
        // el perfil se estira al largo indicado (p. ej. el ancho del cajón)
        const piezas = t.modelo === 'perfil' && +t.largo ? def.piezas.map((p) => ({ ...p, w: +t.largo })) : def.piezas;
        for (const p of piezas) g.box({ ...p, tex: color, ref: `${id}|t|${t.id}` });
      });
    }
    if (ver('cubierta') && m.cubierta) { // la cubierta va sobre la medida completa (con las placas)
      const G = G0, H = +orig.alto;
      // (dueño, 2026-11-25) el canto va del mismo material que la cubierta, como en el esquinero: sin la franja gris del
      // perfil de borde (el borde que elige el cliente se sigue guardando y se ve en su lista, con su ícono)
      const MCub = propio('cubierta') || M.cubiertaDe?.(orig) || M.cubierta, texC = MCub, cb = cubiertaDe(orig);
      if (abre && tapaSube(orig)) dibujarTapaSube(G0, orig, conservadorasBajo(modelo, orig), { id, H, cb, texC, M, abiertos }); // la cubierta sube con sus pistones y arrastra la tapa de la conservadora
      else {
        const CTm = espesorCub(orig);
        B({ w: cb.x1 - cb.x0 + .4, h: CTm, d: cb.z1 - cb.z0, x: (cb.x0 + cb.x1) / 2, y: H + CTm / 2, z: (cb.z0 + cb.z1) / 2 }, texC, `${id}|cubierta`);
        dibujarRegruesoRespaldo(G, orig, cb, H, texC, id);
        // juntas de los cortes de cubierta (dueño, 2026-12-29): una línea fina oscura donde la losa se une a la siguiente
        for (const [i, L] of (modelo.cubierta_cortes?.lineas || []).entries()) {
          const rot = +orig.rotacion || 0, a = girar(+L.p0[0] - +orig.x, +L.p0[1] - +orig.z, -rot), b = girar(+L.p1[0] - +orig.x, +L.p1[1] - +orig.z, -rot);
          const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
          if (!(mx > cb.x0 - .6 && mx < cb.x1 + .6 && mz > cb.z0 - .6 && mz < cb.z1 + .6)) continue;
          const vert = Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]);
          if (vert) B({ w: .3, h: .12, d: Math.min(cb.z1, Math.max(a[1], b[1])) - Math.max(cb.z0, Math.min(a[1], b[1])), x: mx, y: H + CTm + .06, z: (Math.min(cb.z1, Math.max(a[1], b[1])) + Math.max(cb.z0, Math.min(a[1], b[1]))) / 2 }, { bg: '#3b3834' }, `${id}|junta|${i}`);
          else B({ w: Math.min(cb.x1, Math.max(a[0], b[0])) - Math.max(cb.x0, Math.min(a[0], b[0])), h: .12, d: .3, x: (Math.min(cb.x1, Math.max(a[0], b[0])) + Math.max(cb.x0, Math.min(a[0], b[0]))) / 2, y: H + CTm + .06, z: mz }, { bg: '#3b3834' }, `${id}|junta|${i}`);
        }
        for (const a of artefactosDe(orig)) dibujarArtefacto(G, a, H + CTm, `${id}|a|${a.id}`, M);
      }
    }
  });
  if (ver('luces')) for (const x of conLuz) for (const L of x.luces) {
    const sub = String(L.en).slice(2), suyas = x.cajas.filter((c) => c.ref === `${x.id}|${sub}`);
    const enL = x.mueble.tipo === 'esquinero' && /^cuerpo\|(piso|techo)$/.test(sub) && suyas.length;
    const sop = /^cuerpo\|fondo/.test(sub) ? x.cajas.filter((c) => c.ref.startsWith(`${x.id}|soporte|`)) : null;
    for (const c of enL ? brazosEsquinero(x.mueble, suyas[0], L) : suyas) dibujarLuzPlaca(x.grupo, sop ? areaLibre(c, L.cara || 'front', sop) : c, L);
  }
  // Esquinero sin solución elegida: pin rojo «?» sobre el rincón (como los pines de comentarios)
  for (const m of modelo.modulos) {
    if (m?.tipo !== 'esquinero' || geoEsquinero(m).sol) continue;
    const g = geoEsquinero(m), [dx, dz] = girar(g.X(g.xb - g.T), g.fa + g.T, +m.rotacion || 0);
    const d = document.createElement('div');
    d.className = 'c3-pin esq-pin';
    // flota 15 cm sobre la cubierta (o el mueble) para que se vea entero desde cualquier ángulo (dueño, 2026-11-26)
    d.style.transform = `translate3d(${+m.x + dx}em, ${-(+m.elevacion + g.H + (m.cubierta ? espesorCub(m) : 0) + 15)}em, ${+m.z + dz}em)`;
    // la gota (girada) y el «?» van por separado: el «?» queda en el centro del círculo, sin girar (dueño, 2026-11-26)
    // contenedor <div>: la regla «.c3-pin > span» del editor le pondría una segunda gota encima
    d.innerHTML = '<div title="Falta elegir la solución de esta esquina" style="position:absolute;left:-15px;top:-36px;width:30px;height:30px">'
      + '<i style="position:absolute;inset:0;box-sizing:border-box;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#b4322e;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5)"></i>'
      + '<b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 15px/1 sans-serif;color:#fff">?</b></div>';
    st.rig.append(d);
  }
  // Marca de selección: las caras de la pieza seleccionada se resaltan
  // electrodomésticos sueltos (refrigerador, microondas…)
  const sinTapa = new Set(abrir ? modelo.modulos.filter((m) => m.id === abrir.id).flatMap((m) => conservadorasBajo(modelo, m).map((c) => c.o.id)) : []); // su tapa va colgada de la cubierta que sube
  for (const o of modelo.objetos || []) {
    if (!o || !OBJETOS[o.tipo]) continue;
    const a = apoyoMovil(modelo, o), ref = `obj|${o.id}`;
    if (!a) { dibujarObjeto(st, o, ref, M.cocina, { sinTapa: sinTapa.has(o.id) }); continue; }
    // sobre un cajón o un carro: va dentro de sus mismos grupos, así sale y se guarda con él
    const m = a.m, abiertos = abrir?.id === m.id ? abrir.abiertos || [] : [];
    let G = st.group({ x: +m.x, y: +m.elevacion || 0, z: +m.z, ry: +m.rotacion || 0 });
    for (const g of a.mueve) G = grupoMovil(G, g.key, { x: 0, y: 0, z: 0 }, g.d, .9, abiertos);
    dibujarObjeto(G, { ...o, x: a.lx, z: a.lz, elevacion: a.y, rotacion: (+o.rotacion || 0) - (+m.rotacion || 0) }, ref, M.cocina);
  }
  if (sel) {
    const pref = [].concat(sel);
    for (const f of st.rig.querySelectorAll('[data-ref]')) if (pref.some((p) => f.dataset.ref.startsWith(p))) f.classList.add('c3-sel');
  }
}

// ----- cubierta que sube con pistones (dueño, 2026-12-12) -----
// Un mueble sobre una conservadora (freezer horizontal): la cubierta de granito va en un bastidor que carga todo su peso
// (~30–35 kg) sobre el mueble y 2 pistones a gas; la tapa original de la conservadora queda colgada por debajo y sube y baja
// arrastrada, sin cargar nada. Bisagra arriba y atrás; se abre con un toque como una puerta (clave «<id>|tapa»).
export const TAPA_GRADOS = 80; // apertura de diseño (dueño, 2026-12-12): 80° si está despejado; con algo encima abre hasta donde llegue
export const tapaSube = (m) => !!m?.tapa_sube && !!m.cubierta && !m.artefacto && m.tipo !== 'esquinero' && m.tipo !== 'isla';
// Pistones a gas: sus 2 medidas (extendido y comprimido) y el apoyo de abajo se eligen en el panel; el de arriba se calcula con la
// fórmula del coseno de `pistones.js`, para que el pistón mida justo lo comprimido cerrada y lo extendido en la apertura de diseño.
export function pistonDe(m) {
  const cb = m.cubierta ? cubiertaDe(m) : null, ancho = cb ? cb.x1 - cb.x0 : +m.ancho || 60, fondo = cb ? cb.z1 - cb.z0 : 60;
  const abajo = { dz: m.tapa_abajo_dz != null ? +m.tapa_abajo_dz : APOYO_ABAJO.dz, dy: m.tapa_abajo_dy != null ? +m.tapa_abajo_dy : APOYO_ABAJO.dy };
  const largo = +m.tapa_piston > 0 ? +m.tapa_piston : PISTON_25.largo;
  // peso = ancho × fondo × espesor × densidad (de partida granito de 3 cm) + lo que sume el bastidor y la tapa de la conservadora
  const espesor = +m.tapa_espesor > 0 ? +m.tapa_espesor : 3, dens = +m.tapa_densidad > 0 ? +m.tapa_densidad : 2700, extra = +m.tapa_extra > 0 ? +m.tapa_extra : 0, kg = ancho * fondo * espesor * dens / 1e6 + extra;
  const pl = planPiston({ largo, comprimido: +m.tapa_comprimido > 0 ? +m.tapa_comprimido : (largo === PISTON_25.largo ? PISTON_25.comprimido : largo * .67), grados: Math.max(5, Math.min(110, +m.tapa_grados || TAPA_GRADOS)), abajo, peso: kg, cg: cb ? (cb.z0 + cb.z1) / 2 : fondo / 2, // centro de gravedad: desde la bisagra (la trasera del módulo)
    n: 2, fuerza: +m.tapa_fuerza > 0 ? +m.tapa_fuerza : 0 });
  return { ...pl, dim: { ancho, fondo, espesor, dens, extra, kg } };
}
export const gradosTapa = (m) => pistonDe(m).grados;
// conservadoras bajo la cubierta de un mueble (las que quedan dentro de su cubierta y con su tapa a ras): { o, lx, lz, y, ry } en coordenadas del mueble
export function conservadorasBajo(modelo, m) {
  if (!tapaSube(m)) return [];
  const cb = cubiertaDe(m), H = +m.alto, rot = +m.rotacion || 0, out = [];
  for (const o of modelo.objetos || []) {
    if (o?.tipo !== 'conservadora') continue;
    const [lx, lz] = girar(+o.x - +m.x, +o.z - +m.z, -rot), y = (+o.elevacion || 0) - (+m.elevacion || 0), tope = y + (+o.alto || OBJETOS.conservadora.alto);
    if (lx >= cb.x0 && lx <= cb.x1 && lz >= cb.z0 && lz <= cb.z1 && tope <= H + 1.5 && tope >= H - 12) out.push({ o, lx, lz, y, ry: (+o.rotacion || 0) - rot });
  }
  return out;
}
// Regrueso (tira frontal de sinterizado que cuelga bajo la cubierta) y respaldo (tira contra el muro) de una cubierta
function dibujarRegruesoRespaldo(G, m, cb, H, tex, id) {
  const sin = sinterizada(m), ct = espesorCub(m), ancho = cb.x1 - cb.x0, xm = (cb.x0 + cb.x1) / 2, g = sin ? GROSOR_SIN : 2;
  if (sin) { const baja = regruesoDe(m) - ct; if (baja > .05) G.box({ w: ancho + .4, h: baja, d: GROSOR_SIN, x: xm, y: H - baja / 2, z: cb.z1 - GROSOR_SIN / 2, tex, ref: `${id}|cubierta` }); }
  if (m.tipo !== 'esquinero') for (const l of ['frente', 'atras', 'izq', 'der']) { // rebordes elegidos por canto
    const r = rebordeDe(m, l), baja = r - ct; if (!r || baja <= .05 || (l === 'frente' && sin && regruesoDe(m) >= r)) continue;
    const lx = l === 'izq' || l === 'der', largo = lx ? cb.z1 - cb.z0 : ancho + .4;
    G.box({ w: lx ? g : largo, h: baja, d: lx ? largo : g, x: l === 'izq' ? cb.x0 + g / 2 : l === 'der' ? cb.x1 - g / 2 : xm, y: H - baja / 2, z: l === 'frente' ? cb.z1 - g / 2 : l === 'atras' ? cb.z0 + g / 2 : (cb.z0 + cb.z1) / 2, tex, ref: `${id}|cubierta` });
  }
  if (m.cubierta_respaldo) { const al = respaldoAlto(m); G.box({ w: ancho + .4, h: al, d: g, x: xm, y: H + ct + al / 2, z: cb.z0 + g / 2, tex, ref: `${id}|cubierta` }); }
}
function dibujarTapaSube(G0, m, cons, { id, H, cb, texC, M, abiertos }) {
  const key = `${id}|tapa`, gr = gradosTapa(m), px = (cb.x0 + cb.x1) / 2, py = H + CT, pz = Math.min(0, cb.z1 - 1); // bisagra: canto de arriba y de atrás del MÓDULO (dueño, 2026-12-29); el vuelo de la cubierta hacia atrás gira con ella
  // el eje de giro del motor es Z: se gira el grupo 90° para que quede a lo ancho del mueble y se vuelve a girar para dibujar con las medidas del mueble
  const mov = grupoMovil(G0.group({ x: px, y: py, z: pz, ry: 90 }), key, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, rz: -gr }, 1.6, abiertos);
  const R = mov.group({ ry: -90 }).group({ x: -px, y: -py, z: -pz });
  R.box({ w: cb.x1 - cb.x0 + .4, h: CT, d: cb.z1 - cb.z0, x: px, y: H + CT / 2, z: (cb.z0 + cb.z1) / 2, tex: texC, ref: `${id}|cubierta` });
  for (const a of artefactosDe(m)) dibujarArtefacto(R, a, H + CT, `${id}|a|${a.id}`, M);
  for (const c of cons) dibujarTapaConservadora(R.group({ x: c.lx, y: c.y, z: c.lz, ry: c.ry }), c.o, `obj|${c.o.id}`, M.cocina); // la tapa cuelga y sube con la cubierta
  // 2 pistones a gas, uno a cada lado: el cilindro gira en su apoyo del mueble y el vástago en el bastidor; se alargan al subir
  const pl = pistonDe(m), T = tablero(m), A = { z: pz + pl.A.z, y: py + pl.A.y }, B0 = { z: pz + pl.B.z, y: py + pl.B.y }, a = -gr * Math.PI / 180;
  const rot = (p) => { const dz = p.z - pz, dy = p.y - py, c = Math.cos(a), s = Math.sin(a); return { z: pz + dy * s + dz * c, y: py + dy * c - dz * s }; };
  const B1 = rot(B0), ang = (de, hacia) => Math.atan2(hacia.z - de.z, hacia.y - de.y) * 180 / Math.PI, dist = (p, q) => Math.hypot(p.z - q.z, p.y - q.y);
  const c0 = ang(A, B0), c1 = ang(A, B1), r0 = ang(B0, A), r1 = ang(B1, A) + gr, r1u = r0 + ((((r1 - r0) % 360) + 540) % 360) - 180;
  const LT = pl.La, Lc = LT * .52, Lr = LT * .48, NEGRO = { bg: '#26282b' }, ACERO = { bg: 'linear-gradient(90deg, #8d9195, #d3d6d8 50%, #8d9195)' };
  for (const x of [T + 1.2, +m.ancho - T - 1.2]) {
    const cil = grupoMovil(G0.group({ x, y: A.y, z: A.z, ry: 90 }), `${key}|c`, { x: 0, y: 0, z: 0, rz: c0 }, { x: 0, y: 0, z: 0, rz: c1 }, 1.6, abiertos);
    cil.el.dataset.esqSigue = '1';
    cil.group({ ry: -90 }).box({ w: 2.2, h: Lc, d: 2.2, x: 0, y: Lc / 2, z: 0, tex: NEGRO, ref: `piston|${id}` });
    const vas = grupoMovil(R.group({ x, y: B0.y, z: B0.z, ry: 90 }), `${key}|r`, { x: 0, y: 0, z: 0, rz: r0 }, { x: 0, y: 0, z: 0, rz: r1u }, 1.6, abiertos);
    vas.el.dataset.esqSigue = '1';
    vas.group({ ry: -90 }).box({ w: 1.2, h: Lr, d: 1.2, x: 0, y: Lr / 2, z: 0, tex: ACERO, ref: `piston|${id}` });
  }
}

// ----- puertas y cajones que se abren (portal, mueble enfocado) -----
export const CORREDERAS_M = [25, 30, 35, 40, 45, 50, 55, 60]; // largos comerciales (cm), los mismos de despiece.js
export const correderaDe = (largo) => CORREDERAS_M.filter((l) => l <= Math.round(largo * 10) / 10).pop() || CORREDERAS_M[0];
// Largo de la caja de un cajón, el mismo del despiece: 2 cm menos que el fondo sin su trasera (`zT`, traseraPorDetras), y
// sin el espesor del frente si va entre los costados. De ahí sale su corredera, que es lo que el cajón recorre.
export const largoCaja = (m, f, zT) => Math.max(10, +m.profundidad - (zT || CHOLGUAN) - 2 - (esIsla(m) || f?.montaje === 'dentro' ? tablero(m) : 0));
// Grupo que se mueve entre su posición cerrada y abierta: la transición CSS lo anima sin volver a dibujar la escena.
export function grupoMovil(G, key, base, abierto, dur, abiertos = []) {
  const tf = (p) => `translate3d(${p.x}em, ${-p.y}em, ${p.z}em) rotateY(${p.ry || 0}deg) rotateZ(${-(p.rz || 0)}deg)`;
  // abierto si su clave está en la lista, si está la de su frente (ej. 'id|f|0|1' abre sus hojas 'id|f|0|1|h0'…) o '*' (todo)
  const abre = abiertos.some((k) => k === key || key.startsWith(k + '|') || (k === '*' && key !== 'giro'));
  const p = abre ? abierto : base, gr = G.group({ x: p.x, y: p.y, z: p.z, ry: p.ry || 0, rz: p.rz || 0 });
  Object.assign(gr.el.dataset, { esqAnim: key, cerrado: tf(base), abierto: tf(abierto) });
  gr.el.style.transition = `transform ${dur}s ease-in-out`;
  return gr;
}
// Cuánto abre cada hoja que gira de lado: lo que da su bisagra (APERTURA). Manda el tipo elegido en «Elemento»; si no, la
// regla del despiece: recta en un costado o si al otro lado no hay otra puerta, semicurva en una división compartida.
export function tipoBisagraDe(m, c, hoja = 0) {
  const f = frenteDe(m, c.col, c.fila) || {}, t = f.bisagras?.[hoja]?.t;
  if (APERTURA[t]) return t;
  if (esEscondida(f) && !esIsla(m)) return 'recta';
  if (esIsla(m)) return 'semicurva';
  const n = c.tipo === 'puerta_doble' ? c.hojas : 1;
  if (n > 2 && hoja > 0 && hoja < n - 1) return 'semicurva'; // las del medio abren hacia otra puerta
  const x = n > 1 ? (hoja ? c.x1 : c.x0) : f.bisagra === 'derecha' ? c.x1 : c.x0;
  if (x < .05 || x > +m.ancho - .05) return 'recta';
  const otra = celdas(m).find((o) => o !== c && (Math.abs(o.x1 - x) < .05 || Math.abs(o.x0 - x) < .05) && Math.min(o.y1, c.y1) - Math.max(o.y0, c.y0) > 1);
  return otra && otra.tipo !== 'abierto' ? 'semicurva' : 'recta';
}
export function gradosHoja(m, c, hoja = 0) {
  const g = APERTURA[tipoBisagraDe(m, c, hoja)];
  return Math.min(g, +frenteDe(m, c.col, c.fila)?.tope || g);
}

// Encimera o lavaplatos sobre la cubierta (y = altura de la cara superior de la cubierta)
function dibujarArtefacto(G, a, y, ref, M) {
  if (a.giro) { // girado (esquinero): se dibuja en su propio grupo, centrado en su lugar
    const g2 = G.group({ x: a.cx, y: 0, z: a.cz, ry: a.giro });
    return dibujarArtefacto(g2, { ...a, giro: 0, cx: 0, cz: 0, x0: -a.ancho / 2, x1: a.ancho / 2, z0: -a.fondo / 2, z1: a.fondo / 2 }, y, ref, M);
  }
  const def = ARTEFACTOS[a.tipo] || ARTEFACTOS.encimera_gas, cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2;
  const caras = ['top', 'front', 'left', 'right', 'back'];
  if (def.agujero) { // dispensador de agua: base redonda baja, columna y pico; el agujero de la manguera al lado
    const blanco = { bg: '#f1efeb' }, h = agujeroDe(a, def);
    G.box({ w: a.ancho, h: 3.5, d: a.fondo, x: cx, y: y + 1.75, z: cz, tex: blanco, ref, caras });
    G.box({ w: 3, h: (def.alto || 22.5) - 3.5, d: 3, x: cx, y: y + 3.5 + ((def.alto || 22.5) - 3.5) / 2, z: a.z0 + 3.2, tex: blanco, ref, caras });
    G.box({ w: 2.4, h: 2.4, d: 6, x: cx, y: y + (def.alto || 22.5) - 1.5, z: a.z0 + 6, tex: blanco, ref, caras });
    G.box({ w: h.diametro, h: .1, d: h.diametro, x: a.x0 + h.cx, y: y + .06, z: a.z0 + h.cz, tex: { bg: '#0d0d0e' }, ref, caras: ['top'] });
    return;
  }
  if (!def.cubas) { // encimera: vidrio o acero negro casi a ras
    G.box({ w: a.ancho, h: .5, d: a.fondo, x: cx, y: y + .25, z: cz, tex: (c) => ({ bg: c === 'top' ? cubiertaCoccion(def, a.ancho, M.cocina) : '#151516' }), ref, caras });
    return;
  }
  const ac = acabado(M.lavaplatos);
  G.box({ w: a.ancho, h: .3, d: a.fondo, x: cx, y: y + .15, z: cz, tex: { bg: ac.base }, ref, caras }); // reborde
  const fz = a.fondo - 10; // cubas y escurridor: dejan 4 cm atrás (llave) y 6 adelante
  const cal0 = caladosLavaplatos(a, def)[0], unica = a.cuba_unica && cal0; // la cuba única llena su calado (pestañas de 7 atrás y 2 adelante)
  for (const p of partesLavaplatos(a, def)) {
    G.box({ w: p.x1 - p.x0, h: .1, d: unica && p.tipo === 'cuba' ? cal0.fondo : fz, x: a.x0 + (p.x0 + p.x1) / 2, y: y + .35, z: a.z0 + (unica && p.tipo === 'cuba' ? cal0.z0 + cal0.fondo / 2 : 4 + fz / 2), tex: { bg: p.tipo === 'cuba' ? cubaDe(M.lavaplatos) : escurridorDe(M.lavaplatos) }, ref, caras: ['top'] });
  }
  // cubeta que baja por el calado de la cubierta hacia el mueble (la cubierta tiene 3 cm; la cuba llega a 18 cm bajo su cara)
  for (const c of caladosLavaplatos(a, def)) {
    const w = c.x1 - c.x0, d = c.z1 - c.z0, X = a.x0 + (c.x0 + c.x1) / 2, Zc = a.z0 + (c.z0 + c.z1) / 2, tex = { bg: acabado(M.lavaplatos).cuba[0] };
    G.box({ w, h: 18, d, x: X, y: y - 9, z: Zc, tex, ref, caras: ['front', 'back', 'left', 'right'] });
  }
  // llave (grifería) detrás de la primera cuba
  const cuba = partesLavaplatos(a, def).find((p) => p.tipo === 'cuba');
  const kx = a.x0 + (cuba.x0 + cuba.x1) / 2;
  const llave = { bg: acabado('acero').base }; // la grifería se ve cromada
  G.box({ w: 3, h: 22, d: 3, x: kx, y: y + 11, z: a.z0 + 2.2, tex: llave, ref });
  G.box({ w: 2.4, h: 2.4, d: 17, x: kx, y: y + 21, z: a.z0 + 10, tex: llave, ref });
}
// Cocina de piso: cuerpo de acero, cubierta con quemadores, panel de perillas y puerta de horno
function dibujarCocinaPiso(G, m, color = 'acero') {
  const def = ARTEFACTOS[m.artefacto] || ARTEFACTOS.cocina4, W = +m.ancho, H = +m.alto, D = +m.profundidad, ref = `${m.id}|cuerpo`;
  const acero = { bg: acabado(color).cuerpo };
  G.box({ w: W, h: H - 1, d: D, x: W / 2, y: (H - 1) / 2, z: D / 2, tex: acero, ref, caras: ['left', 'right', 'back', 'front'] });
  G.box({ w: W, h: 1, d: D, x: W / 2, y: H - .5, z: D / 2, tex: (c) => ({ bg: c === 'top' ? cubiertaCoccion(def, W, color) : '#1b1b1c' }), ref });
  // panel de perillas
  const n = def.platos + 1;
  const perillas = Array.from({ length: n }, (_, i) => `radial-gradient(circle at ${((i + .5) / n * 100).toFixed(1)}% 50%, #1c1c1d 0 1.5em, #555 1.6em 1.8em, transparent 1.9em)`).join(', ');
  G.box({ w: W - 1, h: 9, d: .6, x: W / 2, y: H - 6.5, z: D + .3, tex: { bg: `${perillas}, linear-gradient(180deg, #c8ccce, #9ea3a6)` }, ref, caras: ['front'] });
  // puerta del horno con vidrio y manilla
  const hp = Math.min(55, H - 25);
  G.box({ w: W - 3, h: hp, d: 1, x: W / 2, y: 12 + hp / 2, z: D + .5, tex: { bg: 'linear-gradient(180deg, #a9adb0 0 12%, #1d2023 12% 88%, #a9adb0 88%)' }, ref, caras: ['front', 'top', 'left', 'right'] });
  G.box({ w: W - 14, h: 1.6, d: 2.5, x: W / 2, y: 12 + hp - 4, z: D + 2.4, tex: { bg: '#cfd2d4' }, ref });
  G.box({ w: W - 3, h: 9, d: .6, x: W / 2, y: 5.5, z: D + .3, tex: { bg: 'linear-gradient(180deg, #3a3b3d, #252627)' }, ref, caras: ['front'] }); // cajón inferior
}

// Ventana o puerta en el grupo del muro: marco y vidrio u hoja(s).
function dibujarVano(g, v, m, xl, k, M) {
  const def = VANOS[v.tipo], ref = `vano|${m.i}|${v.id}`, e = m.espesor;
  const cx = xl(v.desde + v.ancho / 2), y0 = v.antepecho, y1 = v.antepecho + v.alto, cy = (y0 + y1) / 2;
  // Solo caras que miran hacia adentro: así el vano desaparece junto con su muro (casa de muñecas).
  if (!def.hojas) return; // vano libre
  const zf = -e / 2 - (v.off || 0); // plano del marco: al centro del muro (corrido si el tramo está desfasado)
  // material propio (arrastrado desde la biblioteca): la hoja de la puerta o el marco de la ventana
  const propio = v.material && M.material?.(v.material), MMarco = !def.puerta && propio ? { bg: propio } : M.marco, MHoja = def.puerta && propio ? { bg: propio } : M.hoja;
  const barra = (w, h, x, y) => g.box({ w, h, d: 1, x, y, z: zf + .5, tex: MMarco, ref, caras: ['front'] });
  const F = 4; // ancho del perfil del marco (cm)
  if (def.puerta) {
    const n = def.hojas, hw = (v.ancho - 2 * F) / n;
    barra(F, v.alto, xl(v.desde + F / 2), cy); barra(F, v.alto, xl(v.desde + v.ancho - F / 2), cy); barra(v.ancho, F, cx, y1 - F / 2);
    for (let i = 0; i < n; i++) {
      const d0 = v.desde + F + i * hw, dc = d0 + hw / 2;
      g.box({ w: hw - .4, h: v.alto - F - .3, d: 1, x: xl(dc), y: (v.alto - F) / 2, z: zf + 1, tex: MHoja, ref, caras: ['front'] });
      // manilla: en una hoja, al lado derecho; en dos hojas, hacia el centro
      const dm = n === 1 ? d0 + hw - 7 : i === 0 ? d0 + hw - 6 : d0 + 6;
      g.box({ w: 2.5, h: 12, d: 2, x: xl(dm), y: 100, z: zf + 2.6, tex: M.manilla, ref, caras: ['front'] });
    }
    return;
  }
  // ventana: vidrio + marco perimetral + parante entre hojas
  g.box({ w: v.ancho - 2 * F, h: v.alto - 2 * F, d: .4, x: cx, y: cy, z: zf, tex: M.vidrio, ref, caras: ['front'] });
  barra(F, v.alto, xl(v.desde + F / 2), cy); barra(F, v.alto, xl(v.desde + v.ancho - F / 2), cy);
  barra(v.ancho - 2 * F, F, cx, y1 - F / 2); barra(v.ancho - 2 * F, F, cx, y0 + F / 2);
  for (let i = 1; i < def.hojas; i++) barra(F * .8, v.alto - 2 * F, xl(v.desde + v.ancho * i / def.hojas), cy);
}

// Muros "casa de muñecas": solo se dibuja la cara interior (y el canto superior). Como las caras
// tienen backface-visibility: hidden, los muros que dan hacia la cámara desaparecen solos y siempre
// se ve el interior. Piso con la forma de la planta (clip-path) si el espacio está cerrado.
function dibujarEspacio(st, esp, M, { canto = true, acab = true, pisoClic = false } = {}) {
  const W = muros(esp);
  if (!W.length) return;
  // piso (con el contorno; los muros sueltos no cierran piso). Con desfases el contorno sigue la cara real de cada muro:
  // el tramo retraído se rellena con suelo y el adelantado lo quita.
  const nC0 = murosContorno(esp), conDes = W.some((m) => m.desfases?.length);
  const P = conDes && esp.cerrado && nC0 > 2 ? W.filter((m) => m.i < nC0).flatMap((m) => polilineaMuro(m)).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .01).map(([x, z]) => ({ x, z })) : esp.puntos || [];
  const xs = (P.length >= 2 ? P : W.flatMap((m) => [{ x: m.a[0] }, { x: m.b[0] }])).map((p) => +p.x), zs = (P.length >= 2 ? P : W.flatMap((m) => [{ z: m.a[1] }, { z: m.b[1] }])).map((p) => +p.z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const f = document.createElement('div');
  f.className = 'c3-floor c3-piso';
  const w = Math.max(1, x1 - x0), d = Math.max(1, z1 - z0);
  const suelo = acab && esp.acabados?.suelo?.patron ? fondoAcabado(esp.acabados.suelo, { ox: x0, oy: z0, desdeArriba: true }) : M.piso; // palmeta, baldosa…
  if (pisoClic) f.dataset.ref = 'suelo'; // en el editor el suelo se toca para darle su acabado
  f.style.cssText = `width:${w}em;height:${d}em;border-radius:0;pointer-events:${pisoClic ? 'auto' : 'none'};background:${suelo};
    ${esp.cerrado && P.length > 2 ? `clip-path:polygon(${P.map((p) => `${((p.x - x0) / w * 100).toFixed(2)}% ${((p.z - z0) / d * 100).toFixed(2)}%`).join(',')});` : ''}
    transform: translate3d(${(x0 + x1) / 2}em, -.05em, ${(z0 + z1) / 2}em) rotateX(90deg) translate(-50%, -50%);`;
  f._fondo = suelo;
  st.rig.prepend(f);
  // muros
  const nC = murosContorno(esp), conectado = (i, fin) => i < nC && (esp.cerrado || (fin ? i < nC - 1 : i > 0)); // los sueltos no se unen
  const vivos = []; // muros dibujados: el que tapa la vista se vuelve casi transparente (revisarMurosFantasma)
  for (const m of W) {
    if (m.oculto) continue; // muro eliminado en el editor
    const dx = m.b[0] - m.a[0], dz = m.b[1] - m.a[1];
    // eje local x a lo largo del muro; el frente local (+z) mira hacia adentro
    let ry = Math.atan2(-dz, dx) * 180 / Math.PI;
    const izq = [-dz / m.largo, dx / m.largo]; // hacia dónde mira +z con ese giro
    if (izq[0] * m.n[0] + izq[1] * m.n[1] < 0) ry += 180;
    const g = st.group({ x: (m.a[0] + m.b[0]) / 2, y: 0, z: (m.a[1] + m.b[1]) / 2, ry });
    vivos.push({ el: g.el, n: m.n, fant: false });
    const ref = `muro|${m.i}`;
    // posición local (eje x del grupo) de un punto a "d" cm del extremo izquierdo del muro
    const E = ejeMuro(m), gx = Math.cos(ry * Math.PI / 180), gz = -Math.sin(ry * Math.PI / 180);
    const mid = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2];
    const xl = (d) => (E.O[0] + d * E.u[0] - mid[0]) * gx + (E.O[1] + d * E.u[1] - mid[1]) * gz;
    const k = Math.sign(E.u[0] * gx + E.u[1] * gz) || 1; // +1 si "derecha" del muro = +x local
    const V = vanosDe(m), XT = extremosLocales(m), x0 = -XT.izq, x1 = m.largo + XT.der; // XT: lo que el muro se alarga para seguir unido al vecino
    // acabado: pintura y franja de revestimiento; el dibujo parte en el extremo izquierdo del muro y en el piso
    // zonas del muro con su acabado (sin acabado: el gris de siempre); el dibujo calza entre una franja y otra
    const ZS = (acab ? zonasMuro(esp, m.i, m.largo, m.alto) : [{ x0: 0, x1: m.largo, y0: 0, y1: m.alto, z: 0, acabado: null, dividido: false }])
      .map((Z) => ({ ...Z, x0: Z.x0 <= 1e-6 ? x0 : Z.x0, x1: Z.x1 >= m.largo - 1e-6 ? x1 : Z.x1 }));
    const cara = (d0, d1, y0, y1) => {
      const off = offEn((d0 + d1) / 2);
      for (const Z of ZS) {
        const a = Math.max(d0, Z.x0), b = Math.min(d1, Z.x1), ya = Math.max(y0, Z.y0), yb = Math.min(y1, Z.y1);
        if (b - a < .05 || yb - ya < .05) continue;
        const w = b - a, xc = xl((a + b) / 2), tex = Z.acabado ? { bg: fondoAcabado(Z.acabado, { ox: xc - w / 2 + 5000, oy: ya }) } : M.muro;
        // adentro el acabado; afuera la masa lisa (solo se ve cuando el muro tapa la vista y queda casi transparente)
        g.box({ w, h: yb - ya, d: m.espesor, x: xc, y: (ya + yb) / 2, z: -m.espesor / 2 - off, tex: (k) => (k === 'back' ? M.muro : tex), ref: Z.dividido ? `${ref}|z${Z.z}` : ref, caras: ['front', 'back'] });
      }
    };
    // cara del muro en franjas verticales, sin los huecos
    const FD = desfasesDe(m), offEn = (d) => desfaseEn(FD, Math.min(Math.max(d, 0), m.largo));
    const cortes = [...new Set([x0, x1, ...V.flatMap((v) => [v.desde, v.desde + v.ancho]), ...FD.flatMap((f) => [f.desde, f.hasta])])].sort((p, q) => p - q);
    for (let j = 0; j < cortes.length - 1; j++) {
      const d0 = cortes[j], d1 = cortes[j + 1]; if (d1 - d0 < .05) continue;
      const dm = (d0 + d1) / 2;
      let tramos = [[0, m.alto]];
      for (const v of V) {
        if (dm <= v.desde || dm >= v.desde + v.ancho) continue;
        const h0 = v.antepecho, h1 = v.antepecho + v.alto;
        tramos = tramos.flatMap(([y0, y1]) => [[y0, Math.min(y1, h0)], [Math.max(y0, h1), y1]]).filter(([y0, y1]) => y1 - y0 > .05);
      }
      for (const [y0, y1] of tramos) cara(d0, d1, y0, y1);
    }
    // escalón entre un tramo y el siguiente cuando el muro cambia de plano
    for (const dd of cortes.slice(1, -1)) {
      const o1 = offEn(dd - .1), o2 = offEn(dd + .1);
      if (Math.abs(o1 - o2) > .05) {
        g.box({ w: .3, h: m.alto, d: Math.abs(o1 - o2), x: xl(dd), y: m.alto / 2, z: -(o1 + o2) / 2, tex: M.muro, ref, caras: ['left', 'right'] });
        // el escalón también es muro: lleva su grosor hacia el lado del tramo que sobresale (canto arriba y cara de afuera)
        const tf = Math.min(o1, o2), td = Math.max(o1, o2), haciaA = (o1 < o2 ? -1 : 1), dirX = Math.sign(xl(dd + haciaA) - xl(dd)) || 1;
        const xj = xl(dd) + dirX * m.espesor / 2, zj = -((tf + td) / 2 + m.espesor);
        if (canto) g.box({ w: m.espesor, h: 1, d: td - tf, x: xj, y: m.alto - .5, z: zj, tex: M.cantoMuro, ref, caras: ['top'] });
        g.box({ w: .02, h: m.alto, d: td - tf, x: xl(dd) + dirX * m.espesor, y: m.alto / 2, z: zj, tex: M.muro, ref, caras: [dirX > 0 ? 'right' : 'left'] });
      }
    }
    // extremos libres (sin otro muro): se ve el grosor del muro de punta
    const aIzq = xl(0) < xl(m.largo);
    for (const [d, fin] of [[0, false], [m.largo, true]]) {
      if (conectado(m.i, fin)) continue;
      const izq = fin ? !aIzq : aIzq;
      g.box({ w: .02, h: m.alto, d: m.espesor, x: xl(d), y: m.alto / 2, z: -m.espesor / 2 - offEn(d === 0 ? .01 : d - .01), tex: M.muro, ref, caras: [izq ? 'left' : 'right'] });
    }
    for (const v of V) dibujarVano(g, { ...v, off: offEn(v.desde + v.ancho / 2) }, m, xl, k, M);
    // canto superior, alargado en las esquinas para cerrar el encuentro con el muro vecino
    const e0 = conectado(m.i, false) ? m.espesor : 0, e1 = conectado(m.i, true) ? m.espesor : 0;
    const ux = Math.cos(ry * Math.PI / 180), uz = -Math.sin(ry * Math.PI / 180); // eje x local en el espacio
    const s = Math.sign(ux * dx + uz * dz) || 1; // +1 si el eje local va de a hacia b
    if (canto && !FD.length) g.box({ w: m.largo + e0 + e1 + XT.izq + XT.der, h: 1, d: m.espesor, x: s * ((e1 + (+m.ext1 || 0)) - (e0 + (+m.ext0 || 0))) / 2, y: m.alto - .5, z: -m.espesor / 2, tex: M.cantoMuro, ref, caras: ['top'] });
    else if (canto) for (let j = 0; j < cortes.length - 1; j++) { // con desfases, el canto sigue cada tramo
      const d0 = cortes[j], d1 = cortes[j + 1]; if (d1 - d0 < .05) continue;
      g.box({ w: d1 - d0, h: 1, d: m.espesor, x: xl((d0 + d1) / 2), y: m.alto - .5, z: -m.espesor / 2 - offEn((d0 + d1) / 2), tex: M.cantoMuro, ref, caras: ['top'] });
    }
  }
  st._muros = vivos; // la lista se renueva en cada dibujo; el aviso de cámara se registra una sola vez
  if (!st._murosAviso && st.onApply) { st._murosAviso = true; st.onApply(() => revisarMurosFantasma(st)); }
  revisarMurosFantasma(st);
}
// Muros que tapan la vista (dueño, 2026-12-25): un muro cuya cara interior mira hacia afuera de la cámara está entre ella y
// el mueble; queda casi transparente (c3-fantasma: sin sombra ni toques) y solo se ve el mueble. Los de atrás y los de costado
// muestran su grosor (canto arriba, extremos y escalones). Se revisa en cada movimiento de la cámara, pero solo se toca el
// DOM cuando un muro cambia de estado.
function revisarMurosFantasma(st) {
  const L = st._muros; if (!L?.length || !st.angles) return;
  const [ax, ay] = st.angles.map((d) => d * Math.PI / 180);
  for (const w of L) {
    const z = (-w.n[0] * Math.sin(ay) + w.n[1] * Math.cos(ay)) * Math.cos(ax); // z de la normal interior ya girada con la cámara
    const tapa = z < -0.12;
    if (tapa !== w.fant) { w.fant = tapa; w.el.querySelectorAll('.c3-f').forEach((f) => f.classList.toggle('c3-fantasma', tapa)); }
  }
}
