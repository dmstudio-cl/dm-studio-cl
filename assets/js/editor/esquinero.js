// Módulo esquinero (dueño, 2026-11-23/24; dibujo en contexto/visual/de-daniel/13-esquineros-tipos-planta.jpg).
// Módulo separado de los basales rectos que ocupa el rincón entre dos muros y se acopla a los muebles vecinos.
// Se arma como un basal: 1 base (se pide rectangular y el calado en L se corta en el taller), 2 laterales (donde topa
// con cada vecino), 2 fondos de cholguán (uno por muro), 2 soportes delanteros de melamina unidos a 45° en el rincón
// y 2 traseros de pino que van desde el lateral hasta la esquina del muro, unidos a 45°. Cada lado tiene su fondo.
//
// Coordenadas locales (como cualquier mueble: origen en la esquina trasera izquierda, x hacia la derecha, z hacia el
// frente). Se calcula con el rincón a la derecha («der»): lado A junto al muro de atrás (x de 0 a ancho, fondo fa) y
// lado B junto al muro de la derecha (z de 0 a profundidad, fondo fb). Con el rincón a la izquierda se refleja en x.
// m.ancho = largo del lado A · m.profundidad = largo del lado B · m.fondo_a / m.fondo_b = fondo del cuerpo de cada lado.
// Solo importa zocalo.js, que no importa nada (modelo.js y despiece.js usan este archivo).
import { APERTURA } from './herrajes.js';
import { marcoZocaloL, pinturaZocalo, piezaPlacaZocalo, cantosPlacaZocaloL, NOMBRES_ZOCALO } from './zocalo.js';

const LUZ = .3, CHOL = .3, SOPORTE = 10, PINO_E = 2, VUELO = 6, CT = 3.8;
const AIRE_GIRO = .5; // puerta giratoria: aire en la punta de cada hoja contra el costado (dueño, 2026-11-25)
export const PASA_BANDEJA = 3; // puerta giratoria (dueño, 2026-12-07): cada hoja sale esto por fuera de la bandeja
// Space corner (dueño, 2026-12-07): las puertas parten 1,5 cm más allá del frente del cajón, sobre el canto de la división
// diagonal (la compartida cuelga de ella con bisagras de 45°); más pegadas, el cajón no sale en diagonal sin tocarlas
export const PUERTA_DESDE = 1.5;
const CORREDERAS_ESQ = [25, 30, 35, 40, 45, 50, 55, 60]; // largos comerciales (cm), los mismos de despiece.js
const correderaSpaceCorner = (k) => CORREDERAS_ESQ.filter((l) => l <= Math.min(k.latA, k.latB)).pop() || CORREDERAS_ESQ[0]; // la del corte: es lo que sale el cajón

// Las 5 soluciones de esquina (nombres del dueño). lado = largo sugerido de cada lado más allá del fondo del otro.
// Precio (dueño, 2026-11-25): todos los esquineros se cobran como un basal (factor normal) más sus herrajes.
export const SOLUCIONES = {
  '1': { nombre: 'Puerta giratoria', ayuda: 'Puerta en L unida a 2 bandejas de ¾ de círculo que giran sobre 2 platos (abajo y arriba). Cierre con retenes magnéticos, sin bisagras. Las 2 hojas son iguales (por defecto, la más grande que deja el fondo más corto) y la bandeja es 3 cm más corta que cada hoja desde donde se juntan. Lo que sobre de un lado va en puertas o cajones.', lado: 32, hojas: [30, 60], hojasIguales: true },
  '2a': { nombre: 'Puertas con repisa fija en L', ayuda: '2 puertas independientes con bisagras de 165° cierre suave (2 si la hoja mide 30 cm, 3 si es más ancha) y una repisa fija en L (se pide rectangular; el calado se corta en el taller). Cada hoja puede medir de 30 a 60 cm.', lado: 32, hojas: [30, 60] },
  '2b': { nombre: 'Puertas con repisas intercaladas', ayuda: '2 puertas independientes con bisagras de 165° cierre suave (2 si la hoja mide 30 cm, 3 si es más ancha) y 2 repisas rectas, una por muro, a distinta altura. Cada hoja puede medir de 30 a 60 cm.', lado: 32, hojas: [30, 60] },
  '2c': { nombre: 'Puerta doble plegable', ayuda: '2 hojas unidas en el rincón que forman la L y se pliegan juntas: una va al costado del mueble con bisagras de 165° y la otra se une a ella con bisagras de plegado; lleva un solo tirador en la segunda. Repisas fijas en L. Cada hoja puede medir de 30 a 60 cm.', lado: 32, hojas: [30, 60] },
  '3': { nombre: 'Cajón space corner', ayuda: 'Cajones con frente en flecha que salen en diagonal y terminan en punta atrás. A los lados, compartimentos en trapecio rectángulo con puerta (bisagras semicurvas, de 35 a 60 cm) y repisa; sus lados en diagonal llevan, por el otro lado, las correderas. Cada puerta parte 1,5 cm más allá del frente del cajón, para que el cajón salga sin tocarla.', lado: 83.5, niveles: true, frenteCajon: true, hojas: [35, 60] },
  '4': { nombre: 'Cajones pivotantes', ayuda: '2 filas de cajones, una por lado, que giran hacia afuera, cada fila en su eje vertical de barra de acero de 3/4".', lado: 32, niveles: true },
};
// Soluciones que se ofrecen en el panel (las claves numéricas se ordenarían solas primero). El tipo 4, cajones
// pivotantes, queda guardado para más adelante (dueño, 2026-11-25): su código sigue aquí, pero no se ofrece.
export const ORDEN_SOLUCIONES = ['1', '2a', '2b', '2c', '3'];
// Esquinero aéreo (dueño, 2026-11-25): solo puertas con repisa en L (2a) o repisas intercaladas (2b), con las reglas de
// un aéreo (base y techo, sin zócalo ni cubierta, 3 soportes de 10 cm, puertas 1 cm bajo el alto total).
export const ORDEN_AEREO = ['2a', '2b'];
export const FONDO_AEREO = 35; // fondo del cuerpo por defecto, como los aéreos de las cocinas de referencia
export const esEsquinero = (m) => m?.tipo === 'esquinero';
// Tipos de esquina que calzan con las medidas actuales del mueble, sin cambiarlas (dueño, 2026-11-25: el cliente elige
// entre estos en el portal). Calza si sus hojas quedan dentro de su rango (ej. 30 a 60 cm) y, en la puerta giratoria,
// si el módulo es cuadrado. El aéreo solo ofrece 2a y 2b. El tipo actual siempre está.
export function solucionesQueCalzan(m) {
  const lista = m?.aereo ? ORDEN_AEREO : ORDEN_SOLUCIONES;
  // con un basal absorbido (anexo o reemplazado), otro tipo cambiaría a los vecinos: por ahora solo en el editor
  if (+m?.anexo_a || +m?.anexo_b || m?.absorbido_a || m?.absorbido_b) return m.solucion ? [m.solucion] : [];
  return lista.filter((sol) => {
    if (sol === m.solucion) return true;
    const mm = { ...m, solucion: sol }, g = geoEsquinero(mm), s = SOLUCIONES[sol];
    if (g.sol !== sol) return false;
    const h = hojasEditables(mm, g);
    if (s.hojasIguales && (!h || Math.abs(h.a - h.b) > .5)) return false; // puerta giratoria: las 2 hojas iguales
    if (h?.rango) { const [lo, hi] = h.rango; for (const v of [h.a, h.b]) if (!(v > 0) || v < lo - .5 || v > hi + .5) return false; }
    return true;
  });
}

export function nuevoEsquinero(id, { x = 0, z = 0, rotacion = 0, esquina = 'der', aereo = false, fondo = aereo ? FONDO_AEREO : 58, alto = aereo ? 70 : 85, elevacion = 0 } = {}) {
  return { id, nombre: aereo ? 'Esquinero aéreo' : 'Esquinero', tipo: 'esquinero', esquina, solucion: '', ancho: fondo + 32, profundidad: fondo + 32, fondo_a: fondo, fondo_b: fondo,
    alto, zocalo: aereo ? 0 : 10, x, z, rotacion, elevacion: aereo ? elevacion : 0, cubierta: false, niveles: 3, frente_cajon: 40, columnas: [], tiradores: [], ...(aereo ? { aereo: true } : {}) };
}
// Medidas sugeridas para una solución (el dueño las ajusta en el panel)
export function medidasSugeridas(m, sol = m.solucion) {
  const r0 = medidasSugeridasSin(m, sol);
  if (sol !== m.solucion || sol === '3') return r0; // el space corner mete la sección en su largo (achica la puerta lateral)
  const T = (+m.tablero || 15) / 10, c = (w) => (w > 0 ? (sol === '1' ? w - T : w) : 0); // giratoria: el lateral pasa a ser el costado de afuera de la sección
  return { ancho: r0.ancho + c(m.brazo_a ? 0 : +m.anexo_a || 0), profundidad: r0.profundidad + c(m.brazo_b ? 0 : +m.anexo_b || 0) }; // tipos 1, 2a y 2b: la sección alarga el lado
}
function medidasSugeridasSin(m, sol) {
  const f0 = m.aereo ? FONDO_AEREO : 58, s = SOLUCIONES[sol], lado = s ? s.lado : 32, fa = +m.fondo_a || f0, fb = +m.fondo_b || f0;
  if (s?.hojasIguales) { // puerta giratoria (dueño, 2026-11-26): 2 hojas iguales, las más grandes que deja el fondo más corto (− 1 cm)
    const T = (+m.tablero || 15) / 10, h = Math.max(s.hojas[0], Math.min(s.hojas[1], Math.floor(Math.min(fa, fb) - 1))), r = (v) => Math.round(v * 10) / 10;
    return { ancho: r(fb + T + AIRE_GIRO + h), profundidad: r(fa + T + AIRE_GIRO + h) };
  }
  return { ancho: Math.round(fb + lado), profundidad: Math.round(fa + lado) };
}

// Cubierta en L del esquinero en coordenadas locales del mueble (ya reflejada si el rincón va a la izquierda):
// [brazo 1 (lado A, completo), brazo 2 (resto del lado B)], cada uno { x0, x1, z0, z1 }. Sirve para apoyar artefactos.
// Vuelos de la cubierta del esquinero (dueño, 2026-11-29): cuánto sale del frente de cada lado (6 cm por defecto) y de la
// punta de cada lado (0; solo si ahí no hay otro mueble pegado: unión de compartimentos, basal vecino o sección). Por
// atrás, cada lado puede salir hacia su muro (0 por defecto; dueño, 2026-12-11)
// (una sección propia del esquinero no cuenta: va dentro del mismo cuerpo y la cubierta pasa por encima; dueño, 2026-12-29)
export const puntaLibre = (m, l) => !(m?.union?.lado === l || m?.[`vecino_${l}`]);
export function vuelosEsquinero(m) {
  const v = (k, def) => (m?.[k] != null && m[k] !== '' ? Math.max(0, +m[k] || 0) : def);
  return { a: v('vuelo_a', VUELO), b: v('vuelo_b', VUELO), finA: puntaLibre(m, 'a') ? v('vuelo_fin_a', 0) : 0, finB: puntaLibre(m, 'b') ? v('vuelo_fin_b', 0) : 0, atrasA: v('vuelo_atras_a', 0), atrasB: v('vuelo_atras_b', 0) };
}
// Los cantos de la cubierta en L para arrastrarlos en Planta (dueño, 2026-12-11), en las coordenadas del mueble: la línea
// del canto (a, b), hacia dónde crece (n) y la posición de ese borde con vuelo 0 (base, medida en el sentido de n)
export function cantosCubiertaEsq(m) {
  const g = geoEsquinero(m), u = vuelosEsquinero(m), { W, L, T, fa, xb, izq } = g, f = fa + T + u.a, xl = xb - T - u.b, xm = W + u.atrasB;
  const c = (campo, a, b, n, base, valor) => ({ campo, a: [g.X(a[0]), a[1]], b: [g.X(b[0]), b[1]], n: [izq ? -n[0] : n[0], n[1]], base: izq ? base - n[0] * W : base, valor });
  return [
    c('vuelo_a', [-u.finA, f], [xl, f], [0, 1], fa + T, u.a),
    c('vuelo_b', [xl, f], [xl, L + u.finB], [-1, 0], -(xb - T), u.b),
    c('vuelo_atras_a', [-u.finA, -u.atrasA], [xm, -u.atrasA], [0, -1], 0, u.atrasA),
    c('vuelo_atras_b', [xm, -u.atrasA], [xm, L + u.finB], [1, 0], W, u.atrasB),
    ...(puntaLibre(m, 'a') ? [c('vuelo_fin_a', [-u.finA, -u.atrasA], [-u.finA, f], [-1, 0], 0, u.finA)] : []),
    ...(puntaLibre(m, 'b') ? [c('vuelo_fin_b', [xl, L + u.finB], [xm, L + u.finB], [0, 1], L, u.finB)] : []),
  ];
}
export function zonasCubiertaEsq(m) {
  const g = geoEsquinero(m), u = vuelosEsquinero(m), f = g.fa + g.T + u.a, xs = (a, b) => (g.izq ? [g.W - b, g.W - a] : [a, b]);
  const [a0, a1] = xs(-u.finA, g.W + u.atrasB), [b0, b1] = xs(g.xb - g.T - u.b, g.W + u.atrasB);
  return [{ x0: a0, x1: a1, z0: -u.atrasA, z1: f }, { x0: b0, x1: b1, z0: f, z1: g.L + u.finB }];
}

