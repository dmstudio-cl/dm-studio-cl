// Lista de materiales y de cortes (despiece) calculada desde los módulos del editor. Solo cantidades y medidas:
// los precios viven en el repo privado y los aplica el Worker.
//
// Reglas de fabricación del estudio (2026-11-19, ver CLAUDE.md «Cómo fabrica el dueño un mueble»):
// - Tablero de 15 mm. Profundidad del cuerpo = profundidad del módulo − 3 mm de cholguán (la trasera va por detrás
//   y tapa todos los cantos). Con el vuelo de 6 cm, la cubierta queda en cuerpo + 7,8 cm.
// - Basal: base de ancho completo sobre el zócalo, costados y divisiones encima de la base, sin techo; arriba,
//   soporte delantero de melamina (10 cm) y trasero de pino tapa; las divisiones llevan rebaje para los soportes.
// - Aéreo: base y techo de ancho completo, costados y divisiones entre ambos; soportes: adelante arriba en melamina,
//   atrás arriba y atrás abajo en pino (anclaje al muro).
// - Torre: base (si va al piso) y techo; sin soportes; lo que parece repisa es una división horizontal fija.
//   Sobre una cubierta no lleva zócalo ni base.
// - Zócalo: marco de pino tapa canteada 1x4 (tiras de 3,2 m).
// - Frentes: desde el canto inferior de la base hasta 7 cm bajo el borde (con cubierta) o 1 cm (sin cubierta);
//   3 mm de luz entre hojas. Bisagras: la cantidad sale del alto, ancho y espesor de la puerta (herrajes.js; las
//   abatibles llevan 2); recta si va en un costado libre, semicurva si va en una división compartida con otra puerta.
//   Cada hoja se puede cambiar. Cajones: un par de correderas del largo más cercano (sin pasarse).
// - Tapacanto: puertas y frentes los 4 cantos; base y techo 3 (frente y laterales); costados, divisiones y soporte
//   delantero solo el frontal. De partida 0,45 mm en blanco y 1 mm en color (cambiable en el proyecto y por borde).
//   La medida de corte descuenta el espesor de cada canto, redondeada al mm hacia abajo.
import { ARTEFACTOS, caladosLavaplatos } from './artefactos.js';
import { sinterizada, regruesoDe, respaldoAlto, arribaFrentes, PLANCHA_SIN, GROSOR_SIN, celdas, bolsillos, esEscondida, esBasurero, esTachos, esTablas, esEspeciero, esExtraible, repartoEspeciero, TRAVESANO, divideEn, divisionesV, esAbatible, tablero, nivelesRepisa, marcoZocalo, cubiertaDe, girar, distancias, hojasDe, CHOLGUAN, unionesL, zocaloL, soportesL, partesCostado, rectParte, repisaFija, divisionesH, esIsla, grosorCostado, frentesIsla, traseraPorDetras, traseraDentro, colorCholguan, claveDePieza, cuerpoDe, cajasPlacas, nombrePlaca, traseraBaja, recorteDe, apoyosBrazo } from './modelo.js';
import { frenteDe } from './secciones.js';
import { puertasRincon, BISAGRAS_180, rincones, piezasRincon } from './rincon.js';
import { despieceEsquinero, vuelosEsquinero } from './esquinero.js';
import { piezaPlacaZocalo, cantosPlacaZocalo, cantosPlacaZocaloL, NOMBRES_ZOCALO } from './zocalo.js';
import { insumosPorModulo } from './insumos.js';
import { aMelamina, BLANCA, acabadoDe } from './colores.js';
import { bisagrasPorMedida, PLURAL_BISAGRA, cantoGeneral, cantoElegido, mmDeColor, CANTO_DE_PARTIDA, textoMm } from './herrajes.js';
// soporte trasero en melamina: tiene material propio que no es pintura ni tinte
const enMelamina = (m, k) => !!m.materiales?.[k] && !String(m.materiales[k]).startsWith('color:');

export { BLANCA };
const CUERPO = { blanco: BLANCA, gris: 'gris', negro: 'negro-natural-matt' };
export const CORREDERAS = [25, 30, 35, 40, 45, 50, 55, 60]; // largos comerciales (cm); la de 60 se sumó al stock el 2026-11-24
const NOMBRE_LADO = { sup: 'superior', inf: 'inferior', izq: 'izquierdo', der: 'derecho', frente: 'del frente', atras: 'de atrás' };
const esCantoBlanco = (mid) => /^blanc|^color:#?(fff|ffffff)$/i.test(mid);
const mmHaciaAbajo = (cm) => Math.floor(cm * 10 + 1e-6) / 10; // medidas de corte: al mm, nunca de más
export const LUZ = .3;        // cm entre hojas y frentes
export const SOPORTE = 10;    // alto de los soportes horizontales (cm)
export const PINO = { espesor: 2, largo: 320, corte: .5 }; // pino tapa canteada 1x4 de 3,2 m; corte de sierra
const r1 = (v) => Math.round(v * 10) / 10;
// material de una pieza: sin «liston:» (los listones se cotizan como su melamina)
const limpio = (m) => aMelamina(String(m || '').replace(/^liston:/, ''));

// ¿Se ve este costado? Queda oculto si toca otro mueble del mismo muro (mismo giro y fondo, a la misma altura)
// o un muro. lado: 'izq' (x = 0 del mueble) o 'der' (x = ancho).
function costadoVisible(m, lado, modelo) {
  const r = +m.rotacion || 0, u = girar(1, 0, r), v = girar(0, 1, r);
  const s = (o) => +o.x * u[0] + +o.z * u[1], t = (o) => +o.x * v[0] + +o.z * v[1];
  const borde = s(m) + (lado === 'der' ? +m.ancho : 0), y0 = +m.elevacion || 0, y1 = y0 + +m.alto;
  for (const o of modelo.modulos || []) {
    if (o.id === m.id || o.tipo === 'aereo' && m.tipo !== 'aereo' && +o.elevacion > y1) continue;
    const dr = Math.abs(((((+o.rotacion || 0) - r) % 360) + 360) % 360);
    if (Math.min(dr, 360 - dr) > 1 || Math.abs(t(o) - t(m)) > 5) continue; // otro muro u otra fila
    const a = s(o), b = a + +o.ancho, oy0 = +o.elevacion || 0, oy1 = oy0 + +o.alto;
    const toca = lado === 'der' ? Math.abs(a - borde) < 1.5 : Math.abs(b - borde) < 1.5;
    if (toca && Math.min(y1, oy1) - Math.max(y0, oy0) > (y1 - y0) * .5) return false; // pegado a otro mueble
  }
  const d = distancias(m, modelo.espacio)?.[lado === 'der' ? 'derecha' : 'izquierda']?.d;
  return !(d != null && d < 2); // contra un muro
}

// Dirección de la veta de la pieza (regla del estudio, 2026-11-20): siempre a lo largo de su lado más largo, que
// va a lo largo de los 2500 mm de la plancha. 'v' = el alto es el lado largo; 'h' = el ancho.
const vetaDe = (ancho, alto) => (alto >= ancho ? 'v' : 'h');
export const vetaLargo = (p) => (+p.alto >= +p.ancho ? 'v' : 'h');