// Medidas válidas del esquinero, con el rincón a la derecha. X() refleja una x si el rincón va a la izquierda.
export function geoEsquinero(m) {
  const aereo = !!m.aereo, T = (+m.tablero || 15) / 10, W = +m.ancho, L = +m.profundidad, H = +m.alto, Z = aereo ? 0 : +m.zocalo || 0, f0 = aereo ? FONDO_AEREO : 58;
  const fa = Math.max(20, Math.min(+m.fondo_a || f0, L - T - 5)), fb = Math.max(20, Math.min(+m.fondo_b || f0, W - T - 5));
  const izq = m.esquina === 'izq', sol = SOLUCIONES[m.solucion] && (!aereo || ORDEN_AEREO.includes(m.solucion)) ? m.solucion : '';
  const niveles = Math.max(2, Math.min(3, Math.round(+m.niveles || 3)));
  const ld = Math.max(20, Math.min(+m.frente_cajon || 40, W - fb - T - 5, L - fa - T - 5)); // ancho del frente del cajón space corner por lado
  // barra (soporte delantero): 7 cm en la puerta giratoria (dueño, 2026-11-25, editable), 10 cm en los demás
  const sop = sol === '1' ? Math.max(3, Math.min(20, +m.soporte_alto || 7)) : SOPORTE;
  // yTop: techo del interior útil (bajo la barra delantera; en el aéreo, bajo su techo de melamina)
  // anexo (dueño, 2026-11-26): ancho del basal absorbido dentro de cada lado (solo space corner); el compartimento
  // lateral termina en su costado
  // (dueño, 2026-11-28) en todos los tipos: en el 1, 2a y 2b la sección va después de la hoja y alarga el lado
  // brazo armado como basal (dueño, 2026-11-29): reemplaza la hoja, pero por dentro sigue abierto (no corta el interior)
  const bra = sol && m.brazo_a ? Math.max(0, +m.anexo_a || 0) : 0, brb = sol && m.brazo_b ? Math.max(0, +m.anexo_b || 0) : 0;
  const ana = sol && !m.brazo_a ? Math.max(0, +m.anexo_a || 0) : 0, anb = sol && !m.brazo_b ? Math.max(0, +m.anexo_b || 0) : 0;
  // trasera de cada lado: cholguán 3 mm o melamina 15 mm, las dos por detrás (dueño, 2026-11-30). trA: grosor
  // de la del lado 1 (muro de atrás, z = 0); trB: la del lado 2 (muro del costado, x = W)
  const melA = m.trasera_a === 'melamina', melB = m.trasera_b === 'melamina', trA = melA ? T : CHOL, trB = melB ? T : CHOL;
  // puerta giratoria: las 2 hojas iguales (la que deja el lado más corto y el fondo más corto); lo que sobra de cada lado
  const libreA = W - fb - T - AIRE_GIRO - (ana ? ana - T : 0), libreB = L - fa - T - AIRE_GIRO - (anb ? anb - T : 0);
  const hg = Math.round(Math.min(libreA, libreB, Math.max(20, Math.min(60, Math.floor(Math.min(fa, fb) - 1)))) * 10) / 10;
  const restA = sol === '1' ? Math.max(0, libreA - hg) : 0, restB = sol === '1' ? Math.max(0, libreB - hg) : 0;
  return { hg, restA, restB, m, T, W, L, H, Z, fa, fb, xb: W - fb, izq, sol, niveles, ld, sop, aereo, ana, anb, bra, brb, melA, melB, trA, trB, yTop: aereo ? H - T : H - sop, arriba: m.cubierta && !aereo ? (m.cubierta_sinterizada ? Math.round((Math.max(4, +m.cubierta_regrueso || 4) - 3 + 2) * 10) / 10 : 7) : 1, X: (x) => (izq ? W - x : x) };
}

// Tapas fijas junto a la puerta giratoria (dueño, 2026-12-07): son una advertencia del módulo que decide el estudio;
// el proyecto no se publica sin confirmarla. m.tapa_ok_a / b = ancho confirmado: si la medida cambia, se pregunta de nuevo.
// Cada una: { l, n, ancho, ok, sinTapa (largo del lado sin sobrante), conSeccion (largo para que quepa una sección, o 0) }
export function tapasFijas(m) {
  if (m.tipo !== 'esquinero' || m.solucion !== '1') return [];
  const g = geoEsquinero(m), r = (v) => Math.round(v * 10) / 10;
  return frentesEsquinero(m, g).filter((f) => f.clase === 'tapa').map((f) => {
    const l = f.lado === 'A' ? 'a' : 'b', largo = l === 'a' ? g.W : g.L, resto = l === 'a' ? g.restA : g.restB, ancho = r(f.corte);
    const cabeSeccion = !g.aereo && !g[`an${l}`] && m.union?.lado !== l;
    return { l, n: l === 'a' ? 1 : 2, ancho, ok: Math.abs(+m[`tapa_ok_${l}`] - ancho) < .15, sinTapa: r(largo - resto), conSeccion: cabeSeccion ? Math.ceil((largo + 25 - g.T - resto) * 2) / 2 : 0 };
  });
}

// Contorno en planta (cuerpo + frentes) en coordenadas locales del mueble
export function huellaEsquinero(m) {
  const g = geoEsquinero(m), { T, W, L, fa, xb } = g;
  return [[0, 0], [W, 0], [W, L], [xb - T, L], [xb - T, fa + T], [0, fa + T]].map(([x, z]) => [g.X(x), z]);
}
// Líneas del frente en planta (lado A y lado B), en coordenadas locales
export function frentesPlanta(m) {
  const g = geoEsquinero(m), { T, L, fa, xb } = g;
  return [[[g.X(0), fa + T], [g.X(xb - T), fa + T]], [[g.X(xb - T), fa + T], [g.X(xb - T), L]]];
}

// Bandeja del carrusel (tipo 1): el círculo más grande donde quepa sin que el eje salga del mueble; el eje va lo más
// cerca posible del rincón interior del frente, a 3 cm de cada cara (regla del dueño). Devuelve { cx, cz, r } (rincón a la der.).
// Puerta giratoria (tipo 1, dueño 2026-11-25): el módulo es un cuadrado de lado S = fondo más largo + 1,5 + hoja + aire.
// El EJE va en el vértice de la L, donde se juntan las 2 hojas por dentro (como los carruseles de fábrica): así cada hoja
// es un radio y al girar sus puntas se alejan de los costados. Antes iba al centro del cuadrado y las puertas cruzaban
// los costados (2,1 cm en un 90 × 90). Bandeja de ¾ de círculo centrada en el eje: Ø = 2 × (lo más corto entre el largo
// libre de cada hoja y el fondo más corto − la trasera de cholguán, menos 1 cm de holgura); el diámetro máximo lo
// define el lado con menor fondo (dueño). Ej.: 90 × 90 fondo 58 → Ø 59; 96 × 96 fondo 52,2 → Ø 82,6.
export function bandejaGiratoria(g) {
  const cx = g.xb, cz = g.fa, fMin = Math.min(g.fa, g.fb);
  const libre = Math.min(cx - (g.ana || g.T), g.L - (g.anb || g.T) - cz, cz - g.trA, g.W - g.trB - cx); // con sección, hasta su costado; atrás, hasta cada trasera
  return { cx, cz, r: Math.max(5, Math.floor(Math.min(g.hg - PASA_BANDEJA, libre - 1) * 10 + 1e-6) / 10) };
}
// Distancias del borde de la bandeja giratoria a las caras interiores (cm): laterales (costados) y traseras (cholguán)
export function holgurasBandeja(g, b = bandejaGiratoria(g)) {
  return { latA: b.cx - b.r - (g.ana || g.T), latB: g.L - (g.anb || g.T) - b.cz - b.r, trasA: b.cz - b.r - g.trA, trasB: g.W - g.trB - b.cx - b.r };
}
export function bandejaCarrusel(g) {
  const cx = g.xb + 3, cz = g.fa - 3;
  const r = Math.min(cz - g.trA, g.W - g.trB - cx, cx - g.T, g.L - g.T - cz) - 1;
  return { cx, cz, r: Math.max(5, Math.floor(r * 10) / 10) };
}

// Línea de aire vertical en el rincón (dueño, 2026-11-24): cada hoja llega hasta el rincón dejando una línea abierta de
// mínimo 3 mm. Si el ancho de la hoja no deja girar su canto trasero (la diagonal de la hoja, √(ancho² + espesor²), es
// más larga que su ancho), la línea crece lo necesario. Con hojas normales manda el mínimo (30 cm × 1,5 → 0,4 mm).
export function luzRincon(g) {
  const w = Math.max(g.xb - g.T, g.L - g.fa - g.T) - LUZ;
  return Math.max(LUZ, Math.ceil((Math.hypot(w, g.T) - w) * 100) / 100);
}

// 2a y 2b: distancia desde la cara de la otra hoja a la que debe ir el centro del tirador para que esa hoja, al abrir,
// no lo toque. La otra hoja (ancho w) gira desde su bisagra; su canto libre pasa a √(w² − d²) de la bisagra cuando está a
// d de la cara: tiene que pasar 1 cm por fuera del tirador (que sale «sale» cm). Más 1 cm por el grosor del tirador.
export function distanciaTirador(w, luz, sale) {
  const libre = w + luz - sale - 1; // hasta dónde puede llegar el canto sin tocar el tirador
  return Math.sqrt(Math.max(0, w * w - libre * libre)) + 1;
}

// Frentes cerrados según la solución. Cada uno: { lado: 'A'|'B', s0, s1 (lo que se dibuja, a lo largo de su lado),
// corte (largo de la pieza), y0, y1, clase, nombre, cantos, tir }. Lado A: s = x (desde el lateral 1 hasta el rincón).
// Lado B: s = z (desde el rincón hasta el lateral 2). Alto: desde el canto inferior de la base hasta 7 cm bajo la
// cubierta (1 cm sin ella), como un basal. tir = dónde va el tirador ('s0'/'s1' = cerca de ese extremo, 'medio'),
// y si va horizontal (cajones). Los tiradores siguen las reglas de todos los muebles del proyecto.
export function frentesEsquinero(m, g = geoEsquinero(m), top = null) {
  const { T, L, Z, H, fa, xb, sol, niveles: n, ld } = g, y1 = top ?? H - g.arriba, out = [], gR = luzRincon(g);
  // Pegado a un basal (agrupado en L): el frente se ve continuo, con 3 mm de luz contra la puerta del vecino (dueño, 2026-11-25).
  // Con anexo, la puerta lateral parte 3 mm después de la puerta del anexo.
  const iA = g.ana || g.bra ? g.ana + g.bra + LUZ : m.vecino_a ? LUZ : 0, iB = g.anb || g.brb ? g.anb + g.brb + LUZ : m.vecino_b ? LUZ : 0;
  const A = [iA, xb - T - gR], B = [fa + T + gR, L - iB]; // cada hoja llega al rincón con su línea de aire
  const c4 = { ancho: 2, alto: 2 };
  const hoja = (lado, [s0, s1], clase, nombre, tir, extra = {}, y0 = Z, ya = y1) => { if (s1 - s0 > 1) out.push({ lado, s0, s1, corte: s1 - s0, y0, y1: ya, clase, nombre, cantos: c4, tir, ...extra }); };
  const pisos = (fn) => { const h = (y1 - Z - (n - 1) * LUZ) / n; for (let i = 0; i < n; i++) fn(Z + i * (h + LUZ), Z + i * (h + LUZ) + h, i); };
  if (sol === '1') { // la puerta en L gira con las bandejas: 2 tiradores, en los bordes de afuera (lejos del rincón)
    // (dueño, 2026-11-25) al girar, la puerta entra al mueble: va bajo la barra delantera (7 cm, editable) y sobre la
    // base de 15 mm, entre los laterales, con 3 mm de aire arriba, abajo y a cada lado; si cambia la barra, la puerta
    // se ajusta sola. Vale para las 2 hojas.
    const yb = Z + T + LUZ, yt = H - g.sop - LUZ;
    // (dueño, 2026-11-25) las 2 hojas se juntan en el rincón sin línea de aire: se cortan a 45° (largo hasta la punta
    // larga del inglete, el canto del inglete sin tapacanto); en el modelo van de tope (la hoja 2 tapa el rincón)
    const c3 = { ancho: 2, alto: 1 };
    // en la punta, 5 mm de aire contra el costado (dueño, 2026-11-25): al girar, la puerta pasa a unos 4,7 mm de él
    const oA = g.ana ? g.ana - T : 0, oB = g.anb ? g.anb - T : 0; // con sección (dueño, 2026-11-28): la hoja parte en su costado
    // lo que sobra de un lado y no alcanza para una sección (puertas o cajones) queda como tapa fija
    if (g.restA > .5) hoja('A', [g.ana || 0, xb - g.hg - AIRE_GIRO], 'tapa', 'Tapa fija junto a la hoja del lado 1', null);
    if (g.restB > .5) hoja('B', [fa + g.hg + AIRE_GIRO, L - (g.anb || 0)], 'tapa', 'Tapa fija junto a la hoja del lado 2', null);
    hoja('A', [xb - g.hg, xb - T], 'puerta', 'Puerta en L, hoja del lado 1 (inglete a 45° en el rincón; va unida a las bandejas)', { en: 's0' }, { corte: g.hg, cantos: c3, tope: 's1' }, yb, yt);
    hoja('B', [fa, fa + g.hg], 'puerta', 'Puerta en L, hoja del lado 2 (inglete a 45° en el rincón; va unida a las bandejas)', { en: 's1' }, { corte: g.hg, cantos: c3, tope: 's0' }, yb, yt);
  }
  if (sol === '2a' || sol === '2b') { hoja('A', A, 'puerta', 'Puerta del lado 1', { en: 's1' }); hoja('B', B, 'puerta', 'Puerta del lado 2', { en: 's0' }); }
  if (sol === '2c') { // puerta doble plegable (dueño, 2026-11-29): un solo tirador, en la punta libre de la segunda hoja
    const primera = m.bisagra_en === 'b' ? 'B' : 'A', nom = (l) => `Puerta plegable, hoja del lado ${l === 'A' ? 1 : 2} (${l === primera ? 'va al mueble con bisagras de 165°' : 'unida a la otra en el rincón; lleva el tirador'})`;
    hoja('A', A, 'puerta', nom('A'), primera === 'A' ? null : { en: 's0' }); hoja('B', B, 'puerta', nom('B'), primera === 'B' ? null : { en: 's1' });
  }
  if (sol === '4') pisos((y0, ya, i) => { // cada fila gira en su eje del rincón: el tirador va en el extremo de afuera
    hoja('A', A, 'cajon', `Frente de cajón pivotante ${i + 1}, lado 1`, { en: 's0', horizontal: true }, {}, y0, ya);
    hoja('B', B, 'cajon', `Frente de cajón pivotante ${i + 1}, lado 2`, { en: 's1', horizontal: true }, {}, y0, ya);
  });
  if (sol === '3') { // frente en flecha: 2 piezas de parche, rectas a 90° (dueño, 2026-12-07): la del lado 1 topa contra la del 2
    // (dueño, 2026-11-25, con fotos reales) cada hoja del frente en flecha lleva su tirador (2 por cajón). El frente del
    // cajón llega hasta la división diagonal y la puerta lateral parte ahí, con 3 mm de luz (como cualquier frente).
    // Puertas laterales de 35 a 60 cm.
    const c3 = { ancho: 2, alto: 1 }; // el canto que se pega va sin tapacanto
    const a0 = xb - ld + LUZ / 2, b1 = fa + ld - LUZ / 2;          // frente del cajón: desde la división hasta el rincón
    pisos((y0, ya, i) => {
      hoja('A', [a0, xb - T], 'cajon', `Frente del cajón ${i + 1}, lado 1 (recto a 90°: topa contra el del lado 2)`, { en: 'medio', horizontal: true }, { corte: xb - T - a0, cantos: c3, cajon: i }, y0, ya);
      hoja('B', [fa, b1], 'cajon', `Frente del cajón ${i + 1}, lado 2 (recto a 90°)`, { en: 'medio', horizontal: true }, { corte: b1 - fa, cantos: c4, cajon: i }, y0, ya);
    });
    // sobre 60 cm la puerta lateral se divide en hojas iguales que abren desde el centro (dueño, 2026-11-26)
    const fijas = String(m.hojas_lateral) === '1' ? 1 : String(m.hojas_lateral) === '2' ? 2 : 0; // hojas elegidas en el panel (si no, automático)
    const lateral = (lado, s0, s1, nom, enUna) => {
      const u = m.union;
      if (u && u.lado.toUpperCase() === lado) { // compartimento compartido (union.js): una sola puerta, la lleva el dueño
        if (!u.dueno) return;
        const x0 = lado === 'A' ? -(+u.ext || 0) + PUERTA_DESDE : s0, x1 = lado === 'B' ? L + (+u.ext || 0) - PUERTA_DESDE : s1;
        const propia = lado === 'A' ? 's1' : 's0', ajena = lado === 'A' ? 's0' : 's1'; // extremo de la diagonal propia y de la otra
        const bis = m.union_bisagra === 'otro' ? ajena : propia;
        const pieza = (de, a, b, nombre) => hoja(lado, [de, a], 'puerta', nombre, { en: b === 's0' ? 's1' : 's0' }, { central: true, bisagra: b });
        if (String(m.union_hojas) === '2') { // 2 puertas iguales (dueño, 2026-11-29): cada una cuelga de la diagonal de su lado
          const xm = (x0 + x1) / 2;
          pieza(x0, xm, 's0', 'Puerta del compartimento compartido, hoja 1 de 2 (cuelga de su división diagonal, bisagras de 45°)');
          pieza(xm, x1, 's1', 'Puerta del compartimento compartido, hoja 2 de 2 (cuelga de su división diagonal, bisagras de 45°)');
        } else pieza(x0, x1, bis, 'Puerta del compartimento compartido (cuelga de una división diagonal, bisagras de 45°)');
        return;
      }
      const w = s1 - s0, n = fijas || Math.max(1, Math.ceil((w - .5) / 60)), h = w / n;
      for (let j = 0; j < n; j++) hoja(lado, [s0 + j * h, s0 + (j + 1) * h], 'puerta', n > 1 ? `${nom} (hoja ${j + 1} de ${n})` : nom, { en: n > 1 ? (j === 0 ? 's1' : 's0') : enUna });
    };
    lateral('A', iA, xb - ld - PUERTA_DESDE, 'Puerta del compartimento lateral, lado 1', 's1');
    lateral('B', fa + ld + PUERTA_DESDE, L - iB, 'Puerta del compartimento lateral, lado 2', 's0');
  }
  return out;
}

// Hojas que se pueden medir en el panel (2a y 2b: las 2 puertas; 3: las puertas laterales): ancho actual y el largo de
// lado que da un ancho pedido. El rincón queda fijo (el panel corre el mueble).
export function hojasEditables(m, g = geoEsquinero(m)) {
  const s = SOLUCIONES[g.sol]; if (!s?.hojas) return null;
  const fr = frentesEsquinero(m, g).filter((f) => f.clase === 'puerta'), A = fr.find((f) => f.lado === 'A'), Bf = fr.find((f) => f.lado === 'B');
  const extra = g.sol === '3' ? g.ld + PUERTA_DESDE : g.T + luzRincon(g); // lo que va entre el fondo del otro lado y la hoja
  const iA = g.ana ? g.ana + LUZ : m.vecino_a ? LUZ : 0, iB = g.anb ? g.anb + LUZ : m.vecino_b ? LUZ : 0; // luz contra la puerta del basal vecino (agrupado) o del anexo
  const nA = Math.max(1, fr.filter((f) => f.lado === 'A').length), nB = Math.max(1, fr.filter((f) => f.lado === 'B').length); // hojas de la puerta lateral
  if (s.hojasIguales) { // puerta giratoria: cada lado = fondo del otro lado + lateral + 5 mm de aire + la hoja (iguales)
    // la hoja no puede ser más larga que el fondo más corto − 1 cm: al girar, su punta tocaría la trasera
    const rango = [s.hojas[0], Math.min(s.hojas[1], Math.floor(Math.min(g.fa, g.fb) - 1))];
    const oA = g.ana ? g.ana - g.T : 0, oB = g.anb ? g.anb - g.T : 0; // con sección: el lado la suma
    return { rango, iguales: true, a: A ? A.corte : 0, b: Bf ? Bf.corte : 0, anchoPara: (v) => v + g.fb + g.T + AIRE_GIRO + oA, profundidadPara: (v) => v + g.fa + g.T + AIRE_GIRO + oB }; }
  return { rango: s.hojas, armado: { a: !!g.bra, b: !!g.brb }, union: g.sol === '3' ? m.union?.lado || '' : '', a: A ? A.corte : 0, b: Bf ? Bf.corte : 0, anchoPara: (v) => v * nA + g.fb + extra + iA, profundidadPara: (v) => v * nB + g.fa + extra + iB };
}

// Divisiones diagonales del space corner (tipo 3), como cualquier división: se dibujan en Planta y en 3D y van en los
// cortes de Imperial. Cada una: { a, b } = extremos de su cara hacia el pasillo, { cx, cz } = centro del tablero,
// largo y giro (ry) — todo en coordenadas locales del mueble, ya reflejado si el rincón va a la izquierda.
export function divisionesEsquinero(m, g = geoEsquinero(m)) {
  if (g.sol !== '3') return [];
  const k = cajonSpaceCorner(g), t = g.T / 2 / Math.SQRT2; // medio espesor hacia el compartimento
  const una = (p, q, s) => { // s = hacia dónde queda el compartimento (−1: lado 1; +1: lado 2)
    const cx = (p[0] + q[0]) / 2 + s * t, cz = (p[1] + q[1]) / 2 + s * t;
    return { a: [g.X(p[0]), p[1]], b: [g.X(q[0]), q[1]], cx: g.X(cx), cz, largo: Math.hypot(q[0] - p[0], q[1] - p[1]), ry: g.izq ? -45 : 45 };
  };
  return [
    una(k.pa, [k.pa[0] + (g.fa - g.trA), g.trA], -1),           // lado 1: desde el frente hasta la trasera del muro 1
    una(k.pb, [g.W - g.trB, k.pb[1] - (g.fb - g.trB)], 1),      // lado 2: desde el frente hasta la trasera del muro 2
  ];
}

// Repisas en trapecio rectángulo de los compartimentos laterales del space corner (dueño, 2026-11-25), con el rincón a
// la derecha: van del fondo hasta 1 cm del frente, con 1 mm de juego contra el lateral y contra la división diagonal.
// Cada una: { pts: [[x, z] × 4] (fondo y frente), corto, largo, prof }.
export function repisasTrapecio(g) {
  const { T, W, L, fa, fb, xb, ld } = g, d2 = T * Math.SQRT2, out = {};
  const cA = xb - ld + fa - d2, xDiv = (z) => cA - z;                      // cara de la división 1 hacia su compartimento: x + z = cA
  const u = g.m?.union?.lado; // compartimento compartido: sin costado en ese extremo, la repisa llega al encuentro
  // brazo partido en columnas: la repisa llega hasta la división que cierra la parte abierta al rincón
  const hasta = (l) => (g.m?.[`brazo_${l}`] ? +g.m[`brazo_${l}_hasta`] || 0 : 0), ha = hasta('a'), hb = hasta('b');
  const zf = fa - 1, xa = u === 'a' ? 0 : ha ? g.bra - ha + T / 2 + .1 : (g.ana || T) + .1; // con anexo, desde su costado
  const zA = g.trA; // cara de la trasera del lado 1
  if (xDiv(zf) - .1 - xa > 5) out.A = { pts: [[xa, zA], [xDiv(zA) - .1, zA], [xDiv(zf) - .1, zf], [xa, zf]], corto: xDiv(zf) - .1 - xa, largo: xDiv(zA) - .1 - xa, prof: zf - zA };
  const cB = xb + fa + ld + d2, zDiv = (x) => cB - x;                      // división 2: x + z = cB
  const xf = xb + 1, zl = u === 'b' ? L : hb ? L - g.brb + hb - T / 2 - .1 : L - (g.anb || T) - .1, xw = W - g.trB;
  if (zl - zDiv(xf) - .1 > 5) out.B = { pts: [[xw, zDiv(xw) + .1], [xw, zl], [xf, zl], [xf, zDiv(xf) + .1]], corto: zl - zDiv(xf) - .1, largo: zl - zDiv(xw) - .1, prof: xw - xf };
  return out;
}
// Un lado del space corner sin su costado (para unir compartimentos, union.js): lo que mide desde el frente del cajón
// hasta el encuentro (lat), la repisa en trapecio atrás y adelante, su fondo y el largo de sus soportes
export function ladoUnion(g, l) {
  const { T, W, L, fa, fb, xb, ld } = g, d2 = T * Math.SQRT2;
  if (l === 'a') { const cA = xb - ld + fa - d2; return { lat: xb - ld, atras: cA - g.trA, frente: cA - (fa - 1), prof: fa - 1 - g.trA, sopF: xb + T, sopA: W - (g.trB - CHOL) }; }
  const cB = xb + fa + ld + d2, xw = W - g.trB, xf = xb + 1;
  return { lat: L - (fa + ld), atras: L - (cB - xw), frente: L - (cB - xf), prof: xw - xf, sopF: L - fa + T, sopA: L - (g.trA - CHOL) };
}
// Placa para pedir las 2 repisas en trapecio juntas, intercaladas (una girada), con 1 cm entre ambas para la sierra
// (dueño, 2026-11-25). Si hay una sola, su rectángulo.
export function placaTrapecios(g, rt = repisasTrapecio(g)) {
  const { A, B } = rt;
  if (A && B) return { ancho: Math.max(A.corto + B.largo, A.largo + B.corto) + 1, prof: Math.max(A.prof, B.prof), n: 2 };
  const t = A || B; return t ? { ancho: t.largo, prof: t.prof, n: 1 } : null;
}