// Clase de construcción del módulo
const mmAbajo = (v) => Math.floor(v * 10 + 1e-2) / 10; // los frentes se redondean al mm hacia abajo (nunca suman de más; tolera 0,01 mm de redondeo)
// En qué plano va cada pieza: 'xy' (de frente), 'zy' (de costado) o 'xz' (acostada)
export function planoPieza(m, p) {
  const k = p.k || '', esq = m.tipo === 'esquinero';
  if (p.eje_z) return 'zy';
  if (p.acostada || /^cuerpo\|(piso|techo)$|\|rep\||^f\|\d+\|\d+\|(div|fondo)$|^esq\|(repisa|bandeja)$/.test(k)) return 'xz';
  if (/^div\||\|dh\d+$/.test(k) || k === 'cuerpo|izq' || k === 'cuerpo|fondo_b' || (k === 'cuerpo|der' && !esq) || (/\|caja$/.test(k) && /lateral/.test(p.nombre || ''))) return 'zy';
  return 'xy';
}
// Los 4 cantos de una pieza de melamina: [los 2 del ancho, los 2 del alto]. De cada uno: si lleva tapacanto, de qué
// color (mid, si es propio), su tono (blanco o color), su espesor en mm y la clave donde se guardan sus cambios
// (m.materiales[clave] = color; m.cantos[clave] = espesor, 0 = sin canto). En una puerta doble, cada hoja la suya.
export function bordesPieza(m, p, general = CANTO_DE_PARTIDA) {
  const plano = planoPieza(m, p), comun = claveDePieza(p.k), base = p.hoja != null ? `${p.k}|h${p.hoja}` : comun, n0 = p.cantos_base || p.cantos || {};
  const normal = /^soporte/.test(p.k) ? 'inf' : m.tipo === 'esquinero' && p.k === 'cuerpo|der' ? (m.esquina === 'izq' ? 'der' : 'izq') : 'frente'; // el borde que ya lleva canto cuando es uno solo
  const blanca = p.material === BLANCA && !p.canto_color, dePieza = limpio(p.canto || (p.canto_color ? 'frente' : p.material)); // color de los cantos sin color propio
  const par = (lados, n) => lados.map((lado) => {
    const clave = `${base}|canto:${lado}`, otra = p.hoja != null ? `${comun}|canto:${lado}` : null;
    const mid = m.materiales?.[clave] || (otra && m.materiales?.[otra]) || null;
    const propio = m.cantos?.[clave] ?? (otra ? m.cantos?.[otra] : undefined);
    const dePartida = n >= 2 || (n === 1 && (lados.includes(normal) ? lado === normal : lado === lados[0]));
    const lleva = propio != null ? +propio > 0 : !!mid || dePartida;
    const tono = mid ? (esCantoBlanco(limpio(mid)) ? 'blanco' : 'color') : blanca ? 'blanco' : 'color';
    const color = limpio(mid) || dePieza;
    return { lado, clave, lleva, dePartida, mid: lleva ? mid : null, tono, propio: propio != null ? +propio : null, elegido: cantoElegido(general, color), mm: lleva ? +propio || mmDeColor(general, color, tono) : 0 };
  });
  const bordes = [...par(plano === 'xz' ? ['frente', 'atras'] : ['sup', 'inf'], n0.ancho || 0), ...par(plano === 'zy' ? ['frente', 'atras'] : ['izq', 'der'], n0.alto || 0)];
  // El soporte delantero lleva siempre al menos 1 canto enchapado (dueño, 2027-01-02): se pueden agregar, no quitar el último
  if (p.k === 'soporte|frente' && p.tipo !== 'pino') {
    if (!bordes.some((e) => e.lleva)) { const e = bordes.find((x) => x.lado === normal); Object.assign(e, { lleva: true, propio: null, mid: m.materiales?.[e.clave] || null }); e.mm = mmDeColor(general, limpio(e.mid) || dePieza, e.tono); }
    const con = bordes.filter((e) => e.lleva); if (con.length === 1) con[0].ultimo = true;
  }
  return bordes;
}
// Metros de tapacanto por color y espesor, que es como se compra: [{ color, tono, mm, m }] de las piezas dadas.
export function cantosPorColor(modelo, piezas) {
  const general = cantoGeneral(modelo), muebles = new Map(), grupos = new Map();
  const sumar = (color, tono, mm, cm) => { const k = `${limpio(color)}|${tono}|${mm}`, g = grupos.get(k) || { color: limpio(color), tono, mm, m: 0 }; g.m += cm / 100; grupos.set(k, g); };
  for (const p of piezas) {
    if (p.tipo !== 'tablero') continue;
    if (!muebles.has(p.m)) { const o = (modelo.modulos || []).find((x) => x.id === p.m); muebles.set(p.m, o ? cuerpoDe(o).m : null); }
    const m = muebles.get(p.m); if (!m) continue;
    const dePieza = p.canto || (p.canto_color ? 'frente' : p.material); // división con canto propio, o piezas blancas de la isla con el color del frente
    bordesPieza(m, p, general).forEach((e, i) => { if (e.lleva) sumar(e.mid || dePieza, e.tono, e.mm, i < 2 ? p.ancho : p.alto); });
    if (p.tapacanto_taller) { const tono = p.material === BLANCA && !p.canto_color ? 'blanco' : 'color'; sumar(dePieza, tono, mmDeColor(general, limpio(dePieza), tono), p.tapacanto_taller); }
  }
  return [...grupos.values()].sort((a, b) => b.m - a.m);
}
// Bisagras de cada hoja de una sección con puertas (dueño, 2026-11-29): el tipo según dónde cuelga y la cantidad según
// la medida (las abatibles, 2). Cada hoja se puede cambiar: frente.bisagras[hoja] = { n, t }.
export function bisagrasSeccion(orig, col, fila) {
  const m = cuerpoDe(orig).m, cs = celdas(m), c = cs.find((x) => x.col === col && x.fila === fila);
  if (!c || (c.tipo !== 'puerta' && c.tipo !== 'puerta_doble')) return [];
  const f = frenteDe(m, col, fila) || {}, F = medidaFrente(m, c), W = +m.ancho, H = +m.alto, Z = estructura(m).Z, isla = esIsla(m);
  const hojas = c.tipo === 'puerta_doble' ? F.hojas : 1, escondida = esEscondida(f) && !isla, abatible = !escondida && esAbatible(f);
  const conFrente = (o) => o && o.tipo !== 'abierto';
  const vecino = (x) => cs.find((o) => o !== c && (Math.abs(o.x1 - x) < .05 || Math.abs(o.x0 - x) < .05) && Math.min(o.y1, c.y1) - Math.max(o.y0, c.y0) > 1);
  const vecinoV = (y) => cs.find((o) => o !== c && (Math.abs(o.y1 - y) < .05 || Math.abs(o.y0 - y) < .05) && Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > 1);
  const deLado = (x) => (x > .05 && x < W - .05 && conFrente(vecino(x)) ? 'semicurva' : 'recta');
  const enRincon = c.tipo === 'puerta' && puertasRincon(m).has(col); // puerta del rincón: 2 de 180° (dueño, 2026-12-01)
  const tipoDe = (i) => {
    if (enRincon) return 'g180';
    if (isla) return 'semicurva'; // isla: se cotizan semicurvas (el dueño las define al aprobar)
    if (escondida) return 'recta';
    if (abatible) { const y = f.bisagra === 'arriba' ? c.y1 : c.y0; return y > Z + .05 && y < H - .05 && conFrente(vecinoV(y)) ? 'semicurva' : 'recta'; }
    if (c.tipo === 'puerta') return deLado(f.bisagra === 'derecha' ? c.x1 : c.x0);
    return i === 0 ? deLado(c.x0) : i === hojas - 1 ? deLado(c.x1) : 'semicurva'; // la hoja del medio abre hacia otra puerta
  };
  const ancho = hojas > 1 ? F.hoja : F.w;
  return Array.from({ length: hojas }, (_, i) => {
    const auto_n = enRincon ? BISAGRAS_180 : abatible ? 2 : bisagrasPorMedida(F.h, ancho, tablero(m) * 10), auto_t = tipoDe(i), o = f.bisagras?.[i] || {};
    return { hoja: i, alto: F.h, ancho, abatible, auto_n, auto_t, n: o.n != null ? Math.max(0, Math.round(+o.n) || 0) : auto_n, t: PLURAL_BISAGRA[o.t] ? o.t : auto_t };
  });
}
// Medida final de un frente (cm): a ras afuera, 1,5 mm hacia cada vecino (3 mm de luz) y el descuento de arriba
// (7 cm con cubierta, 1 cm sin). En una sección de varias hojas, cada hoja = (ancho − 3 mm entre hojas) / n.
// La usan el despiece y las medidas de la vista Frente (así lo que se ve es lo que se corta).
export function medidaFrente(m, c) {
  m = cuerpoDe(m).m; // con placas, los frentes se miden en el cuerpo
  if (esIsla(m) && c.tipo !== 'abierto') { // isla (dueño, 2026-11-25): empotrados entre costados y divisiones, 3 mm de luz
    const F = frentesIsla(m, c);
    return { x0: F.x0, x1: F.x1, y0: F.y0, y1: F.y1, w: mmAbajo(F.x1 - F.x0), h: mmAbajo(F.y1 - F.y0), hojas: F.n, hoja: mmAbajo(F.w), paso: F.w + F.sep, sep: F.sep, juntas: F.juntas };
  }
  const W = +m.ancho, H = +m.alto, E = estructura(m), Z = E.Z;
  const conBase = E.base && !(Array.isArray(m.quitar) && m.quitar.includes('piso'));
  const arriba = arribaFrentes(m, m.anexo), yBase = conBase || Z ? Z : 0;
  const x0 = c.x0 + (c.x0 > .05 ? LUZ / 2 : 0), x1 = c.x1 - (c.x1 < W - .05 ? LUZ / 2 : 0);
  const y0 = c.y0 <= Z + .05 ? yBase : c.y0 + LUZ / 2, y1 = c.y1 >= H - .05 ? H - arriba : c.y1 - LUZ / 2;
  const w = mmAbajo(x1 - x0), h = mmAbajo(y1 - y0);
  const n = c.tipo === 'puerta_doble' ? hojasDe(frenteDe(m, c.col, c.fila), c.w) : 1;
  return { x0, x1, y0, y1, w, h, hojas: n, hoja: n > 1 ? mmAbajo((w - (n - 1) * LUZ) / n) : w };
}
export function estructura(m) {
  const Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0);
  let E;
  if (m.tipo === 'aereo') E = { clase: 'aereo', base: true, techo: true, Z };
  else if (m.tipo === 'torre') {
    const sobreCubierta = !Z && (+m.elevacion || 0) > 20;
    E = { clase: sobreCubierta ? 'torre-cubierta' : 'torre', base: !sobreCubierta, techo: true, Z };
  } else E = { clase: 'basal', base: true, techo: false, Z, ...(m.tipo === 'isla' ? { isla: true } : {}) }; // la isla se arma como un basal, con sus directrices
  // techo de melamina forzado en el mueble (panel derecho): 'si' | 'no'
  if (m.techo === 'si') E.techo = true;
  if (m.techo === 'no') E.techo = false;
  return E;
}

// Reparte una lista de largos de pino en tiras de 3,2 m (primero los más largos)
function tirasPino(largos) {
  const tiras = [];
  for (const l of [...largos].sort((a, b) => b - a)) {
    if (l > PINO.largo) { tiras.push(...Array(Math.ceil(l / PINO.largo)).fill(0)); continue; } // pieza más larga que una tira: va unida
    const t = tiras.findIndex((u) => u > 0 && u + l + PINO.corte <= PINO.largo);
    if (t >= 0) tiras[t] += l + PINO.corte; else tiras.push(l);
  }
  return tiras.length;
}