const HOLGURA_CORREDERA = 1.25; // por lado, la misma de todos los cajones
// Alto de la caja de cada cajón (igual en el 3D y en el despiece): sobre la base o desde el canto de abajo de su frente;
// termina 2 cm bajo el soporte (el de arriba) o bajo el canto de su frente (los demás)
export const cajaAlto = (g, fr, arriba) => { const piso = Math.max(fr.y0, g.Z + g.T), tope = (arriba ? g.H - SOPORTE : fr.y1) - 2; return { piso, alto: Math.max(6, tope - piso) }; };

// Cajón space corner (tipo 3) en planta, con el rincón a la derecha. El cajón sale en diagonal (45°) por un pasillo
// entre 2 divisiones diagonales que parten donde termina el frente de cada lado. Caja: frente en flecha (2 piezas a
// 45°), 2 laterales diagonales, 2 traseras en flecha (una por muro, juntas en la punta del rincón) y fondo.
export function cajonSpaceCorner(g) {
  const { T, W, fa, fb, xb, ld } = g, holgura = 2; // la punta queda 2 cm antes de los fondos, como un cajón normal
  const pa = [xb - ld, fa], pb = [xb, fa + ld];                 // donde parte cada división (en la línea del cuerpo)
  const zb = g.trA + holgura, xk = W - g.trB - holgura;            // traseras: a lo largo del muro 1 (z = zb) y del muro 2 (x = xk)
  const corre = (HOLGURA_CORREDERA + T / 2) * Math.SQRT2; // cada lateral va 1,25 cm adentro de su división (corredera)
  const latA = Math.SQRT2 * (fa - zb), latB = Math.SQRT2 * (fb - g.trB - holgura); // laterales (diagonal)
  const trasA = fb + ld - fa - corre, trasB = fa + ld - fb - corre;             // traseras en flecha
  const divA = Math.SQRT2 * (fa - g.trA), divB = Math.SQRT2 * (fb - g.trB); // divisiones diagonales hasta las traseras
  const fondo = [xk - pa[0] - corre, pb[1] - corre - zb];                        // rectángulo que contiene el fondo (se corta en el taller)
  return { pa, pb, la: [pa[0] + corre, pa[1]], lb: [pb[0], pb[1] - corre], zb, xk, latA, latB, trasA, trasB, divA, divB, fondo, pasillo: Math.SQRT2 * ld };
}

// Zócalo en L de 6 tablas de pino con los retiros de un zócalo normal (5 adelante, 4 + 0,3 atrás, 2 en los extremos).
// Retiros de los extremos del zócalo en L (dueño, 2026-11-28): 2 cm por defecto, editables en el panel (ej. a ras en la
// punta de una península).
export function extremosZocaloEsq(g, m = g.m || {}) {
  const ret = (v) => (v != null && v !== '' ? Math.max(0, +v || 0) : 2);
  return { ra: ret(m.zocalo_ext_a), rb: ret(m.zocalo_ext_b) };
}
// Dónde queda cada cara a la vista del zócalo (con el rincón a la derecha)
export function vistaZocaloEsq(g, m = g.m || {}) {
  const x = extremosZocaloEsq(g, m), fr = m.zocalo_retiro != null && m.zocalo_retiro !== '' ? +m.zocalo_retiro : 5;
  return { xa: x.ra, za: 4 + CHOL, xw: g.W - 4 - CHOL, zend: g.L - x.rb, zf: g.fa - fr, xf: g.xb + fr };
}
// { pino: 6 tablas con sus retiros, placas: melamina o cholguán en las caras elegidas (zocalo.js) }
export function zocaloEsquinero(g, e = PINO_E, m = {}) {
  return marcoZocaloL(m, vistaZocaloEsq(g, m), g.T, e, ['atrás', 'frente del lado 1', 'extremo del lado 2', 'extremo del lado 1', 'muro del lado 2', 'frente del lado 2']);
}

// Placa en L de una sola pieza (base, techo y repisa en L del 2a; dueño, 2026-12-10: no se ven como 2 placas). Se pide
// rectangular y se cala en el taller. Huella en medidas locales: brazo del lado 1 de z0 a fa y brazo del lado 2 desde xb
// hasta x1 y z1. Las caras de arriba y abajo van recortadas en L; los cantos, uno por lado de la figura.
function placaL(G, g, { x0, x1, xb, y0, y1, z0, fa, z1, tex, ref, soloArriba = false }) {
  const espejo = g.X(1) < g.X(0), der = espejo ? 'left' : 'right', izq = espejo ? 'right' : 'left';
  const caja = (a, b, c, d, caras, tx = tex) => G.box({ w: b - a, h: y1 - y0, d: d - c, x: g.X((a + b) / 2), y: (y0 + y1) / 2, z: (c + d) / 2, tex: tx, ref, caras });
  const X0 = Math.min(g.X(x0), g.X(x1)), w = x1 - x0, huella = [[x0, z0], [x1, z0], [x1, z1], [xb, z1], [xb, fa], [x0, fa]];
  const recortada = (cara, fw, fh) => {
    const base = (typeof tex === 'function' ? tex(cara, fw, fh) : tex) || {};
    return { ...base, clip: `polygon(${huella.map(([x, z]) => { const v = (z - z0) / (z1 - z0); return `${((g.X(x) - X0) / w * 100).toFixed(3)}% ${((cara === 'bottom' ? 1 - v : v) * 100).toFixed(3)}%`; }).join(', ')})` };
  };
  caja(x0, x1, z0, z1, soloArriba ? ['top'] : ['top', 'bottom'], recortada);
  if (soloArriba) return;
  caja(x0, x1, z0, z1, ['back', der]);
  caja(x0, x1, z0, fa, [izq]);
  caja(x0, xb, z0, fa, ['front']);
  caja(xb, x1, fa, z1, [izq, 'front']);
}

// Dibujo CSS 3D del esquinero cerrado (en la vista general solo se ven los frentes cerrados; el interior se verá en
// el acercamiento fijo 3/4). o = { M, ver, fab, propio, PINO }.
export function dibujarEsquinero(G, m, o) {
  const g = geoEsquinero(m), { T, W, L, H, Z, fa, xb } = g, id = m.id, { M, ver, fab, propio, PINO } = o;
  const B = (x0, x1, y0, y1, z0, z1, tex, ref) => G.box({ w: x1 - x0, h: y1 - y0, d: z1 - z0, x: g.X((x0 + x1) / 2), y: (y0 + y1) / 2, z: (z0 + z1) / 2, tex, ref });
  const MC = propio('cuerpo') || M.cuerpo;
  if (ver('zocalo') && Z > 0) {
    const zz = zocaloEsquinero(g, T, m), MZ = (pinturaZocalo(m) && propio('zocalo')) || (fab ? PINO : M.zocalo); // el pino: a la vista o pintado
    for (const t of zz.pino) B(t.x0, t.x1, 0, Z, t.z0, t.z1, MZ, `${id}|zocalo`);
    for (const p of zz.placas) B(p.x0, p.x1, 0, Z, p.z0, p.z1, o.deMaterial(p.v) || M.zocalo, `${id}|zocalo|${p.cara}`);
  }
  if (ver('cuerpo')) {
    // cada pieza con el material que se le soltó (dueño, 2026-11-28: el despiece ya lo cobraba, el dibujo lo ignoraba)
    const MP = propio('cuerpo|piso') || MC, MI = propio('cuerpo|izq') || MC, MD = propio('cuerpo|der') || MC, MT = propio('cuerpo|techo') || MC;
    // la melamina va sobre la base y por dentro de los laterales (dueño, 2026-12-10): base, techo y laterales llegan
    // hasta el muro; el cholguán va por detrás, así que de su lado parten 3 mm adelante
    const zr = g.melA ? 0 : CHOL, xr = g.melB ? 0 : CHOL;
    const enL = (y0, y1, tex, ref) => placaL(G, g, { x0: 0, x1: W - xr, xb, y0, y1, z0: zr, fa, z1: L, tex, ref });
    enL(Z, Z + T, MP, `${id}|cuerpo|piso`); // base en L, una sola pieza
    const yl = g.aereo ? H - T : H; // en el aéreo los laterales van entre la base y el techo
    const uA = m.union?.lado === 'a', uB = m.union?.lado === 'b'; // compartimento compartido: sin el costado del encuentro
    if (!uA) B(0, T, Z + T, yl, zr, fa, MI, `${id}|cuerpo|izq`); if (!uB) B(xb, W - xr, Z + T, yl, L - T, L, MD, `${id}|cuerpo|der`); // laterales
    if (g.aereo) enL(H - T, H, MT, `${id}|cuerpo|techo`); // techo en L
    // traseras: la de melamina del lado 1 llega al rincón y la del lado 2 topa contra ella; el cholguán de un lado se
    // apoya en la punta de la melamina del otro
    const MA = propio('cuerpo|fondo') || MC, MB = propio('cuerpo|fondo_b') || MC;
    const iA = uA ? 0 : T, iL = uB ? L : L - T; // hasta dónde llegan por dentro los soportes en cada punta
    if (g.melA) B(iA, W - xr, Z + T, yl, 0, T, MA, `${id}|cuerpo|fondo`); else B(0, W, Z, H, 0, CHOL, MA, `${id}|cuerpo|fondo`);
    if (g.melB) B(W - T, W, Z + T, yl, g.trA, iL, MB, `${id}|cuerpo|fondo_b`); else B(W - CHOL, W, Z, H, g.melA ? 0 : CHOL, L, MB, `${id}|cuerpo|fondo_b`);
    for (const d of divisionesEsquinero(m, g)) { // divisiones diagonales (space corner): un tablero girado 45°
      const gd = G.group({ x: d.cx, y: (Z + T + H) / 2, z: d.cz, ry: d.ry });
      gd.box({ w: d.largo, h: H - Z - T, d: T, x: 0, y: 0, z: 0, tex: propio('esq|div', 'cuerpo') || MC, ref: `${id}|esq|div` });
    }
    if (fab) { // soportes de 10 cm: delanteros de melamina y traseros de pino, unidos a 45° (se dibujan sin encimarse)
      const ys = g.aereo ? H - T : H; // en el aéreo, bajo el techo
      B(iA, xb, ys - g.sop, ys, fa - T, fa, propio('soporte') || MC, `${id}|soporte|frente`); B(xb, xb + T, ys - g.sop, ys, fa - T, iL, propio('soporte') || MC, `${id}|soporte|frente`);
      const pA = g.trA, pB = W - g.trB; // delante de cada trasera
      const MSa = propio('soporte_atras') || PINO, MSn = propio('soporte_anclaje') || PINO;
      B(iA, pB - PINO_E, ys - SOPORTE, ys, pA, pA + PINO_E, MSa, `${id}|soporte|atras`); B(pB - PINO_E, pB, ys - SOPORTE, ys, pA, iL, MSa, `${id}|soporte|atras`);
      if (g.aereo) { // aéreo: tercer soporte, atrás abajo (pino), para anclar al muro
        const y0 = Z + T; B(T, pB - PINO_E, y0, y0 + SOPORTE, pA, pA + PINO_E, MSn, `${id}|soporte|anclaje`); B(pB - PINO_E, pB, y0, y0 + SOPORTE, pA, L - T, MSn, `${id}|soporte|anclaje`);
      }
    }
  }
  if (o.interior && g.sol) { dibujarInterior(G, m, g, o, fab ? H - g.arriba : H); return; } // vista 3/4: interior y partes que se mueven (sin cubierta)
  if (ver('frentes')) {
    const top = fab ? H - g.arriba : H, fr = frentesEsquinero(m, g, top);
    fr.forEach((f, i) => {
      const tex = propio(`esq|${i}`, 'frentes') || M.frente, ref = `${id}|esq|${i}`, y0 = f.y0 + LUZ / 2, y1 = f.y1 - LUZ / 2;
      const l0 = f.tope === 's0' ? 0 : LUZ / 2, l1 = f.tope === 's1' ? 0 : LUZ / 2; // de tope en el rincón: sin luz
      if (f.lado === 'A') B(f.s0 + l0, f.s1 - l1, y0, y1, fa, fa + T, tex, ref);
      else B(xb - T, xb, y0, y1, f.s0 + l0, f.s1 - l1, tex, ref);
      dibujarTirador(G, m, g, o, fr, f, ref);
    });
  }
  if (ver('cubierta') && m.cubierta) { // cubierta en L: el lado A completo y el resto del lado B
    const tex = propio('cubierta') || M.cubiertaDe?.(m) || M.cubierta, u = vuelosEsquinero(m), f = fa + T + u.a;
    const xm = W + u.atrasB; // lo que sale por atrás del lado 2
    const ct = o.sin ? 3 : CT, xl = xb - T - u.b; // sinterizado (dueño, 2026-12-26): 3 cm y tira frontal que cuelga (regrueso) en los frentes de la L
    B(-u.finA, xm, H, H + ct, -u.atrasA, f, tex, `${id}|cubierta`); B(xl, xm, H, H + ct, f, L + u.finB, tex, `${id}|cubierta`);
    if (o.sin) {
      const baja = o.sin.reg - ct, gs = o.sin.g;
      if (baja > .05) { B(-u.finA, xl, H - baja, H, f - gs, f, tex, `${id}|cubierta`); B(xl, xl + gs, H - baja, H, f, L + u.finB, tex, `${id}|cubierta`); B(xl + gs, xm, H - baja, H, L + u.finB - gs, L + u.finB, tex, `${id}|cubierta`); }
    }
    // rebordes por canto (dueño, 2026-12-29): faldón bajo el canto elegido (mín. 4 cm, máx. 30); el regrueso del sinterizado ya cubre los frentes
    const gr2 = o.sin ? o.sin.g : 2, rb = (k) => { const v = +m.cubierta_reborde?.[k]; return v > 0 ? Math.min(30, Math.max(4, v)) : 0; };
    for (const [k, fr, x0, x1, z0, z1] of [['a', 1, -u.finA, xl, f - gr2, f], ['b', 1, xl, xl + gr2, f, L + u.finB], ['fin_b', 1, xl + gr2, xm, L + u.finB - gr2, L + u.finB], ['atras_a', 0, -u.finA, xm, -u.atrasA, -u.atrasA + gr2], ['atras_b', 0, xm - gr2, xm, -u.atrasA + gr2, L + u.finB], ['fin_a', 0, -u.finA, -u.finA + gr2, -u.atrasA + gr2, f - gr2]]) {
      const r = rb(k), baja = r - ct; if (!r || baja <= .05 || (fr && o.sin && o.sin.reg >= r)) continue;
      if (k === 'fin_b' && !puntaLibre(m, 'b') || k === 'fin_a' && !puntaLibre(m, 'a')) continue;
      B(x0, x1, H - baja, H, z0, z1, tex, `${id}|cubierta`);
    }
    if (o.respaldo) { // respaldo (dueño, 2026-12-26): una tira contra cada muro de la L; se juntan en el rincón y siguen con el de los vecinos
      const { al, g: gr } = o.respaldo;
      if (!o.respaldo.sinA) B(-u.finA, xm, H + ct, H + ct + al, -u.atrasA, -u.atrasA + gr, tex, `${id}|cubierta`);
      if (!o.respaldo.sinB) B(xm - gr, xm, H + ct, H + ct + al, -u.atrasA + gr, L + u.finB, tex, `${id}|cubierta`); // se puede quitar una tira sola (dueño, 2026-12-29)
    }
  }
}

// Tirador de una hoja o frente de cajón. G puede ser el grupo que se mueve con ella: `de` es el origen de ese grupo
function dibujarTirador(G, m, g, o, fr, f, ref, de = { x: 0, y: 0, z: 0 }) {
  const { T, fa, xb } = g, espec = (m.tiradores || []).find((t) => t?.esq); // modelo y color (del proyecto o del cliente)
  const def = o.ver('tiradores') && espec && o.tiradorDef?.(espec.modelo);
  if (!def || !f.tir) return;
  const y0 = f.y0 + LUZ / 2, y1 = f.y1 - LUZ / 2, largo = def.largo || 10;
  let mg = f.tir.horizontal ? largo / 2 + 4 : 3.5;
  // 2a y 2b (dueño, 2026-11-25): el tirador de cada hoja va donde la otra hoja, al abrir, no lo toca
  if ((g.sol === '2a' || g.sol === '2b') && f.clase === 'puerta') {
    const otra = fr.find((x) => x.clase === 'puerta' && x.lado !== f.lado), sale = Math.max(...def.piezas.map((p) => (+p.z || 0) + (+p.d || 0) / 2));
    if (otra) mg = Math.max(mg, distanciaTirador(otra.corte, luzRincon(g), sale) - luzRincon(g));
  }
  const sT = f.tir.en === 'medio' ? (f.s0 + f.s1) / 2 : f.tir.en === 's0' ? f.s0 + mg : f.s1 - mg;
  // aéreo (dueño, 2026-11-25): el tirador va en la esquina inferior de la puerta (solo en el modelo; en el taller se ajusta)
  const yT = f.tir.horizontal ? y1 - Math.min(5, (y1 - y0) / 3) : g.aereo ? Math.min(y1 - largo / 2 - 2, y0 + largo / 2 + 4) : Math.max(y0 + largo / 2 + 2, y1 - largo / 2 - 4);
  const rz = f.tir.horizontal || espec.modelo?.startsWith?.('boton') ? 0 : 90;
  const en = (x, z, extra) => G.group({ x: x - de.x, y: yT - de.y, z: z - de.z, rz, ...extra });
  const gt = f.lado === 'A' ? en(g.X(sT), fa + T) : en(g.X(xb - T), sT, { ry: g.izq ? 90 : -90 });
  const piezas = espec.modelo === 'perfil' ? def.piezas.map((p) => ({ ...p, w: (f.s1 - f.s0) * .96 })) : def.piezas;
  for (const p of piezas) gt.box({ ...p, tex: { bg: o.colorTirador?.(espec.color) || '#151312' }, ref });
}

// ----- vista fija 3/4 del interior (dueño, 2026-11-22/25) -----
// Solo en el acercamiento 3/4 se dibuja lo de adentro. Cada parte que se mueve va en un grupo con su posición cerrada
// y abierta (data-esq-anim, data-cerrado, data-abierto): el editor cambia el transform y la transición CSS la anima,
// sin volver a dibujar la escena. Puerta giratoria: gira 180° lento (la bandeja muestra su borde redondo, sin el corte);
// puertas: abren lo que da su bisagra (165° en 2a y 2b, semicurva en el space corner); cajones: salen lo que mide su corredera (en diagonal el space corner) o giran 80° en su eje (pivotantes).
export function partesInterior(m, g = geoEsquinero(m)) { // botones del panel: [{ key, nombre }]
  const fr = frentesEsquinero(m, g), out = [];
  if (g.sol === '1') out.push({ key: 'auto', nombre: 'Girar solo' }, { key: 'vueltaA', nombre: 'Una vuelta (hoja 1)' }, { key: 'vueltaB', nombre: 'Una vuelta (hoja 2)' }, { key: 'giro', nombre: 'Dejar girada (180°)' });
  if (g.sol === '2a' || g.sol === '2b') out.push({ key: 'pA', nombre: 'Puerta del lado 1' }, { key: 'pB', nombre: 'Puerta del lado 2' });
  if (g.sol === '2c') out.push({ key: 'pl', nombre: 'Puerta plegable' });
  if (g.sol === '3') {
    for (let i = 0; i < g.niveles; i++) out.push({ key: `c${i}`, nombre: `Cajón ${i + 1}` });
    for (const [l, k, n] of [['A', 'pA', 1], ['B', 'pB', 2]]) {
      const p = fr.find((f) => f.clase === 'puerta' && f.lado === l);
      if (p) out.push({ key: k, nombre: p.central ? 'Puerta central' : `Puerta lateral, lado ${n}` });
      else if (m.union && !m.union.dueno && m.union.lado === l.toLowerCase()) out.push({ key: k, nombre: 'Puerta central' }); // la dibuja el otro, se abre desde los dos
    }
  }
  if (g.sol === '4') for (let i = 0; i < g.niveles; i++) out.push({ key: `cA${i}`, nombre: `Cajón ${i + 1}, lado 1` }, { key: `cB${i}`, nombre: `Cajón ${i + 1}, lado 2` });
  return out;
}
// Polígono de recorte (clip-path) de un sector de círculo en la cara de arriba de una caja cuadrada: ángulos en grados
// de pantalla (0 = +x, 90 = +z hacia el frente), de t0 a t1.
const sector = (t0, t1, espejo) => {
  const pts = ['50% 50%'];
  for (let t = t0; t <= t1 + .01; t += 7.5) { const a = (espejo ? 180 - t : t) * Math.PI / 180; pts.push(`${(50 + 50 * Math.cos(a)).toFixed(2)}% ${(50 + 50 * Math.sin(a)).toFixed(2)}%`); }
  return `polygon(${pts.join(',')})`;
};
// Animaciones de la puerta giratoria, compartidas por el editor y el portal: girar sola en círculo (14 s por vuelta)
// y una vuelta completa hacia el lado de la otra hoja (la de la derecha hacia la izquierda y al revés).
export function animarGiro(rig, on) {
  const g = rig.querySelector('[data-esq-anim="giro"]'); if (!g) return;
  g.getAnimations().forEach((a) => a.cancel());
  if (!on) return;
  const paso = (deg) => ({ transform: g.dataset.cerrado.replace(/rotateY\([^)]*\)/, `rotateY(${deg}deg)`) });
  g.animate([paso(0), paso(360)], { duration: 14000, iterations: Infinity, easing: 'linear' });
}
export function vueltaGiro(rig, hoja, izq) {
  const g = rig.querySelector('[data-esq-anim="giro"]'); if (!g) return;
  g.getAnimations().forEach((a) => a.cancel()); g.style.transform = g.dataset.cerrado;
  const s = (hoja === 'B' ? -1 : 1) * (izq ? -1 : 1), paso = (deg) => ({ transform: g.dataset.cerrado.replace(/rotateY\([^)]*\)/, `rotateY(${deg}deg)`) });
  g.animate([paso(0), paso(360 * s)], { duration: 7000, iterations: 1, easing: 'ease-in-out' });
}