// Cubiertas por tira (dueño, 2026-11-26): los tramos de cubierta seguidos en un mismo muro (mismo giro, misma línea de
// atrás, misma altura y que se tocan) son una sola tira continua, cortada a 90° en sus 2 extremos, con 1 cm de
// sobremedida en cada extremo (+2 cm) para el descuadre de los muros. En el esquinero, la única unión es la del rincón
// (90° o 45°): desde ahí, cada brazo sigue en una sola tira hasta donde terminan los muebles de ese muro. Las uniones
// por largo las cobra el Worker según el largo máximo del material. Cada tira guarda sus partes (por mueble) para
// repartir su costo y para cotizar solo los muebles que elige el cliente.
export const SOBREMEDIDA_CUBIERTA = 2;
// Piezas de corte de las cubiertas de sinterizado (dueño, 2026-12-25): por cada tramo seguido de muebles con sinterizado, el
// terciado estructural de 15 mm (12 mm menos de fondo donde lleva regrueso, por el inglete a 45°) y el regrueso (tira frontal);
// y por cada tramo seguido con respaldo, su tira (en piezas que caben en la plancha de 320 × 160 cm).
export function piezasSinterizado(cubiertas) {
  const out = [], r = (v) => Math.round(v * 10) / 10;
  const corridas = (partes, f) => {
    const res = []; let c = null;
    for (const p of [...partes].sort((a, b) => a.s0 - b.s0)) {
      if (!f(p)) { c = null; continue; }
      if (c && p.s0 <= c.s1 + 1) { c.s1 = Math.max(c.s1, p.s1); c.p.push(p); } else { c = { s0: p.s0, s1: p.s1, p: [p] }; res.push(c); }
    }
    return res;
  };
  const nombres = (c) => [...new Set(c.p.map((q) => q.mueble).filter(Boolean))].join(' + ');
  for (const t of cubiertas) {
    for (const c of corridas(t.partes || [], (p) => p.sin)) {
      const largo = r(c.s1 - c.s0), reg = Math.max(...c.p.map((p) => p.sin));
      for (const p of c.p) out.push({ tipo: 'terciado', m: p.m, mueble: p.mueble, largo: r(p.largo), ancho: r(p.ancho - GROSOR_SIN), cant: 1, espesor: 15, nota: `Terciado estructural 15 mm (12 mm menos de fondo por el regrueso)` }); // una pieza por mueble: se corta en planchas de 120 × 240 (no lo corta Imperial)
      out.push({ tipo: 'regrueso', mueble: nombres(c), largo, ancho: reg, cant: 1, espesor: 12, nota: `Tira frontal de sinterizado, inglete a 45° con la cubierta`, ...(largo > PLANCHA_SIN.largo ? { aviso: `Más larga que la plancha (${PLANCHA_SIN.largo} cm): lleva unión` } : {}) });
    }
    for (const c of corridas(t.partes || [], (p) => p.resp_alto)) {
      const largo = c.s1 - c.s0, alto = Math.max(...c.p.map((p) => p.resp_alto)), n = Math.max(1, Math.ceil(largo / PLANCHA_SIN.largo - 1e-9));
      out.push({ tipo: 'respaldo', mueble: nombres(c), largo: r(largo / n), ancho: alto, cant: n, espesor: 12, nota: n > 1 ? `Respaldo de ${r(largo)} cm en ${n} piezas (plancha de ${PLANCHA_SIN.largo} × ${PLANCHA_SIN.ancho} cm)` : 'Respaldo contra el muro',
        ...(alto > PLANCHA_SIN.ancho ? { aviso: `Más alto que la plancha (${PLANCHA_SIN.ancho} cm)` } : {}) });
    }
  }
  return out;
}
// Calados de las cubas de los lavaplatos de un mueble (dueño, 2026-12-03): [{ ancho, fondo }] en cm, uno por cuba
const caladosDe = (arts) => arts.filter((a) => String(a?.tipo).startsWith('lavaplatos')).flatMap((a) => caladosLavaplatos(a, ARTEFACTOS[a.tipo]).map((c) => ({ ancho: r1(c.ancho), fondo: r1(c.fondo) })));
function tirasCubierta(segs) {
  const norm = (g) => ((Math.round(g) % 360) + 360) % 360, grupos = {};
  for (const s of segs) {
    const rot = norm(s.rot), [u0, v0] = girar(s.a[0], s.a[1], -rot), [u1] = girar(s.b[0], s.b[1], -rot);
    const k = `${rot}|${Math.round(v0)}|${Math.round(s.alto)}`;
    (grupos[k] ||= []).push({ ...s, rot, v: v0, s0: Math.min(u0, u1), s1: Math.max(u0, u1) });
  }
  const out = [];
  for (const lista of Object.values(grupos)) {
    lista.sort((p, q) => p.s0 - q.s0);
    let t = null;
    const cerrar = () => { if (!t) return;
      const largo = t.s1 - t.s0, nombres = [...new Set(t.partes.map((p) => p.mueble))];
      out.push({ m: t.partes[0].m, mueble: nombres.join(' + '), largo: r1(largo + SOBREMEDIDA_CUBIERTA), ancho: r1(Math.max(...t.partes.map((p) => p.ancho))),
        sobrepuestos: t.partes.reduce((s, p) => s + p.sobrepuestos, 0), bajo: t.partes.reduce((s, p) => s + p.bajo, 0), encimeras: t.partes.reduce((s, p) => s + p.encimeras, 0),
        calados: t.partes.flatMap((p) => p.calados || []),
        respaldo: t.partes.some((p) => p.respaldo), vuelo_max: Math.max(...t.partes.map((p) => p.vuelo_max)), sobremedida_aplicada: true,
        geo: { rot: t.rot, v: r1(t.v) },
        partes: t.partes.map((p) => ({ m: p.m, s0: r1(p.s0), s1: r1(p.s1), largo: r1(p.s1 - p.s0), ancho: p.ancho, sobrepuestos: p.sobrepuestos, bajo: p.bajo, encimeras: p.encimeras, respaldo: p.respaldo, mueble: p.mueble, ...(p.sin ? { sin: p.sin } : {}), ...(p.resp_alto ? { resp_alto: p.resp_alto } : {}), ...(p.union_esquina ? { union_esquina: p.union_esquina } : {}), ...(p.esquina ? { esquina: p.esquina } : {}), ...(p.calados?.length ? { calados: p.calados } : {}) })),
        ...(t.partes.some((p) => p.union_esquina) ? { union_esquina: t.partes.find((p) => p.union_esquina).union_esquina } : {}) });
      t = null; };
    for (const s of lista) {
      if (t && s.s0 <= t.s1 + 1) { t.s1 = Math.max(t.s1, s.s1); t.partes.push(s); continue; } // se toca con la anterior: sigue la misma tira
      cerrar(); t = { s0: s.s0, s1: s.s1, rot: s.rot, v: s.v, partes: [s] };
    }
    cerrar();
  }
  return out;
}
export function despiece(modelo) {
  const col = modelo.colores || {}, piezas = [], segCub = [], pinos = [], cajones = [], esquineros = [];
  const herrajes = { bisagras: 0, bisagras_rectas: 0, bisagras_semicurvas: 0, correderas: {} };
  const porModulo = {}; // herrajes de cada mueble (el Worker cotiza cualquier combinación de muebles)
  let canto = 0, cantoBlanco = 0; // cm de tapacanto (total y blanco)
  const general = cantoGeneral(modelo), porCanto = {}; // espesor general del proyecto y cm por tono y espesor
  const cuerpoDef = CUERPO[col.cuerpo] || BLANCA;
  const uniones = unionesL(modelo); // muebles en L: una trasera por muro y un zócalo en L
  for (const orig of modelo.modulos || []) {
    if (!orig || orig.artefacto) continue; // artefactos de piso: referencia, no se fabrican
    const m = cuerpoDe(orig).m; // con placas agregadas, el cuerpo se achica por dentro de la medida
    const h0 = { b: herrajes.bisagras, r: herrajes.bisagras_rectas, s: herrajes.bisagras_semicurvas, u: herrajes.bisagras_curvas || 0, g: herrajes.bisagras_180 || 0, p: herrajes.pistones || 0, q: herrajes.basureros || 0, c: { ...herrajes.correderas } };
    const T = tablero(m), W = +m.ancho, H = +m.alto, D = +m.profundidad;
    const E = estructura(m), Z = E.Z, isla = !!E.isla, G = grosorCostado(m); // G: costado (doble en la isla, crece hacia adentro)
    // trasera de melamina 15 mm (en una sección de un esquinero, la de su lado). Dk: fondo de todo lo que va delante de
    // ella. «dentro» (dueño, 2026-12-10): va sobre la base y entre los costados, y esos llegan hasta el muro
    const gm = traseraPorDetras(m, modelo), tm = gm > 0;
    const Dk = r1(D - (gm || CHOLGUAN)), Hc = H - Z, dentro = traseraDentro(m), bajaT = dentro ? traseraBaja(m) : 0;
    // anexo de un esquinero (dueño, 2026-11-26): sin su costado de afuera, trasera, base, soportes ni zócalo (los del esquinero)
    const anexo = m.anexo || null;
    const quitar = [...(Array.isArray(m.quitar) ? m.quitar : []), ...(anexo ? [anexo.fuera, 'fondo', 'soporte', ...(anexo.brazo ? ['izq', 'der'] : [])] : [])], ext = Math.max(0, +m.costados_atras || 0);
    const conBase = E.base && !quitar.includes('piso'), conTecho = E.techo && !quitar.includes('techo');
    const mat = (k, def) => limpio(m.materiales?.[k]) || def;
    // tapacanto propio del canto a la vista de una división (se suelta el material sobre el canto, clave «…|canto»)
    const cantoDe = (k) => { const c = limpio(m.materiales?.[`${k}|canto`]); return c ? { canto_color: 1, canto: c } : {}; };
    const conCanto = (n, k) => { const c = limpio(m.materiales?.[`${k}|canto`]); return c ? `${n} · tapacanto ${c}` : n; };
    // ancho × alto = medida final; cantos = cuántos cantos del largo «ancho» (arriba/abajo) y del largo «alto»
    // (izquierda/derecha) llevan tapacanto de partida. La medida de corte descuenta el espesor de cada canto.
    const add = (k, nombre, material, a, b, cantos = { ancho: 0, alto: 0 }, tipo = 'tablero', extra = {}) => {
      const rec = recorteDe(orig, k);
      if (rec) { // medidas propias (dueño, 2026-11-28): se le quita por cada lado a lo largo de sus 2 ejes
        const baja = k === 'cuerpo|fondo' ? traseraBaja(m) : 0;
        const n = (l) => rec[l], plano = planoPieza(m, { k, nombre, ...extra });
        const da = plano === 'zy' ? n('frente') + n('atras') : n('izq') + n('der'), db = plano === 'xz' ? n('frente') + n('atras') : n('sup') + n('inf');
        if (da || db) { a -= da; b -= db; nombre = `${nombre} · ${baja ? `baja ${`${r1(baja)}`.replace('.', ',')} cm` : 'medida propia'}`; }
      }
      if (a <= 0 || b <= 0) return;
      const ca = tipo === 'tablero' ? cantos.ancho : 0, cb = tipo === 'tablero' ? cantos.alto : 0;
      piezas.push({ m: m.id, k, mueble: m.nombre, nombre, material, tipo, ancho: r1(a), alto: r1(b), area: Math.round(a * b) / 1e4,
        espesor: tipo === 'cholguan' ? 3 : T * 10, cantos: { ancho: ca, alto: cb },
        corte: { ancho: r1(a), alto: r1(b) }, veta: vetaDe(a, b), ...extra });
      if (tipo === 'tablero') terminarCantos(piezas[piezas.length - 1], a, b, +extra.tapacanto_taller || 0);
    };
    // Tapacanto de una pieza ya armada: sus 4 bordes (con los colores y espesores propios), la medida de corte, los
    // metros por tono y espesor y lo que el Worker cobra (p.tc = [cm, espesor propio o 0, tono propio 'b'|'c' o '', color propio opcional]).
    const terminarCantos = (p, a, b, taller) => {
      const bordes = bordesPieza(m, p, general), tonoPieza = p.material === BLANCA && !p.canto_color ? 'blanco' : 'color';
      if (bordes.some((e) => e.mid || e.propio != null)) p.cantos_base = p.cantos;
      const lleva = (i) => (bordes[i].lleva ? 1 : 0);
      p.cantos = { ancho: lleva(0) + lleva(1), alto: lleva(2) + lleva(3) };
      p.corte = { ancho: mmHaciaAbajo(r1(a) - (bordes[2].mm + bordes[3].mm) / 10), alto: mmHaciaAbajo(r1(b) - (bordes[0].mm + bordes[1].mm) / 10) };
      const tc = new Map(), sumar = (largo, tono, mm, propio, tonoPropio, midPropio = '') => {
        canto += largo; if (tono === 'blanco') cantoBlanco += largo;
        porCanto[`${tono}|${mm}`] = (porCanto[`${tono}|${mm}`] || 0) + largo;
        const k = `${propio}|${tonoPropio}|${midPropio}`, v = tc.get(k) || [0, propio, tonoPropio, midPropio]; v[0] += largo; tc.set(k, v);
      };
      const notas = [], marcas = new Set(), deTaller = limpio(p.canto || (p.canto_color ? 'frente' : p.material));
      bordes.forEach((e, i) => {
        const lado = NOMBRE_LADO[e.lado] || e.lado;
        if (!e.lleva) { if (e.propio === 0 && (e.dePartida || e.mid)) notas.push(`sin canto ${lado}`); return; }
        sumar(i < 2 ? a : b, e.tono, e.mm, e.propio || e.elegido || 0, e.mid ? e.tono[0] : '', e.mid ? limpio(e.mid) : '');
        const grueso = e.propio && e.propio !== (e.elegido || general[e.tono]) ? ` ${textoMm(e.mm)} mm` : '';
        if (e.mid) notas.push(`canto ${lado} ${limpio(e.mid)}${grueso}`); else if (grueso) notas.push(`canto ${lado}${grueso}`);
        // distinto del tapacanto de su plancha: va marcado para elegirlo en el optimizador de Imperial
        const dePlancha = p.material === BLANCA ? 'blanco' : 'color';
        if (e.mid || e.tono !== dePlancha || e.mm !== mmDeColor(general, limpio(p.material), dePlancha)) marcas.add(`${e.tono === dePlancha && !e.mid ? '' : 'otro color '}${textoMm(e.mm)}`);
      });
      if (taller) sumar(taller, tonoPieza, mmDeColor(general, deTaller, tonoPieza), cantoElegido(general, deTaller), ''); // cantos que se enchapan en el taller (ej. el calado de la base del esquinero)
      if (tc.size) p.tc = [...tc.values()].map(([l, e, t, c]) => (c ? [r1(l), e, t, c] : [r1(l), e, t])); // 4.º: color propio del canto (para cobrar sus rollos)
      if (marcas.size) p.canto_aparte = [...marcas].join(' / ');
      if (notas.length) p.nombre = `${p.nombre} · ${notas.join(', ')}`;
    };
    const pino = (nombre, largo, k = 'pino') => {
      if (largo <= 0) return; pinos.push(largo);
      const color = m.materiales?.[claveDePieza(k)], pintar = acabadoDe(color); // pintura o tinte sobre el pino: se cobra
      piezas.push({ m: m.id, k, mueble: m.nombre, nombre, material: 'pino-1x4', tipo: 'pino', ancho: r1(largo), alto: SOPORTE, area: 0, espesor: PINO.espesor * 10, ...(pintar ? { pintar, color } : {}) });
    };
    for (const c of cajasPlacas(orig)) { // placas de 15 mm agregadas por fuera (dueño, 2026-11-28)
      const l = c.p.lado, k = `placa|${c.p.id}`, plana = l === 'sup' || l === 'inf', costado = !plana && c.x1 - c.x0 < c.z1 - c.z0; // delgada en x: se mide a lo largo del fondo
      add(k, `Placa de 15 mm agregada, ${nombrePlaca(orig, l)}`, mat(k, mat('frentes', 'frente')), r1(costado ? c.z1 - c.z0 : c.x1 - c.x0), r1(plana ? c.z1 - c.z0 : c.y1 - c.y0),
        costado ? { ancho: 0, alto: 1 } : plana ? { ancho: 1, alto: 0 } : { ancho: 0, alto: 0 }, 'tablero', plana ? { acostada: true } : costado ? { eje_z: true } : {});
    }
    if (m.tipo === 'esquinero') { // módulo esquinero: sus propias piezas (esquinero.js)
      esquineros.push(despieceEsquinero(m, { add, pino, herrajes, mat, cuerpoDef, frente: 'frente', BLANCA, cajones, colorCholguan }));
      if (orig.cubierta) { // cubierta en L como 2 rectángulos: el lado 1 completo y el resto del lado 2
        const T2 = tablero(m), fa = Math.min(+orig.fondo_a || 58, +orig.profundidad - T2 - 5), fb = Math.min(+orig.fondo_b || 58, +orig.ancho - T2 - 5);
        const artE = Array.isArray(orig.artefactos) ? orig.artefactos.filter(Boolean) : [], bajoE = artE.filter((x) => String(x.tipo).startsWith('lavaplatos') && x.montaje === 'bajo').length; // sacados (lavaplatos y encimeras sobre la L): van en la primera pieza
        // los 2 brazos de la L como tramos de cubierta, cada uno en su muro (se juntan con los basales vecinos en una
        // sola tira por muro; dueño, 2026-11-26). El brazo 1 lleva la unión del rincón (90° o 45°).
        const r = +orig.rotacion || 0, izq = orig.esquina === 'izq', W = +orig.ancho, Lb = +orig.profundidad, uv = vuelosEsquinero(orig), f = fa + T2 + uv.a;
        const vMax = Math.max(uv.a, uv.b, uv.finA, uv.finB);
        const P = (lx, lz) => { const [dx, dz] = girar(lx, lz, r); return [+orig.x + dx, +orig.z + dz]; }, alto = (+orig.elevacion || 0) + +orig.alto;
        const xB = izq ? -uv.atrasB : W + uv.atrasB; // el rincón, con lo que sale por atrás del lado 2
        segCub.push({ m: m.id, mueble: m.nombre, rot: r, a: P(izq ? xB : -uv.finA, -uv.atrasA), b: P(izq ? W + uv.finA : xB, -uv.atrasA), alto, ancho: r1(fa + T2 + uv.a + uv.atrasA), sobrepuestos: artE.filter((x) => !ARTEFACTOS[x.tipo]?.agujero).length - bajoE, bajo: bajoE, encimeras: artE.filter((x) => !String(x.tipo).startsWith('lavaplatos') && !ARTEFACTOS[x.tipo]?.agujero).length, calados: caladosDe(artE), respaldo: !!orig.cubierta_respaldo && !orig.cubierta_respaldo_sin?.a, resp_alto: orig.cubierta_respaldo && !orig.cubierta_respaldo_sin?.a ? respaldoAlto(orig) : 0, sin: sinterizada(orig) ? regruesoDe(orig) : 0, vuelo_max: vMax, union_esquina: m.id });
        segCub.push({ m: m.id, mueble: m.nombre, rot: r + (izq ? 90 : 270), a: P(xB, f), b: P(xB, Lb + uv.finB), alto, ancho: r1(fb + T2 + uv.b + uv.atrasB), sobrepuestos: 0, bajo: 0, encimeras: 0, respaldo: !!orig.cubierta_respaldo && !orig.cubierta_respaldo_sin?.b, resp_alto: orig.cubierta_respaldo && !orig.cubierta_respaldo_sin?.b ? respaldoAlto(orig) : 0, sin: sinterizada(orig) ? regruesoDe(orig) : 0, vuelo_max: vMax, esquina: m.id });
      }
      const corE = {}; for (const [l, n] of Object.entries(herrajes.correderas)) { const d = n - (h0.c[l] || 0); if (d) corE[l] = d; }
      porModulo[m.id] = { bisagras: herrajes.bisagras - h0.b, bisagras_rectas: herrajes.bisagras_rectas - h0.r, bisagras_semicurvas: herrajes.bisagras_semicurvas - h0.s, correderas: corE };
      continue;
    }

    // ---- cuerpo
    // Alto de costados y divisiones: van sobre la base y bajo el techo (si los hay)
    const hs = Hc - (conBase ? T : 0) - (conTecho ? T : 0);
    const modoCostado = m.costados || col.costados || 'frente';
    for (const [p, n] of [['izq', 'Costado izquierdo'], ['der', 'Costado derecho']]) {
      const def = modoCostado === 'frente' && (m.costados === 'frente' || costadoVisible(orig, p, modelo)) ? 'frente' : cuerpoDef;
      // costado alargado hacia atrás hasta el piso (isla con sillas): se ven también su canto trasero e inferior
      if (quitar.includes(p)) continue;
      if (isla && !partesCostado(m, p) && G > T + .05) { // isla: costado doble del grosor elegido (dueño, 2026-11-25)
        const alto = ext ? Hc : hs, fondo = ext ? r1(D + ext) : Dk, gap = r1(G - 2 * T), ext45 = 'corte a 45° adelante, en el taller';
        const fuera = mat(`cuerpo|${p}`, mat('frentes', 'frente'));
        add(`cuerpo|${p}`, `${n}: cara exterior (${ext45})`, fuera, fondo, alto, { ancho: 0, alto: 0 });
        add(`cuerpo|${p}`, `${n}: cara interior (${ext45})`, mat('cuerpo', cuerpoDef), fondo, alto, { ancho: 0, alto: 0 });
        add(`cuerpo|${p}`, `${n}: tapa adelante, del grosor de ${r1(G)} cm (45° con las caras, en el taller)`, fuera, r1(G), alto, { ancho: 2, alto: 0 });
        if (gap >= .5) { // tiras de melamina de 15 mm entre las 2 caras: arriba, abajo y adelante
          add(`cuerpo|${p}`, `${n}: separador arriba (tira entre las caras)`, mat('cuerpo', cuerpoDef), r1(fondo - T), gap, { ancho: 0, alto: 0 });
          add(`cuerpo|${p}`, `${n}: separador abajo (tira entre las caras)`, mat('cuerpo', cuerpoDef), r1(fondo - T), gap, { ancho: 0, alto: 0 });
          add(`cuerpo|${p}`, `${n}: separador adelante (tira entre las caras)`, mat('cuerpo', cuerpoDef), r1(alto - 2 * T), gap, { ancho: 0, alto: 0 });
        }
        continue;
      }
      const ps = partesCostado(m, p), vis = def === 'frente' ? ' (visible)' : '';
      if (!ps && anexo) { add(`cuerpo|${p}`, `${n} (separa el anexo del compartimento del esquinero; rebaje para sus soportes)`, mat(`cuerpo|${p}`, mat('cuerpo', cuerpoDef)), Dk, hs, { ancho: 0, alto: 1 }); continue; }
      if (!ps) { add(`cuerpo|${p}`, `${n}${vis}`, mat(`cuerpo|${p}`, mat('cuerpo', def)), (dentro || (tm && ext) ? D : Dk) + ext, ext ? Hc : hs, { ancho: ext ? 1 : 0, alto: ext ? 2 : 1 }); continue; } // alargado atrás, pasa junto a la trasera
      // Costado dividido (dueño, 2026-11-25): cada parte que queda es una pieza aparte. Canto en el borde delantero
      // (y, si se alarga atrás, también en el trasero y el inferior), igual que el costado entero.
      const bc = { y0: ext ? Z : Z + (conBase ? T : 0), y1: H - (conTecho ? T : 0), z0: tm && !ext && !dentro ? gm : (tm ? 0 : CHOLGUAN) - ext, z1: D }; // con cholguán, el costado parte delante de él
      // Borde cortado que queda a la vista (no toca otra parte), ej. el que se apoya sobre la cubierta: lleva tapacanto
      // (dueño, 2026-11-25). El que queda contra otra parte del mismo costado va sin canto.
      const rs = ps.map((q) => rectParte(q, bc));
      const cubre = (r, borde) => rs.some((o) => o !== r && (borde === 'y0' || borde === 'y1'
        ? Math.abs(o[borde === 'y0' ? 'y1' : 'y0'] - r[borde]) < .05 && Math.min(o.z1, r.z1) - Math.max(o.z0, r.z0) > (r.z1 - r.z0) / 2
        : Math.abs(o[borde === 'z0' ? 'z1' : 'z0'] - r[borde]) < .05 && Math.min(o.y1, r.y1) - Math.max(o.y0, r.y0) > (r.y1 - r.y0) / 2));
      const corte = (r, borde, alBorde) => (!alBorde && !cubre(r, borde) ? 1 : 0); // corte a la vista
      rs.forEach((r, i) => {
        const fondo = r1(r.z1 - r.z0), alto = r1(r.y1 - r.y0);
        if (fondo < .5 || alto < .5) return;
        const enAd = r.z1 >= bc.z1 - .05, enAt = r.z0 <= bc.z0 + .05, enAb = r.y0 <= bc.y0 + .05, enAr = r.y1 >= bc.y1 - .05;
        const adelante = enAd ? 1 : corte(r, 'z1', false), atras = enAt ? (ext ? 1 : 0) : corte(r, 'z0', false);
        const abajo = enAb ? (ext ? 1 : 0) : corte(r, 'y0', false), arriba = corte(r, 'y1', enAr);
        const cortados = (enAd ? 0 : adelante) + (enAt ? 0 : atras) + (enAb ? 0 : abajo) + arriba;
        add(`cuerpo|${p}`, `${n}${ps.length > 1 ? `, parte ${i + 1} de ${ps.length}` : ' (cortado)'}${vis}`, mat(`cuerpo|${p}`, mat('cuerpo', def)), fondo, alto,
          { ancho: abajo + arriba, alto: adelante + atras }, 'tablero', cortados ? { nota: `Tapacanto en ${cortados === 1 ? 'el borde cortado' : `${cortados} bordes cortados`} a la vista` } : {});
      });
    }
    // (las bases de los aéreos se ven desde abajo, pero van en blanco por decisión del estudio)
    if (conBase && !anexo) add('cuerpo|piso', 'Base', mat('cuerpo|piso', mat('cuerpo', cuerpoDef)), W, dentro && !bajaT ? D : Dk, { ancho: 1, alto: 2 }, 'tablero', isla ? { canto_color: 1 } : {});
    if (conTecho) add('cuerpo|techo', 'Techo', mat('cuerpo|techo', mat('cuerpo', cuerpoDef)), W, dentro ? D : Dk, { ancho: 1, alto: 2 });
    if (!quitar.includes('fondo') && dentro) // como un costado: sin tapacanto (se pega en el taller si hace falta)
      add('cuerpo|fondo', bajaT ? 'Trasera de melamina 15 mm (por dentro de los costados, tapa la base por detrás)' : 'Trasera de melamina 15 mm (sobre la base, por dentro de los costados)',
        mat('cuerpo|fondo', mat('cuerpo', cuerpoDef)), r1(W - (quitar.includes('izq') ? 0 : G) - (quitar.includes('der') ? 0 : G)), r1(Hc - (conTecho ? T : 0) - (conBase && !bajaT ? T : 0)));
    else if (!quitar.includes('fondo') && tm && !anexo) // isla o costados alargados: por detrás, con tapacanto en sus 4 bordes
      add('cuerpo|fondo', ext ? 'Trasera de melamina 15 mm (entre los costados alargados: tapa la base y las divisiones)' : 'Trasera de melamina 15 mm (por detrás: tapa los cantos)',
        mat('cuerpo|fondo', isla ? mat('frentes', 'frente') : mat('cuerpo', cuerpoDef)), r1(W - (ext ? 2 * G : 0)), Hc, { ancho: 2, alto: 2 });
    else if (!quitar.includes('fondo')) { // trasera de cholguán por detrás del cuerpo: tapa todos los cantos
      const f = m.materiales?.['cuerpo|fondo'] || m.materiales?.cuerpo;
      const uB = uniones.find((u) => u.B === orig); // en L: sigue y tapa el costado del mueble de la esquina (un solo corte)
      add('cuerpo|fondo', uB ? `Trasera en L (cholguán, tapa el costado de «${uB.A.nombre}»)` : 'Trasera (cholguán)', `cholguan:${colorCholguan(limpio(f))}`, W + (uB ? +uB.A.profundidad : 0), Hc, undefined, 'cholguan');
    }
    // Soportes horizontales de 10 cm entre las caras interiores de los costados
    const li = W - 2 * G; // entre las caras interiores de los costados
    // El soporte de melamina lleva tapacanto solo en el borde inferior (no costados ni borde superior)
    const matSoporte = mat('soporte', isla ? mat('frentes', 'frente') : mat('cuerpo', cuerpoDef)); // color propio del soporte (ej. coigüe); en la isla se ve entre los costados: color del frente
    const conSoporte = !quitar.includes('soporte'); // se puede quitar el soporte delantero (ej. nicho del microondas)
    if (E.clase === 'basal') {
      // en L: el delantero y el trasero se unen a 45° en la esquina (largo hasta la punta larga del inglete)
      const uL = uniones.find((u) => u.A === orig || u.B === orig), sL = uL ? soportesL(uL, PINO.espesor)[uL.A === orig ? 'A' : 'B'] : null;
      const enL = sL ? ', en L: corte a 45° en la esquina' : '';
      if (conSoporte) add('soporte|frente', `Soporte superior delantero${enL}`, matSoporte, sL ? sL.frente.largo : li, SOPORTE, { ancho: 1, alto: 0 }, 'tablero', { edges: { inf: 1 } });
      if (!anexo && enMelamina(m, 'soporte_atras')) add('soporte|atras', `Soporte superior trasero (melamina 15 mm${enL})`, mat('soporte_atras', cuerpoDef), r1(sL ? sL.atras.largo : li), SOPORTE, { ancho: 0, alto: 0 });
      else if (!anexo) pino(`Soporte superior trasero (pino${enL}${isla || tm ? ', por dentro: delante de la trasera de melamina' : ', lo tapa la trasera de cholguán'})`, r1(sL ? sL.atras.largo : li), 'soporte|atras');
    }
    if (E.clase === 'aereo') {
      if (conSoporte) add('soporte|frente', 'Soporte superior delantero', matSoporte, li, SOPORTE, { ancho: 1, alto: 0 }, 'tablero', { edges: { inf: 1 } });
      if (enMelamina(m, 'soporte_atras')) add('soporte|atras', 'Soporte superior trasero (melamina 15 mm)', mat('soporte_atras', cuerpoDef), li, SOPORTE, { ancho: 0, alto: 0 }); else pino('Soporte superior trasero (pino)', li, 'soporte|atras');
      if (enMelamina(m, 'soporte_anclaje')) add('soporte|anclaje', 'Soporte inferior trasero, anclaje al muro (melamina 15 mm)', mat('soporte_anclaje', cuerpoDef), li, SOPORTE, { ancho: 0, alto: 0 }); else pino('Soporte inferior trasero, anclaje al muro (pino)', li, 'soporte|anclaje');
    }
    // ---- divisiones verticales entre columnas: misma medida que los costados, con rebaje para los soportes
    const rebaje = isla ? 'Rebaje arriba de 10 cm: 1,5 cm adelante y 2 cm atrás (soportes); va fija a la base, la trasera y los soportes' : E.clase === 'basal' ? 'Rebaje arriba de 10 cm: 1,5 cm adelante y 2 cm atrás'
      : E.clase === 'aereo' ? 'Rebajes de 10 cm: adelante arriba 1,5 cm; atrás arriba y abajo 2 cm' : '';
    const cs = celdas(m), nCol = (m.columnas || []).length;
    // esquina con cajones escondidos: entre la placa y su puerta no va división ni repisas
    const rinc = rincones(orig, gm).filter((r) => !r.error), sinDiv = new Set(rinc.filter((r) => !r.division).map((r) => Math.min(r.col, r.puerta))), sinRep = new Set(rinc.flatMap((r) => [r.col, r.puerta]));
    for (let i = 0; i < nCol - 1; i++) if (!sinDiv.has(i)) add(`div|${i}`, conCanto(`División vertical ${i + 1}`, `div|${i}`), mat(`div|${i}`, mat('cuerpo', cuerpoDef)), Dk, hs, { ancho: 0, alto: 1 }, 'tablero', { ...(rebaje ? { nota: rebaje } : {}), ...(isla ? { canto_color: 1 } : {}), ...cantoDe(`div|${i}`) });
    // divisiones verticales cortas (secciones dentro de secciones): entre la base o la división de abajo y la de arriba
    for (const dv of divisionesV(m)) {
      const k = `div|${dv.code}`, y0 = dv.piso ? Z + (conBase ? T : 0) : dv.y0, y1 = dv.tope ? H - (conTecho ? T : 0) : dv.y1;
      add(k, conCanto('División vertical corta (entre 2 partes de una sección)', k), mat(k, mat('cuerpo', cuerpoDef)), Dk, r1(y1 - y0), { ancho: 0, alto: 1 }, 'tablero',
        { ...(dv.tope && rebaje ? { nota: rebaje } : {}), ...(isla ? { canto_color: 1 } : {}), ...cantoDe(k) });
    }

    // ---- frentes, divisiones horizontales, repisas y cajones
    const arriba = arribaFrentes(m, anexo); // descuento superior de los frentes (una sección va bajo la cubierta del esquinero)
    const yBase = conBase || Z ? Z : 0; // canto inferior de la base
    // Bisagras de cada hoja (bisagrasSeccion). La puerta que se levanta suma 2 pistones a gas por hoja (editable).
    const colgar = (c) => {
      const hojas = bisagrasSeccion(orig, c.col, c.fila);
      for (const h of hojas) { herrajes.bisagras += h.n; herrajes[PLURAL_BISAGRA[h.t]] = (herrajes[PLURAL_BISAGRA[h.t]] || 0) + h.n; }
      const f = frenteDe(m, c.col, c.fila);
      if (!hojas[0]?.abatible || f.bisagra !== 'arriba') return;
      const p = hojas.length * (f.pistones == null ? 2 : Math.max(0, Math.round(+f.pistones) || 0));
      if (p) herrajes.pistones = (herrajes.pistones || 0) + p;
    };
    const divsH = divisionesH(m); // divisiones fijas entre secciones (las mismas que dibuja el 3D)
    const bols = bolsillos(m); // puertas escondidas (dueño, 2026-11-29)
    for (const bo of bols) { // por puerta: la división del bolsillo, la tira de las bisagras y un juego de correderas (arriba y abajo)
      const k = `f|${bo.col}|${bo.fila}`, y0 = bo.piso ? Z + (conBase ? T : 0) : bo.y0, y1 = bo.tope ? H - (conTecho ? T : 0) : bo.y1, rebaje = bo.tope && E.clase === 'basal';
      add(`${k}|bolsillo`, 'Puerta escondida: división del bolsillo', mat(`${k}|bolsillo`, mat('cuerpo', cuerpoDef)), Dk, r1(y1 - y0), { ancho: 0, alto: 1 }, 'tablero', { eje_z: true, ...(rebaje ? { nota: 'Rebaje arriba de 10 cm: 1,5 cm adelante y 2 cm atrás' } : {}) });
      // tapacanto en sus 4 cantos (dueño, 2026-11-29); «tira» es el ancho de corte que pide Imperial, así que la medida final suma los 2 cantos
      const mTira = mat(`${k}|tira`, mat('cuerpo', cuerpoDef));
      add(`${k}|tira`, 'Puerta escondida: tira de las bisagras (va sobre las correderas)', mTira, r1(bo.tira + mmDeColor(general, mTira, mTira === BLANCA ? 'blanco' : 'color') / 5), r1(y1 - y0 - 1), { ancho: 2, alto: 2 }, 'tablero', { eje_z: true });
      const corr = CORREDERAS.filter((l) => l <= Dk - 2).pop() || CORREDERAS[0];
      herrajes.correderas[corr] = (herrajes.correderas[corr] || 0) + 1;
    }
    for (const c of cs) {
      const k = `f|${c.col}|${c.fila}`;
      const frente = mat(k, mat('frentes', 'frente'));
      const { y0: fy0, y1: fy1, w: fw, h: fh } = medidaFrente(m, c);
      // ancho interior de la sección (entre costados o divisiones)
      const wi = (c.x1 - c.x0) - (c.x0 < .05 ? G : T / 2) - (c.x1 > W - .05 ? G : T / 2);
      const Dr = isla && c.tipo !== 'abierto' ? Dk - T : Dk; // isla: las repisas llegan hasta la puerta empotrada
      // repisa fija = justa y atornillada; móvil = 2 mm más corta de ancho y 1 cm menos de fondo (dueño, 2026-11-25)
      const perdido = bols.filter((b) => b.col === c.col && b.fila === c.fila).reduce((s, b) => s + b.libre + T, 0), wr = wi - perdido; // las repisas no entran al bolsillo
      if (c.tipo !== 'cajon' && !sinRep.has(c.col)) nivelesRepisa(c).forEach((y, i) => { const fija = repisaFija(m, c, i);
        add(`${k}|rep|${i}`, `Repisa ${i + 1} (${fija ? 'fija, justa' : 'móvil, más corta'})`,
          mat(`${k}|rep|${i}`, mat(`${k}|rep`, mat('cuerpo', cuerpoDef))), fija ? wr : wr - .2, fija ? Dr : Dr - 1, { ancho: 1, alto: 0 }, 'tablero', fija ? {} : { movil: true }); }); // la móvil se cobra con sus soportes
      if (!anexo?.brazo && divsH.some((d) => d.col === c.col && d.fila === c.fila)) { // división fija bajo esta sección (justa, atornillada)
        add(`${k}|div`, conCanto('División horizontal (fija, justa)', `${k}|div`), mat(`${k}|div`, mat('cuerpo', cuerpoDef)), wi, Dk, { ancho: 1, alto: 0 }, 'tablero', { ...(isla ? { canto_color: 1 } : {}), ...cantoDe(`${k}|div`) });
      }
      const c4 = { ancho: 2, alto: 2 };
      if (c.tipo === 'puerta') {
        add(k, 'Puerta', frente, fw, fh, c4);
        colgar(c);
      }
      if (c.tipo === 'puerta_doble') {
        const { hojas: n, hoja: hw } = medidaFrente(m, c);
        for (let i = 0; i < n; i++) {
          add(k, `Puerta (hoja ${i + 1} de ${n})`, frente, hw, fh, c4, 'tablero', { hoja: i });
          const sinDiv = new Set(((frenteDe(m, c.col, c.fila) || {}).sin_div || []).map(Number)); // las que se quitaron: 3 mm entre hojas
          if (isla && i > 0 && !sinDiv.has(i)) add(`${k}|dh${i}`, conCanto('División entre puertas (fija a la base, la trasera y el soporte)', `${k}|dh${i}`), mat(`${k}|dh${i}`, mat(`${k}|div`, mat('cuerpo', cuerpoDef))), Dk, r1(fh + 2 * LUZ), { ancho: 0, alto: 1 }, 'tablero', { canto_color: 1, ...cantoDe(`${k}|dh${i}`) });
        }
        colgar(c);
      }
      if (c.tipo === 'panel') add(k, 'Panel fijo', frente, fw, fh, c4);
      if (c.tipo === 'cajon') {
        // hueco del cajón: sobre la base (fila de abajo) y bajo el soporte o el techo (fila de arriba)
        const y0i = c.y0 <= Z + .05 ? yBase + (conBase ? T : 0) : c.y0;
        const y1i = c.y1 >= H - .05 ? H - (E.clase === 'basal' ? SOPORTE : E.clase === 'aereo' ? SOPORTE + T : conTecho ? T : 0) : c.y1;
        const f = frenteDe(m, c.col, c.fila) || {};
        let frenteY0 = fy0, frenteY1 = fy1;
        const dentro = isla || f.montaje === 'dentro'; // la isla lleva todos sus frentes empotrados
        if (isla) { // isla: frente empotrado con la misma medida que el 3D (descuenta las divisiones de arriba y abajo)
          frenteY0 = fy0; frenteY1 = fy1;
          add(k, 'Frente de cajón (empotrado)', frente, fw, fh, c4, 'tablero', { cajon: k });
        } else if (dentro) { // frente dentro de las separaciones: 3 mm de luz contra el marco y entre cajones (1,5 mm cada uno)
          frenteY0 = c.y0 <= Z + .05 ? y0i + LUZ : c.y0 + LUZ / 2; frenteY1 = c.y1 >= H - .05 ? y1i - LUZ : c.y1 - LUZ / 2;
          add(k, 'Frente de cajón (dentro)', frente, mmAbajo(wi - 2 * LUZ), mmAbajo(frenteY1 - frenteY0), c4, 'tablero', { cajon: k });
        } else add(k, 'Frente de cajón', frente, fw, fh, c4, 'tablero', { cajon: k }); // sobre los cantos: igual que una puerta
        // caja: 12,5 mm por lado para las correderas y 2 cm menos que el fondo del cuerpo. Alto: sus costados quedan
        // 2 cm bajo el soporte de 10 cm (o el techo) en el cajón de arriba, y 2 cm bajo el canto superior del frente en los demás.
        // sobre una división fija, la caja parte desde su cara de arriba
        const sobreDiv = divsH.some((d) => divideEn(d, c, c.y0)) ? c.y0 + T / 2 : 0;
        const tope = (c.y1 >= H - .05 ? y1i : frenteY1) - 2, piso = Math.max(frenteY0, y0i, sobreDiv);
        const ac = r1(Math.max(6, tope - piso)), ic = r1(wi - 2 * 1.25), lc = r1(Dk - 2 - (dentro ? T : 0)); // largo de la caja (laterales)
        const corr = CORREDERAS.filter((l) => l <= lc).pop() || CORREDERAS[0]; // la más cercana sin pasarse de la caja
        const tablas = esTablas(f), juegos = esExtraible(f) ? 2 : 1; // tablas y especiero llevan 3 rieles (2 abajo y 1 arriba): se compran 2 juegos
        if (esBasurero(f)) herrajes.basureros = (herrajes.basureros || 0) + 1; // el herraje trae sus propias correderas y tarros
        else herrajes.correderas[corr] = (herrajes.correderas[corr] || 0) + juegos; // un par por cajón
        // Caja (dueño, 2026-11-23): sin frente interior. Los laterales van directo al frente con tarugos.
        // Fondo como bandeja: los laterales llevan una ranura de 3 × 5 mm por dentro, a 5 mm del borde inferior; el
        // fondo entra por atrás hasta topar con el frente, pasa bajo la trasera (8 mm más baja que los laterales) y se
        // atornilla hacia arriba a ella. Fondo = ancho interior + 2 × 5 mm por el largo de los laterales. Si la trasera
        // queda bajo 10 cm, Imperial la corta al mínimo y se repasa en el taller.
        const cj = { cajon: k }; // marca las piezas del cajón: el Worker aplica la mano de obra mínima por cajón
        const ranura = ' (ranura 3 × 5 mm a 5 mm del borde inferior; va al frente con tarugos)';
        const mCj = mat(`${k}|caja`, BLANCA); // (dueño, 2026-11-28) la caja toma la melamina que se le suelte
        if (esBasurero(f)) { /* basurero: sin caja, la trae el herraje (solo el frente, ya pedido arriba) */
        } else if (tablas) { // cajón vertical de tablas (dueño, 2026-11-29): base completa por debajo; sobre ella, 5 travesaños y la pieza de atrás entre ellos
          const tr = Math.max(3, +f.travesano || TRAVESANO), n = 'Cajón de tablas:';
          add(`${k}|caja`, `${n} base (completa, por debajo de todo)`, mCj, ic, lc, { ancho: 1, alto: 2 }, 'tablero', { ...cj, acostada: true });
          for (const [donde, veces, cantos] of [['de abajo (sobre la base)', 2, 1], ['del medio', 2, 2], ['de arriba (al costado o encima: se regula en el taller)', 1, 2]])
            for (let i = 0; i < veces; i++) add(`${k}|caja`, `${n} travesaño ${donde}, va al frente con tarugos`, mCj, lc, tr, { ancho: cantos, alto: 0 }, 'tablero', { ...cj, eje_z: true });
          add(`${k}|caja`, `${n} pieza de atrás (entre los travesaños)`, mCj, r1(ic - 2 * T), r1(ac - T), { ancho: 1, alto: 0 }, 'tablero', cj);
        } else if (esEspeciero(f)) { // especiero (dueño, 2026-11-29): como el de tablas, con repisas entre las barandas
          const { n: niv, tr, topa } = repartoEspeciero(f, ac - T), n = 'Especiero:';
          add(`${k}|caja`, `${n} base (completa, por debajo de todo)`, mCj, ic, lc, { ancho: 1, alto: 2 }, 'tablero', { ...cj, acostada: true });
          for (let i = 0; i < niv; i++) for (let l = 0; l < 2; l++)
            add(`${k}|caja`, `${n} travesaño de baranda, nivel ${i + 1}${i ? '' : ' (sobre la base)'}, va al frente con tarugos`, mCj, lc, tr, { ancho: i ? 2 : 1, alto: 0 }, 'tablero', { ...cj, eje_z: true });
          add(`${k}|caja`, `${n} travesaño de arriba para el riel (${topa ? 'encima: topa con la baranda del último nivel' : 'al costado o encima: se regula en el taller'})`, mCj, lc, tr, { ancho: 2, alto: 0 }, 'tablero', { ...cj, eje_z: true });
          add(`${k}|caja`, `${n} pieza de atrás (entre los travesaños, de alto completo)`, mCj, r1(ic - 2 * T), r1(ac - T), { ancho: 1, alto: 0 }, 'tablero', cj);
          for (let i = 1; i < niv; i++) add(`${k}|caja`, `${n} repisa ${i} (entre los travesaños, contra la pieza de atrás)`, mCj, r1(ic - 2 * T), r1(lc - T), { ancho: 0, alto: 0 }, 'tablero', { ...cj, acostada: true });
        } else {
          if (esTachos(f)) { // cajón con tachos (dueño, 2026-12-12): costados en 2 tiras de 10 cm, una sobre la base y otra desde los 20 cm
            for (const [i, q] of ['de abajo (sobre la base)', 'de arriba (desde los 20 cm)'].entries()) for (let l = 0; l < 2; l++) if (i === 0 || ac > 20.5) add(`${k}|caja`, `Cajón con tachos: tira ${q} del costado, va al frente con tarugos`, mCj, lc, 10, { ancho: 2, alto: 0 }, 'tablero', cj);
          } else for (let l = 0; l < 2; l++) add(`${k}|caja`, `Caja de cajón: lateral${ranura}`, mCj, lc, ac, { ancho: 1, alto: 0 }, 'tablero', cj);
          add(`${k}|caja`, 'Caja de cajón: trasera (8 mm más baja: el fondo pasa por debajo)', mCj, ic - 2 * T, r1(ac - .8), { ancho: 1, alto: 0 }, 'tablero', cj);
          const fF = m.materiales?.[`${k}|fondo`]; // fondo: cholguán de ese color, o melamina 15 mm si ese color no existe en cholguán
          if (fF && (m.fondos_melamina || []).includes(k)) add(`${k}|fondo`, 'Fondo de cajón (melamina 15 mm, atornillado bajo la caja, sin ranura)', limpio(fF), ic, lc, { ancho: 0, alto: 0 }, 'tablero', cj);
          else add(`${k}|fondo`, 'Fondo de cajón (cholguán, entra en la ranura)', `cholguan:${colorCholguan(limpio(fF))}`, r1(ic - 2 * T + 1), lc, undefined, 'cholguan', cj);
        }
        if (!esBasurero(f)) cajones.push({ m: m.id, k, corredera: corr, ...(juegos > 1 ? { juegos } : {}) });
      }
    }
    for (const r of rinc) piezasRincon(r, { id: m.id, add, mat, BLANCA, cajones, herrajes, colorCholguan });
    for (const a of apoyosBrazo(m)) { // brazo de esquinero: división del lado del rincón (solo donde algo se afirma) y su tira
      add(`brazo|${a.i}`, conCanto('División del brazo, del lado del rincón (el resto queda abierto)', `brazo|${a.i}`), mat(`brazo|${a.i}`, mat('cuerpo', cuerpoDef)), Dk, r1(a.y1 - a.y0), { ancho: 0, alto: 1 }, 'tablero',
        { eje_z: true, ...(a.tope ? { nota: 'Rebaje arriba de 10 cm: 1,5 cm adelante y 2 cm atrás' } : {}), ...cantoDe(`brazo|${a.i}`) });
      const y0 = a.piso ? yBase : a.fy0 + LUZ / 2, y1 = a.tope ? H - arriba : a.fy1 - LUZ / 2;
      if (a.tira >= .3) add(`brazo|tira${a.i}`, 'Tira de ajuste del rincón (para que el cajón no tope con el tirador de la otra puerta)', mat(`brazo|tira${a.i}`, mat('frentes', 'frente')), a.tira, mmAbajo(y1 - y0), { ancho: 2, alto: 2 });
    }
    for (const d of divsH) if (anexo?.brazo || !cs.some((c) => c.col === d.col && c.fila === d.fila)) { // división bajo una fila dividida en partes (en un brazo, todas: su largo llega a la división del rincón)
      const k = `f|${d.col}|${d.fila}|div`, ancho = (d.x1 - d.x0) - (d.x0 < .05 ? G : T / 2) - (d.x1 > W - .05 ? G : T / 2);
      add(k, conCanto('División horizontal (fija, justa)', k), mat(k, mat('cuerpo', cuerpoDef)), ancho, Dk, { ancho: 1, alto: 0 }, 'tablero', { ...(isla ? { canto_color: 1 } : {}), ...cantoDe(k) });
    }
    // ---- cubierta: largo × ancho (con vuelos), sacados de encimeras y lavaplatos, y si lleva zócalo (respaldo)
    if (m.cubierta) {
      const cb = cubiertaDe(orig), arts = Array.isArray(m.artefactos) ? m.artefactos : [];
      const bajo = arts.filter((a) => String(a.tipo).startsWith('lavaplatos') && a.montaje === 'bajo').length;
      const encimeras = arts.filter((a) => !String(a.tipo).startsWith('lavaplatos') && !ARTEFACTOS[a.tipo]?.agujero).length;
      const calados = caladosDe(arts);
      // vuelo_max: el mayor vuelo (cm) para las reglas físicas de cada material (sobre su máximo pide refuerzo o no sirve)
      const r = +m.rotacion || 0, P = (lx, lz) => { const [dx, dz] = girar(lx, lz, r); return [+orig.x + dx, +orig.z + dz]; };
      segCub.push({ m: m.id, mueble: m.nombre, rot: r, a: P(cb.x0, cb.z0), b: P(cb.x1, cb.z0), alto: (+orig.elevacion || 0) + +orig.alto, ancho: r1(cb.z1 - cb.z0), sobrepuestos: arts.filter((a) => !ARTEFACTOS[a.tipo]?.agujero).length - bajo, bajo, encimeras, calados,
        respaldo: !!m.cubierta_respaldo, resp_alto: m.cubierta_respaldo ? respaldoAlto(m) : 0, sin: sinterizada(m) ? regruesoDe(m) : 0, vuelo_max: r1(Math.max(cb.v.frente, cb.v.atras, cb.v.izq, cb.v.der)) });
    }
    // ---- zócalo: marco de pino bajo la base (frente y atrás de largo completo; costados entre ambos)
    const uA = uniones.find((u) => u.A === orig);
    if (anexo) { /* zócalo: el del esquinero */ } else if (Z > 0 && conBase && uA) { // mueble en L: un solo zócalo en L (lo lleva el de la esquina; el otro no lleva)
      const zl = zocaloL(uA, PINO.espesor), hay = Object.fromEntries(zl.placas.map((p) => [p.cara, true]));
      for (const t of zl.pino) pino(`Zócalo en L, ${t.nombre} (pino)`, r1(t.largo), 'zocalo');
      for (const p of zl.placas) piezaPlacaZocalo(add, p, NOMBRES_ZOCALO.union[p.cara], +m.zocalo || 0, cantosPlacaZocaloL(p.cara, hay), colorCholguan);
    } else if (Z > 0 && conBase && !uniones.some((u) => u.B === orig)) {
      const z = marcoZocalo(m, T);
      pino('Zócalo frente (pino)', r1(z.x1 - z.x0), 'zocalo'); pino('Zócalo atrás (pino)', r1(z.x1 - z.x0), 'zocalo');
      const hay = Object.fromEntries(z.placas.map((p) => [p.cara, true])); // placas de melamina o cholguán sobre el pino (dueño, 2026-11-29)
      for (const p of z.placas) piezaPlacaZocalo(add, p, NOMBRES_ZOCALO.recto[p.cara], +m.zocalo || 0, cantosPlacaZocalo(p.cara, hay), colorCholguan);
      pino('Zócalo costado (pino)', r1(z.z1 - z.z0 - 2 * PINO.espesor), 'zocalo'); pino('Zócalo costado (pino)', r1(z.z1 - z.z0 - 2 * PINO.espesor), 'zocalo');
    }
    // herrajes de este mueble = lo que sumó al total
    const cor = {};
    for (const [l, n] of Object.entries(herrajes.correderas)) { const d = n - (h0.c[l] || 0); if (d) cor[l] = d; }
    porModulo[m.id] = { bisagras: herrajes.bisagras - h0.b, bisagras_rectas: herrajes.bisagras_rectas - h0.r, bisagras_semicurvas: herrajes.bisagras_semicurvas - h0.s, correderas: cor,
      ...((herrajes.bisagras_curvas || 0) > h0.u ? { bisagras_curvas: herrajes.bisagras_curvas - h0.u } : {}), ...((herrajes.bisagras_180 || 0) > h0.g ? { bisagras_180: herrajes.bisagras_180 - h0.g } : {}), ...((herrajes.pistones || 0) > h0.p ? { pistones: herrajes.pistones - h0.p } : {}), ...((herrajes.basureros || 0) > h0.q ? { basureros: herrajes.basureros - h0.q } : {}) };
  }
  herrajes.pino = { tiras: tirasPino(pinos), metros: Math.round(pinos.reduce((a, b) => a + b, 0)) / 100 };
  const cubiertas = tirasCubierta(segCub), sinterizado = piezasSinterizado(cubiertas);
  // luces y anclajes de cada mueble (el Worker les pone precio)
  for (const [id, x] of Object.entries(insumosPorModulo(modelo, piezas))) porModulo[id] = { ...(porModulo[id] || {}), ...x };
  return { version: 3, piezas, herrajes, por_modulo: porModulo, cubiertas, ...(sinterizado.length ? { sinterizado } : {}), cajones, esquineros, tapacanto_m: Math.round(canto) / 100,
    tapacanto_blanco_m: Math.round(cantoBlanco) / 100, tapacanto_color_m: Math.round(canto - cantoBlanco) / 100, tapacanto_mm: general.color, tapacanto_general: { blanco: general.blanco, color: general.color },
    // lo elegido del catálogo de Imperial (dueño, 2027-01-02): con esto el Worker sabe qué plancha y qué rollo cobrar
    ...(modelo.planchas_de ? { planchas_de: modelo.planchas_de } : {}), ...(modelo.canto_de ? { canto_de: modelo.canto_de } : {}), ...(modelo.canto_auto ? { auto: true } : {}),
    tapacanto_det: Object.entries(porCanto).map(([k, v]) => ({ tono: k.split('|')[0], mm: +k.split('|')[1], m: Math.round(v) / 100 })) };
}

// Resumen por material (para el editor): m² de tablero y de cholguán, herrajes y tapacanto
export function resumenDespiece(d) {
  const porMat = {};
  for (const p of d.piezas) { const k = `${p.tipo}|${p.material}`; porMat[k] = (porMat[k] || 0) + p.area; }
  return { porMat, ...d };
}