// Bandeja de la puerta giratoria: el círculo menos el rincón que queda por delante de las hojas. kx, kz = caras
// interiores de las hojas 2 y 1 respecto del eje (con el rincón a la derecha). Polígono en % de la cara cuadrada.
function bandejaRecortada(r, kx, kz, espejo) {
  const P = (x, z) => `${(50 + 50 * (espejo ? -x : x) / r).toFixed(2)}% ${(50 + 50 * z / r).toFixed(2)}%`;
  if (Math.abs(kx) >= r || Math.abs(kz) >= r) return sector(-180, 90, espejo);
  const x1 = -Math.sqrt(r * r - kz * kz), z2 = Math.sqrt(r * r - kx * kx); // donde el borde toca la hoja 1 y la hoja 2
  let a1 = Math.atan2(kz, x1) * 180 / Math.PI, a2 = Math.atan2(z2, kx) * 180 / Math.PI;
  if (a2 <= a1) a2 += 360;
  const pts = [P(kx, kz), P(x1, kz)];
  for (let t = a1 + 6; t < a2; t += 6) pts.push(P(r * Math.cos(t * Math.PI / 180), r * Math.sin(t * Math.PI / 180)));
  pts.push(P(kx, z2));
  return `polygon(${pts.join(',')})`;
}
// Alturas de las repisas en L del 2a: repartidas parejo entre la base y la barra (dueño, 2026-11-25: la cantidad se
// cambia en el panel; la altura queda regulable en el taller)
export const repisasL = (m) => Math.max(0, Math.min(4, Math.round(m.repisas_l ?? 1)));
// Space corner (dueño, 2026-11-26): repisas de cada compartimento en trapecio (0 a 4; 1 por defecto)
export const repisasTrap = (m) => Math.max(0, Math.min(4, Math.round(m.repisas_trap ?? 1)));
// Alto útil para repisas en los lados pedidos: en un brazo armado, solo lo que queda abierto al rincón (null = no cabe)
export function ventana(g, lados) {
  let y0 = g.Z + g.T, y1 = g.yTop;
  for (const l of lados) { const v = g.m?.[`brazo_${l}`] ? g.m[`brazo_${l}_libre`] : null; if (!v) continue; if (!v.length) return null; y0 = Math.max(y0, v[0]); y1 = Math.min(y1, v[1]); }
  return y1 - y0 >= 8 ? [y0, y1] : null;
}
export function nivelesL(g, n = repisasL(g.m || {})) {
  const v = ventana(g, ['a', 'b']); if (!v) return [];
  const [y0, y1] = v;
  return Array.from({ length: n }, (_, i) => y0 + (y1 - y0) * (i + 1) / (n + 1));
}
function dibujarInterior(G, m, g, o, top) {
  const { T, W, L, H, Z, fa, xb, izq, sol } = g, id = m.id, { M, propio } = o, MC = propio('esq|repisa', 'cuerpo') || M.cuerpo; // interior: repisas y bandejas (su material propio, si se le soltó uno)
  const abiertos = o.interior.abiertos || [], sx = izq ? -1 : 1; // sx: las x locales se reflejan con el rincón a la izquierda
  const esta = (k) => abiertos.includes(k) || abiertos.includes('*');
  const tf = (p) => `translate3d(${p.x}em, ${-p.y}em, ${p.z}em) rotateY(${p.ry || 0}deg) rotateZ(0deg)`;
  const anim = (key, base, abierto, dur) => { // grupo que se mueve entre cerrado y abierto
    // Compartimento compartido (dueño, 2026-12-07: los 2 space corner funcionan igual): al mirar uno, del otro solo se
    // mueve la puerta que los une, con la clave del lado propio; sus cajones y puertas se quedan cerrados.
    let de = id; const so = o.interior.socio;
    if (so) {
      if (key !== `p${String(m.union?.lado).toUpperCase()}`) return G.group({ x: base.x, y: base.y, z: base.z, ry: base.ry || 0 });
      key = `p${String(so.lado).toUpperCase()}`; de = so.id;
    }
    const p = esta(key) ? abierto : base, gr = G.group({ x: p.x, y: p.y, z: p.z, ry: p.ry || 0 });
    Object.assign(gr.el.dataset, { esqAnim: key, esqMod: de, cerrado: tf(base), abierto: tf(abierto) });
    gr.el.style.transition = `transform ${dur}s ease-in-out`;
    return gr;
  };
  const caja = (gr, x0, x1, y0, y1, z0, z1, tex, ref, extra = {}) => gr.box({ w: Math.abs(x1 - x0), h: y1 - y0, d: z1 - z0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, tex, ref, ...extra });
  const fr = frentesEsquinero(m, g, top), MF = (i) => propio(`esq|${i}`, 'frentes') || M.frente, ref = (k) => `${id}|esq34|${k}`;
  const est = (x0, x1, y0, y1, z0, z1, tex = MC) => G.box({ w: x1 - x0, h: y1 - y0, d: z1 - z0, x: g.X((x0 + x1) / 2), y: (y0 + y1) / 2, z: (z0 + z1) / 2, tex, ref: `${id}|esq|int` });
  // hoja con bisagra en su extremo de afuera (2a, 2b y puertas laterales del 3): abre casi hasta tocar la puerta del
  // mueble vecino. Abre lo que da su bisagra: 165° en 2a y 2b; en el space corner, semicurvas, las que van al corte
  const ABRE = sol === '3' ? APERTURA.semicurva : APERTURA.g165;
  const puerta = (f, i, key) => {
    const y0 = f.y0 + .15, y1 = f.y1 - .15;
    // puerta compartida colgada del otro extremo (bisagra en la otra diagonal)
    if (f.central && f.bisagra === (f.lado === 'A' ? 's1' : 's0')) {
      const w = f.s1 - f.s0 - .3;
      if (f.lado === 'A') { const b = { x: g.X(f.s1), y: 0, z: fa + T }, gr = anim(key, b, { ...b, ry: APERTURA.diagonal * sx }, 1.1); caja(gr, 0, -sx * w, y0, y1, -T, 0, MF(i), ref(key)); dibujarTirador(gr, m, g, o, fr, f, ref(key), b); }
      else { const b = { x: g.X(xb - T), y: 0, z: f.s0 }, gr = anim(key, b, { ...b, ry: -APERTURA.diagonal * sx }, 1.1); gr.box({ w: T, h: y1 - y0, d: w, x: sx * T / 2, y: (y0 + y1) / 2, z: w / 2, tex: MF(i), ref: ref(key) }); dibujarTirador(gr, m, g, o, fr, f, ref(key), b); }
      return;
    }
    const abre = f.central ? APERTURA.diagonal : ABRE; // en una diagonal no se abre tanto como en un costado
    if (f.lado === 'A') { // bisagra en s0 (lado del lateral 1), cara de afuera en z = fa + T
      const b = { x: g.X(f.s0), y: 0, z: fa + T }, gr = anim(key, b, { ...b, ry: -abre * sx }, 1.1);
      caja(gr, 0, sx * (f.s1 - f.s0 - .3), y0, y1, -T, 0, MF(i), ref(key)); dibujarTirador(gr, m, g, o, fr, f, ref(key), b);
    } else { // bisagra en s1 (lado del lateral 2), cara de afuera en x = xb − T
      const b = { x: g.X(xb - T), y: 0, z: f.s1 }, gr = anim(key, b, { ...b, ry: abre * sx }, 1.1);
      gr.box({ w: T, h: y1 - y0, d: f.s1 - f.s0 - .3, x: sx * T / 2, y: (y0 + y1) / 2, z: -(f.s1 - f.s0 - .3) / 2, tex: MF(i), ref: ref(key) }); dibujarTirador(gr, m, g, o, fr, f, ref(key), b);
    }
  };
  // puerta doble plegable: la primera hoja gira en el costado y la segunda, unida a ella en el rincón, se dobla encima
  const plegable = () => {
    const iA = fr.findIndex((f) => f.lado === 'A'), iB = fr.findIndex((f) => f.lado === 'B'), a = fr[iA], b = fr[iB]; if (!a || !b) return;
    const y0 = a.y0 + .15, y1 = a.y1 - .15, enB = g.m?.bisagra_en === 'b', R = ref('pl'), z = fa + T;
    const hija = (padre, base, abierto) => { // grupo dentro de otro: se mueve con él y además se dobla
      const p = esta('pl') ? abierto : base, gr = padre.group({ x: p.x, y: p.y, z: p.z, ry: p.ry || 0 });
      Object.assign(gr.el.dataset, { esqAnim: 'pl', esqMod: id, cerrado: tf(base), abierto: tf(abierto) }); gr.el.style.transition = 'transform 1.3s ease-in-out';
      return gr;
    };
    const tabla = (gr, x0, x1, z0, z1, i) => gr.box({ w: Math.abs(x1 - x0), h: y1 - y0, d: z1 - z0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, tex: MF(i), ref: R });
    if (!enB) { // abre desde el lado 1
      const gr = anim('pl', { x: g.X(a.s0), y: 0, z }, { x: g.X(a.s0), y: 0, z, ry: -100 * sx }, 1.3), union = sx * (xb - T - a.s0);
      tabla(gr, 0, sx * (a.s1 - a.s0), -T, 0, iA);
      const gb = hija(gr, { x: union, y: 0, z: 0 }, { x: union, y: 0, z: 0, ry: -88 * sx });
      tabla(gb, 0, sx * T, b.s0 - z, b.s1 - z - .3, iB); dibujarTirador(gb, m, g, o, fr, b, R, { x: g.X(a.s0) + union, y: 0, z });
    } else { // abre desde el lado 2
      const gr = anim('pl', { x: g.X(xb - T), y: 0, z: b.s1 }, { x: g.X(xb - T), y: 0, z: b.s1, ry: 100 * sx }, 1.3), union = z - b.s1;
      tabla(gr, 0, sx * T, -(b.s1 - b.s0), 0, iB);
      const ga = hija(gr, { x: 0, y: 0, z: union }, { x: 0, y: 0, z: union, ry: 88 * sx });
      tabla(ga, sx * (a.s0 - (xb - T) + .3), sx * (a.s1 - (xb - T)), -T, 0, iA); dibujarTirador(ga, m, g, o, fr, a, R, { x: g.X(xb - T), y: 0, z: b.s1 + union });
    }
  };
  const yIn = Z + T, yTop = g.yTop; // interior útil: sobre la base y bajo la barra (en el aéreo, bajo el techo)
  if (sol === '1') { // puerta en L unida a 2 bandejas de ¾ de círculo, gira 180° sobre el eje centrado
    const b = bandejaGiratoria(g), cx = g.X(b.cx), d = 2 * b.r;
    const gr = anim('giro', { x: cx, y: 0, z: b.cz }, { x: cx, y: 0, z: b.cz, ry: 180 }, 2.6);
    // la bandeja llega justo hasta la cara interior de las 2 hojas (la puerta va fija a ella, sin espacio entre ambas)
    const clip = bandejaRecortada(b.r, xb - b.cx, fa - b.cz, izq);
    // contorno negro (dueño, 2026-11-25): una cara oscura 4 mm más grande justo debajo dibuja el borde y da profundidad (1 cara más por bandeja)
    const e = .4, borde = bandejaRecortada(b.r + e, xb - b.cx - e, fa - b.cz + e, izq);
    for (const y of [yIn + 2, (yIn + yTop) / 2]) {
      gr.box({ w: d + 2 * e, h: 1.5, d: d + 2 * e, x: 0, y: y - .15, z: 0, tex: { bg: '#141210', clip: borde }, ref: ref('giro'), caras: ['top'] });
      gr.box({ w: d, h: 1.5, d, x: 0, y, z: 0, tex: { bg: (propio('esq|bandeja') || MC).bg, clip }, ref: `${ref('giro')}|bandeja`, caras: ['top'] });
    }
    fr.forEach((f, i) => { // cada hoja con su ref: el clic en una la hace dar la vuelta hacia el otro lado
      if (f.clase === 'tapa') { const y0 = f.y0 + .15, y1 = f.y1 - .15; // quieta: no gira
        if (f.lado === 'A') est(f.s0, f.s1, y0, y1, fa, fa + T, MF(i)); else est(xb - T, xb, y0, y1, f.s0, f.s1, MF(i)); return; }
      if (f.lado === 'A') caja(gr, g.X(f.s0 + .15) - cx, g.X(f.s1) - cx, f.y0 + .15, f.y1 - .15, fa - b.cz, fa + T - b.cz, MF(i), `${ref('giro')}|A`);
      else caja(gr, g.X(xb - T) - cx, g.X(xb) - cx, f.y0 + .15, f.y1 - .15, f.s0 - b.cz, f.s1 - .15 - b.cz, MF(i), `${ref('giro')}|B`);
      dibujarTirador(gr, m, g, o, fr, f, `${ref('giro')}|${f.lado}`, { x: cx, y: 0, z: b.cz });
    });
  }
  if (sol === '2a' || sol === '2b' || sol === '2c') {
    if (sol === '2c') plegable(); else fr.forEach((f, i) => puerta(f, i, f.lado === 'A' ? 'pA' : 'pB'));
    // contorno negro (dueño, 2026-11-25): bajo cada repisa, su cara de arriba en oscuro y 4 mm más salida en los cantos
    // que se ven (el frente de cada lado), para que se note la profundidad
    const e = .4, NEGRO = { bg: '#141210' }, plano = (x0, x1, y, z0, z1, tex) => G.box({ w: x1 - x0, h: .1, d: z1 - z0, x: g.X((x0 + x1) / 2), y, z: (z0 + z1) / 2, tex, ref: `${id}|esq|int`, caras: ['top'] });
    const repisa = (x0, x1, y, z0, z1, fx, fz) => { // fx / fz: cuánto sale el contorno en x (hacia el rincón) y en z (hacia adelante)
      plano(x0 - fx, x1, y + T / 2 - .2, z0, z1 + fz, NEGRO); est(x0, x1, y - T / 2, y + T / 2, z0, z1);
    };
    if (sol !== '2b') { // repisas fijas en L, repartidas parejo en el alto (se agregan o se quitan en el panel)
      const x0 = g.ana || T, x1 = W - g.trB, z0 = g.trA, z1 = L - (g.anb || T), ref = `${id}|esq|int`;
      for (const y of nivelesL(g)) {
        placaL(G, g, { x0, x1, xb: xb - e, y0: y + T / 2 - .25, y1: y + T / 2 - .15, z0, fa: fa - .3 + e, z1, tex: NEGRO, ref, soloArriba: true });
        placaL(G, g, { x0, x1, xb, y0: y - T / 2, y1: y + T / 2, z0, fa: fa - .3, z1, tex: MC, ref });
      }
    } else {
      const va = ventana(g, ['a']), vb = ventana(g, ['b']);
      if (va) repisa(g.ana || T, W - g.trB, va[0] + (va[1] - va[0]) / 3, g.trA, fa - .3, 0, e);
      if (vb) repisa(xb, W - g.trB, vb[0] + 2 * (vb[1] - vb[0]) / 3, g.trA, L - (g.anb || T), e, 0);
    }
  }
  if (sol === '3') {
    const k = cajonSpaceCorner(g), sale = correderaSpaceCorner(k), dx = -sale / Math.SQRT2 * sx, dz = sale / Math.SQRT2; // sale en diagonal hacia la habitación
    fr.filter((f) => f.clase === 'puerta').forEach((f) => puerta(f, fr.indexOf(f), f.lado === 'A' ? 'pA' : 'pB'));
    // cara plana con forma de polígono (puntos [x, z] con el rincón a la derecha), recortada sobre su rectángulo
    const placa = (gr, pts, y, tex, ref2) => {
      const P = pts.map(([x, z]) => [g.X(x), z]), xs = P.map((q) => q[0]), zs = P.map((q) => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = x1 - x0 || 1, d = z1 - z0 || 1;
      const clip = `polygon(${P.map(([x, z]) => `${((x - x0) / w * 100).toFixed(2)}% ${((z - z0) / d * 100).toFixed(2)}%`).join(',')})`;
      gr.box({ w, h: .1, d, x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, tex: { bg: tex.bg, clip }, ref: ref2, caras: ['top'] });
    };
    const NEG = { bg: '#141210' }, e = .4;
    const rt = repisasTrapecio(g); // repisas en trapecio de los compartimentos (repartidas parejo), con contorno negro en los cantos que se ven
    // el lado de un compartimento compartido lleva las repisas del dueño (una sola pieza: cada uno dibuja su mitad)
    const nDe = (l) => (m.union && !m.union.dueno && m.union.lado === l ? +m.union.repisas || 0 : repisasTrap(m)), nA = nDe('a'), nB = nDe('b');
    const va = ventana(g, ['a']), vb = ventana(g, ['b']);
    for (let i = 1; va && i <= nA; i++) {
      const ym = va[0] + ((va[1] - va[0]) * i) / (nA + 1);
      if (rt.A) { const [a, b, c, d] = rt.A.pts; placa(G, [a, [b[0] + e, b[1]], [c[0] + e, c[1] + e], [d[0], d[1] + e]], ym + T / 2 - .15, NEG, `${id}|esq|int`); placa(G, rt.A.pts, ym + T / 2, MC, `${id}|esq|int`); }
    }
    for (let i = 1; vb && i <= nB; i++) {
      const ym = vb[0] + ((vb[1] - vb[0]) * i) / (nB + 1);
      if (rt.B) { const [a, b, c, d] = rt.B.pts; placa(G, [[a[0], a[1] - e], b, [c[0] - e, c[1]], [d[0] - e, d[1] - e]], ym + T / 2 - .15, NEG, `${id}|esq|int`); placa(G, rt.B.pts, ym + T / 2, MC, `${id}|esq|int`); }
    }
    for (let i = 0; i < g.niveles; i++) {
      const fA = fr.find((f) => f.cajon === i && f.lado === 'A'), fB = fr.find((f) => f.cajon === i && f.lado === 'B'); if (!fA || !fB) continue;
      const key = `c${i}`, gr = anim(key, { x: 0, y: 0, z: 0 }, { x: dx, y: 0, z: dz }, .9);
      const y0 = fA.y0 + .15, y1 = fA.y1 - .15, cj = cajaAlto(g, fA, i === g.niveles - 1), yb = cj.piso, ac = cj.alto;
      caja(gr, g.X(fA.s0 + .15), g.X(fA.s1), y0, y1, fa, fa + T, MF(fr.indexOf(fA)), ref(key));
      caja(gr, g.X(xb - T), g.X(xb), y0, y1, fB.s0, fB.s1 - .15, MF(fr.indexOf(fB)), ref(key));
      dibujarTirador(gr, m, g, o, fr, fA, ref(key)); dibujarTirador(gr, m, g, o, fr, fB, ref(key));
      // caja: laterales en diagonal y traseras en flecha
      for (const [p, largo] of [[k.la, k.latA], [k.lb, k.latB]]) {
        const gl = gr.group({ x: g.X(p[0] + largo / 2 / Math.SQRT2), y: 0, z: p[1] - largo / 2 / Math.SQRT2, ry: 45 * sx });
        gl.box({ w: largo, h: ac, d: T, x: 0, y: yb + ac / 2, z: 0, tex: MC, ref: ref(key) });
      }
      caja(gr, g.X(k.la[0] + k.latA / Math.SQRT2), g.X(k.xk), yb, yb + ac - .8, k.zb, k.zb + T, MC, ref(key));
      caja(gr, g.X(k.xk - T), g.X(k.xk), yb, yb + ac - .8, k.zb, k.lb[1] - k.latB / Math.SQRT2, MC, ref(key));
      // fondo de la caja (cholguán, con la forma en flecha) y contorno negro en el canto de arriba de la caja y los frentes
      const zA = k.la[0] + fa - k.zb, zB = k.lb[1] - (k.xk - xb);
      placa(gr, [[xb, fa], [k.la[0], fa], [zA, k.zb], [k.xk, k.zb], [k.xk, zB], [xb, k.lb[1]]], yb + .2, { bg: '#e2ddd3' }, ref(key));
      const linea = (x0, x1, z0, z1, y) => caja(gr, g.X(x0), g.X(x1), y, y + .1, z0, z1, NEG, ref(key), { caras: ['top'] });
      linea(fA.s0 + .15, fA.s1, fa + T / 2 - .2, fa + T / 2 + .2, y1);                       // canto de arriba del frente, lado 1
      linea(xb - T / 2 - .2, xb - T / 2 + .2, fB.s0, fB.s1 - .15, y1);                       // frente, lado 2
      linea(k.la[0] + k.latA / Math.SQRT2, k.xk, k.zb + T / 2 - .2, k.zb + T / 2 + .2, yb + ac - .8); // traseras en flecha
      linea(k.xk - T / 2 - .2, k.xk - T / 2 + .2, k.zb, zB, yb + ac - .8);
      for (const [p, largo] of [[k.la, k.latA], [k.lb, k.latB]]) { // laterales en diagonal
        const gl = gr.group({ x: g.X(p[0] + largo / 2 / Math.SQRT2), y: 0, z: p[1] - largo / 2 / Math.SQRT2, ry: 45 * sx });
        gl.box({ w: largo, h: .1, d: .4, x: 0, y: yb + ac + .05, z: 0, tex: NEG, ref: ref(key), caras: ['top'] });
      }
    }
  }
  if (sol === '4') { // 2 filas de cajones en tajada, cada fila gira 80° en su eje del rincón
    const b = bandejaCarrusel(g), cx = g.X(b.cx), d = 2 * b.r;
    fr.forEach((f, i) => {
      const lado = f.lado, n = Math.floor(i / 2), key = `c${lado}${n}`;
      const gr = anim(key, { x: cx, y: 0, z: b.cz }, { x: cx, y: 0, z: b.cz, ry: (lado === 'A' ? 80 : -80) * sx }, 1.1);
      const y0 = f.y0 + .15, y1 = f.y1 - .15;
      const tajada = lado === 'A' ? sector(180, 315, izq) : sector(-45, 90, izq), e = .4; // contorno negro: la misma tajada 4 mm más grande, justo debajo
      gr.box({ w: d + 2 * e, h: 1.5, d: d + 2 * e, x: 0, y: y0 + .85, z: 0, tex: { bg: '#141210', clip: tajada }, ref: ref(key), caras: ['top'] });
      gr.box({ w: d, h: 1.5, d, x: 0, y: y0 + 1, z: 0, tex: { bg: MC.bg, clip: tajada }, ref: ref(key), caras: ['top'] });
      if (lado === 'A') caja(gr, g.X(f.s0 + .15) - cx, g.X(f.s1 - .15) - cx, y0, y1, fa - b.cz, fa + T - b.cz, MF(i), ref(key));
      else caja(gr, g.X(xb - T) - cx, g.X(xb) - cx, y0, y1, f.s0 + .15 - b.cz, f.s1 - .15 - b.cz, MF(i), ref(key));
    });
  }
}

// Despiece del esquinero. ctx = { add, pino, herrajes, mat, cuerpoDef, frente, BLANCA }: las mismas funciones del despiece.
// Devuelve la ficha del esquinero para el Worker: { m, solucion, factor, platos, retenes, barra_cm, confirmar }.
export function despieceEsquinero(m, ctx) {
  const g = geoEsquinero(m), { T, W, L, H, Z, fa, fb, xb, sol, melA, melB, trA, trB } = g, { add, pino, herrajes, mat, cuerpoDef, frente, BLANCA, colorCholguan } = ctx;
  const bkA = melA ? 0 : CHOL, bkB = melB ? 0 : CHOL; // solo el cholguán va por detrás de la base y los laterales
  const bW = Math.round((W - bkB) * 10) / 10, bL = Math.round((L - bkA) * 10) / 10; // la base llega hasta el muro (menos el cholguán)
  const r1 = (v) => Math.round(v * 10) / 10, Hc = H - Z, hs = Hc - T, cuerpo = mat('cuerpo', cuerpoDef);
  const ficha = { m: m.id, solucion: sol, platos: 0, retenes: 0, barra_cm: 0, tiradores: 0, confirmar: !sol };
  // base rectangular (W × L sin las traseras); el calado en L y su tapacanto se hacen en el taller
  add('cuerpo|piso', 'Base en L (se pide rectangular; calado y tapacanto del calado en el taller)', mat('cuerpo|piso', cuerpo), r1(bW), r1(bL), undefined, 'tablero',
    { nota: `Calado: quitar ${r1(xb)} × ${r1(L - fa)} cm en el rincón del frente`, tapacanto_taller: r1(xb + L - fa) });
  // aéreo (dueño, 2026-11-25): lleva techo igual a la base y los laterales van entre ambos
  if (g.aereo) add('cuerpo|techo', 'Techo en L (se pide rectangular; calado y tapacanto del calado en el taller)', mat('cuerpo|techo', cuerpo), r1(bW), r1(bL), undefined, 'tablero',
    { nota: `Calado: quitar ${r1(xb)} × ${r1(L - fa)} cm en el rincón del frente`, tapacanto_taller: r1(xb + L - fa) });
  const hl = g.aereo ? hs - T : hs;
  // compartimento compartido (union.js): sin el costado del encuentro; traseras y soportes llegan hasta ahí
  const u = sol === '3' ? m.union : null, uA = u?.lado === 'a', uB = u?.lado === 'b';
  if (!uA) add('cuerpo|izq', 'Lateral del lado 1', mat('cuerpo|izq', cuerpo), r1(fa - bkA), r1(hl), { ancho: 0, alto: 1 });
  if (!uB) add('cuerpo|der', 'Lateral del lado 2', mat('cuerpo|der', cuerpo), r1(fb - bkB), r1(hl), { ancho: 0, alto: 1 });
  // traseras de cada lado: el cholguán va por detrás; la melamina 15 mm va sobre la base y por dentro del lateral, sin
  // tapacanto (dueño, 2026-12-10). La del lado 1 llega al rincón y la del lado 2 topa contra ella
  const colorTr = (k) => { const f = m.materiales?.[k] || m.materiales?.cuerpo, fc = f ? String(f).replace(/^liston:/, '') : ''; return { ch: `cholguan:${!fc || /^blanc/.test(fc) ? 'blanco' : fc}`, mel: mat(k, cuerpo) }; }; // las blancas usan el cholguán blanco
  const tA = colorTr('cuerpo|fondo'), tB = colorTr('cuerpo|fondo_b');
  if (melA) add('cuerpo|fondo', 'Trasera del lado 1 (melamina 15 mm, sobre la base y por dentro del lateral)', tA.mel, r1(W - bkB - (uA ? 0 : T)), r1(hl));
  else add('cuerpo|fondo', 'Fondo del lado 1 (cholguán)', tA.ch, W, Hc, undefined, 'cholguan');
  if (melB) add('cuerpo|fondo_b', `Trasera del lado 2 (melamina 15 mm, sobre la base y por dentro del lateral${melA ? ', topa contra la del lado 1' : ''})`, tB.mel, r1(L - trA - (uB ? 0 : T)), r1(hl));
  else add('cuerpo|fondo_b', 'Fondo del lado 2 (cholguán)', tB.ch, r1(L - (melA ? 0 : CHOL)), Hc, undefined, 'cholguan');
  // soportes: delanteros desde el interior de cada lateral hasta la punta larga del inglete; traseros hasta la esquina del muro
  const sop = mat('soporte', cuerpo);
  const propio = u ? ladoUnion(g, u.lado) : null; // del lado compartido: una sola pieza de lado a lado (la lleva el dueño)
  for (const [l, n, largo] of [['a', 1, xb], ['b', 2, L - fa]]) {
    if (u?.lado !== l) add('soporte|frente', `Soporte delantero del lado ${n} (corte a 45° en el rincón)`, sop, r1(largo), g.sop, { ancho: 1, alto: 0 }, 'tablero', { edges: { inf: 1 } });
    else if (u.dueno) add('soporte|frente', 'Soporte delantero compartido, de un space corner al otro (corte a 45° en los 2 rincones)', sop, r1(propio.sopF + +u.sopF), g.sop, { ancho: 1, alto: 0 }, 'tablero', { edges: { inf: 1 } });
  }
  const sopAt = (k, nombre, largo) => { if (m.materiales?.[k] && !String(m.materiales[k]).startsWith('color:')) add(`soporte|${k === 'soporte_atras' ? 'atras' : 'anclaje'}`, `${nombre} (melamina 15 mm, 45° en la esquina)`, mat(k, cuerpo), r1(largo), SOPORTE, { ancho: 0, alto: 0 }); else pino(`${nombre} (pino, 45° en la esquina)`, r1(largo), k === 'soporte_atras' ? 'soporte|atras' : 'soporte|anclaje'); };
  for (const [l, n, largo] of [['a', 1, W - T - (trB - CHOL)], ['b', 2, L - T - (trA - CHOL)]]) { // delante de cada trasera
    if (u?.lado !== l) sopAt('soporte_atras', `Soporte trasero del lado ${n}`, largo);
    else if (u.dueno) sopAt('soporte_atras', 'Soporte trasero compartido, de un space corner al otro', propio.sopA + +u.sopA);
  }
  if (g.aereo) { // aéreo: tercer soporte atrás abajo, para anclar al muro
    sopAt('soporte_anclaje', 'Soporte inferior trasero del lado 1, anclaje al muro', W - T - (trB - CHOL));
    sopAt('soporte_anclaje', 'Soporte inferior trasero del lado 2, anclaje al muro', L - T - (trA - CHOL));
  }
  if (Z > 0) {
    const zz = zocaloEsquinero(g, PINO_E, m), hay = Object.fromEntries(zz.placas.map((p) => [p.cara, true]));
    for (const t of zz.pino) pino(`Zócalo en L, ${t.nombre} (pino)`, r1(t.largo), 'zocalo');
    for (const p of zz.placas) piezaPlacaZocalo(add, p, NOMBRES_ZOCALO.esquinero[p.cara], Z, cantosPlacaZocaloL(p.cara, hay), colorCholguan);
  }
  // frentes cerrados (medida final redondeada al mm hacia abajo; 4 cantos)
  const mm = (v) => Math.floor(v * 10 + 1e-2) / 10, c4 = { ancho: 2, alto: 2 };
  const frs = frentesEsquinero(m, g);
  frs.forEach((fr, i) => add(`esq|${i}`, fr.nombre, mat(`esq|${i}`, mat('frentes', frente)), mm(fr.corte), mm(fr.y1 - fr.y0), fr.cantos || c4, 'tablero', fr.cajon != null ? { cajon: `esq${fr.cajon}` } : {})); // frente de cajón: cuenta para su mínimo
  ficha.tiradores = frs.filter((fr) => fr.tir).length;
  const semicurvas = (n) => { herrajes.bisagras += n; herrajes.bisagras_semicurvas += n; };
  const iA = g.ana || T, iB = g.anb || T; // con sección, el interior termina en su costado
  const ri = (W - iA - trB - .2), rj = (L - iB - trA - .2); // interior de cada lado (hasta la trasera del otro), con 1 mm de juego por lado
  // 2a y 2b (dueño, 2026-11-24): bisagras de 165° cierre suave, 2 si la hoja mide 30 cm y 3 si es más ancha
  if (sol === '2a' || sol === '2b') ficha.bisagras_165 = frs.filter((fr) => fr.clase === 'puerta').reduce((s, fr) => s + (Math.round(fr.corte) <= 30 ? 2 : 3), 0);
  if (sol === '1') { // 2 bandejas de ¾ de círculo: se piden cuadradas y el círculo se corta en el taller
    const b = bandejaGiratoria(g), d = r1(2 * b.r);
    for (const k of ['inferior', 'superior']) add('esq|bandeja', `Bandeja ${k} del carrusel (cuadrado; círculo de Ø ${d} cm con el cuarto del frente recortado, en el taller)`, mat('esq|bandeja', BLANCA), d, d, undefined, 'tablero', { tapacanto_taller: r1(1.5 * Math.PI * b.r + 2 * b.r) });
    ficha.platos = 2; ficha.retenes = 2;
  }
  if (sol === '2c') { // bisagras: al mueble (165°) y las de plegado entre las hojas (2 y 2; se cambian en el panel)
    const cuantas = (v) => (v == null || v === '' ? 2 : Math.max(0, Math.round(+v) || 0));
    ficha.bisagras_165 = cuantas(m.bis_mueble); ficha.bisagras_plegables = cuantas(m.bis_hojas);
  }
  if (sol === '2a' || sol === '2c') for (let i = 0; i < (ventana(g, ['a', 'b']) ? repisasL(m) : 0); i++) { // repisas en L (cantidad en el panel)
    add('esq|repisa', `Repisa fija en L ${i + 1} (se pide rectangular; calado en el taller)`, mat('esq|repisa', cuerpo), r1(ri), r1(rj), undefined, 'tablero',
      { nota: `Calado: quitar ${r1(xb - iA)} × ${r1(L - fa - iB)} cm en el rincón del frente`, tapacanto_taller: r1(xb - iA + L - fa - iB) });
  }
  if (sol === '2b') {
    if (ventana(g, ['a'])) add('esq|repisa', 'Repisa recta del lado 1 (más abajo)', mat('esq|repisa', cuerpo), r1(ri), r1(fa - trA - .2), { ancho: 1, alto: 0 });
    if (ventana(g, ['b'])) add('esq|repisa', 'Repisa recta del lado 2 (más arriba)', mat('esq|repisa', cuerpo), r1(rj), r1(fb - trB - .2), { ancho: 1, alto: 0 });
  }
  if (sol === '3') {
    const k = cajonSpaceCorner(g), n = g.niveles, div = mat('cuerpo', cuerpoDef);
    // divisiones diagonales del pasillo del cajón (ahí van las correderas); se cotizan como rectángulo
    add('esq|div', 'División diagonal del cajón, lado 1 (corte a 45° en los extremos, en el taller)', mat('esq|div', div), r1(k.divA), hs, { ancho: 0, alto: 1 });
    add('esq|div', 'División diagonal del cajón, lado 2 (corte a 45° en los extremos, en el taller)', mat('esq|div', div), r1(k.divB), hs, { ancho: 0, alto: 1 });
    // repisas en trapecio de los compartimentos laterales (dueño, 2026-11-25): las 2 se piden juntas en una placa
    // rectangular, intercaladas (una girada), con 1 cm entre ambas para la sierra; el corte en diagonal y el tapacanto
    // del frente se hacen en el taller
    const rt = repisasTrapecio(g);
    if (u) delete rt[u.lado.toUpperCase()]; // la del lado compartido va aparte, en una sola pieza
    for (const l of ['a', 'b']) if (!ventana(g, [l])) delete rt[l.toUpperCase()]; // brazo armado sin nada abierto: sin repisa
    const pl = placaTrapecios(g, rt);
    if (u?.dueno) for (let i = 0; i < repisasTrap(m); i++) { // repisa isósceles: la mitad propia más la del otro, con 1 mm de juego en cada diagonal
      const atras = r1(propio.atras + +u.atras - .2), frenteR = r1(propio.frente + +u.frente - .2);
      add('esq|repisa', `Repisa en trapecio isósceles del compartimento compartido (rectángulo; diagonales a 45° en el taller): ${atras} atrás y ${frenteR} adelante`, mat('esq|repisa', cuerpo), atras, r1(propio.prof), undefined, 'tablero', { tapacanto_taller: frenteR });
    }
    if (pl) for (let i = 0; i < repisasTrap(m); i++) add('esq|repisa', pl.n === 2 ? `Placa para las 2 repisas en trapecio, intercaladas (corte en diagonal con 1 cm de sierra, en el taller): ${r1(rt.A.corto)}/${r1(rt.A.largo)} y ${r1(rt.B.corto)}/${r1(rt.B.largo)} × ${r1(Math.max(rt.A.prof, rt.B.prof))}` : 'Repisa en trapecio del compartimento (rectángulo; diagonal en el taller)',
      mat('esq|repisa', cuerpo), r1(pl.ancho), r1(pl.prof), undefined, 'tablero', { tapacanto_taller: r1((rt.A?.corto || 0) + (rt.B?.corto || 0)) });
    if (u?.dueno) ficha.bisagras_diagonal = (m.bis_diagonal == null || m.bis_diagonal === '' ? 2 : Math.max(0, Math.round(+m.bis_diagonal) || 0)) * frs.filter((fr) => fr.central).length; // cada puerta compartida cuelga de una diagonal
    semicurvas(2 * frs.filter((fr) => fr.clase === 'puerta' && !fr.central).length); // puertas laterales (dueño, 2026-11-24): 2 bisagras semicurvas cada una (cada hoja si se dividió)
    // cajas: alto como un cajón normal (2 cm bajo el soporte en el de arriba; 2 cm bajo el canto de su frente en los demás)
    const hF = frs.filter((fr) => fr.cajon != null && fr.lado === 'A');
    const ranura = ' (ranura 3 × 5 mm a 5 mm del borde inferior; va al frente con tarugos)';
    hF.forEach((fr, i) => {
      const ac = r1(cajaAlto(g, fr, i === hF.length - 1).alto), cj = { cajon: `esq${i}` };
      add('esq|caja', `Cajón ${i + 1}: lateral diagonal, lado 1${ranura}`, BLANCA, r1(k.latA), ac, { ancho: 1, alto: 0 }, 'tablero', cj);
      add('esq|caja', `Cajón ${i + 1}: lateral diagonal, lado 2${ranura}`, BLANCA, r1(k.latB), ac, { ancho: 1, alto: 0 }, 'tablero', cj);
      add('esq|caja', `Cajón ${i + 1}: trasera en flecha, muro 1 (8 mm más baja; 45° en la punta)`, BLANCA, r1(k.trasA), r1(ac - .8), { ancho: 1, alto: 0 }, 'tablero', cj);
      add('esq|caja', `Cajón ${i + 1}: trasera en flecha, muro 2 (8 mm más baja; 45° en la punta)`, BLANCA, r1(k.trasB), r1(ac - .8), { ancho: 1, alto: 0 }, 'tablero', cj);
      add('esq|caja', `Cajón ${i + 1}: fondo (cholguán; rectángulo, la forma en el taller)`, 'cholguan:blanco', r1(k.fondo[0]), r1(k.fondo[1]), undefined, 'cholguan', cj);
      // corredera: la más cercana al largo de la caja, sin pasarse (telescópica de cierre suave)
      const corr = correderaSpaceCorner(k);
      herrajes.correderas[corr] = (herrajes.correderas[corr] || 0) + 1;
      ficha.corredera = corr; ficha.caja = r1(Math.min(k.latA, k.latB));
      ctx.cajones?.push({ m: m.id, k: `esq${i}`, corredera: corr }); // mano de obra mínima por cajón, como en un basal
    });
  }
  if (sol === '4') {
    ficha.barra_cm = r1(2 * Hc); // 2 ejes verticales del alto del cuerpo
    // cada cajón en tajada: un fondo de melamina que se pide rectangular (la forma y los bordes se hacen en el taller)
    const b = bandejaCarrusel(g), r = b.r, lar = r1(r * (1 + Math.SQRT1_2));
    for (let i = 0; i < g.niveles; i++) {
      for (const lado of [1, 2]) { // cada cajón con su mano de obra mínima (sin corredera: gira en el eje)
        add('esq|cajon', `Cajón pivotante ${i + 1}, lado ${lado}: fondo (rectángulo; tajada y bordes en el taller)`, BLANCA, lar, r1(r), undefined, 'tablero', { cajon: `esqp${i}-${lado}` });
        ctx.cajones?.push({ m: m.id, k: `esqp${i}-${lado}`, corredera: null });
      }
    }
  }
  return ficha;
}
