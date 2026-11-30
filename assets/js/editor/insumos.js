// Insumos que se cuentan solos desde el modelo (dueño, 2026-11-30) y gastos fijos de cada proyecto. El editor publica
// las medidas de cada mueble y el Worker las cobra con los precios de la Configuración de precios:
//  - tira LED y su perfil, por el largo de cada luz;
//  - un conector y un interruptor por tramo de luz: los muebles seguidos con luz abajo (o encima) a la misma altura
//    comparten uno; cada luz interior, lateral, trasera o de cubierta lleva el suyo;
//  - soportes en cada repisa móvil (4) y un anclaje a muro cada 40 cm de mueble aéreo; ambos se compran por bolsa entera.
import { celdas, claveDePieza, brazosEsquinero, huella, nivelesRepisa, tablero, cuerpoDe } from './modelo.js';
import { geoEsquinero } from './esquinero.js';

export const SOPORTES_POR_REPISA = 4, ANCLAJE_CADA_CM = 40, ANCLAJES_POR_BOLSA = 10, SOPORTES_POR_BOLSA = 50;
const TOL = 1.5; // cm: hasta aquí dos muebles se consideran seguidos
const r1 = (v) => Math.round(v * 10) / 10;
const minimo = (v) => Math.max(10, v);

// Largo (cm) de la tira de una luz: el mismo con que se dibuja
export function largoLuz(orig, L, piezas = []) {
  const m = cuerpoDe(orig).m, W = +m.ancho, H = +m.alto, D = +m.profundidad, en = String(L.en || '');
  const Z = m.tipo === 'aereo' ? 0 : (+m.zocalo || 0), lado = L.lado || 'arriba';
  if (en === 'modulo') {
    if (m.tipo === 'esquinero') {
      if (L.lado !== 'abajo' && L.lado !== 'arriba') return 0;
      const g = geoEsquinero(m);
      return r1(minimo(g.xb + 5 + .6 - 2) + minimo(g.L - 2 - (g.fa - 5))); // los 2 brazos de la L
    }
    return r1(minimo(L.lado === 'izq' || L.lado === 'der' ? H - Z : W - 4));
  }
  if (en === 'cubierta') return r1(minimo((L.lado === 'izq' || L.lado === 'der' ? D : W) - 4));
  if (en.startsWith('f|')) {
    const [, col, fila] = en.split('|').map(Number), k = celdas(m).find((x) => x.col === col && x.fila === fila);
    if (!k) return 0;
    const T = tablero(m);
    if (L.lado === 'izq' || L.lado === 'der') { const n = nivelesRepisa(k).length; return r1(minimo((k.y1 - k.y0 - T - n * T) / (n + 1) - 1)); }
    return r1(minimo(k.x1 - k.x0 - T - (L.lado === 'atras' ? 2 : 1)));
  }
  if (!en.startsWith('p:')) return 0;
  const ref = en.slice(2);
  if (m.tipo === 'esquinero' && /^cuerpo\|(piso|techo)/.test(ref) && (L.cara === 'top' || L.cara === 'bottom')) { // la tira en L
    return r1(brazosEsquinero(orig, { y: 0, h: 1.5 }, L).reduce((s, b) => s + minimo(((b.eje === 0) !== !!L.giro ? b.w : b.d) - 2), 0));
  }
  const k = claveDePieza(ref), p = piezas.find((x) => x.m === orig.id && x.k === k && x.tipo !== 'pino');
  if (p) return r1(minimo((L.giro ? Math.min(p.ancho, p.alto) : Math.max(p.ancho, p.alto)) - 2));
  return /^(cuerpo\|(piso|techo|izq|der|fondo)|f\||placa)/.test(ref) ? 0 : r1(minimo(W - 4)); // placa quitada: sin luz
}

// Luces que corren de un mueble al de al lado: las de abajo y las de encima
function corrida(L) {
  const en = String(L.en || '');
  if (en === 'modulo') return L.lado === 'abajo' ? 'bajo' : L.lado === 'arriba' ? 'sobre' : null;
  if (/^p:cuerpo\|piso/.test(en) && L.cara === 'bottom') return 'bajo';
  if (/^p:cuerpo\|techo/.test(en) && L.cara === 'top') return 'sobre';
  return null;
}
const caja = (m) => { const p = huella(m); return { x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])) }; };
function seguidos(a, b) { // se tocan por un lado (no solo por una punta)
  const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
  return (gx <= TOL && gz < -1) || (gz <= TOL && gx < -1);
}

// { idMueble: { led_cm, led_tramos: [id], anclajes: [largo en cm] } }
export function insumosPorModulo(modelo, piezas = []) {
  const out = {}, de = (id) => (out[id] ||= {}), marcas = [];
  for (const m of modelo.modulos || []) {
    if (!m || m.artefacto) continue;
    if (m.tipo === 'aereo' || (m.tipo === 'esquinero' && m.aereo)) de(m.id).anclajes = m.tipo === 'esquinero' ? [+m.ancho, +m.profundidad] : [+m.ancho];
    (m.luces || []).forEach((L, i) => {
      if (!L) return;
      const largo = largoLuz(m, L, piezas); if (!largo) return;
      const x = de(m.id); x.led_cm = r1((x.led_cm || 0) + largo);
      const tipo = corrida(L);
      if (!tipo) { (x.led_tramos ||= []).push(`${m.id}|${L.id || i}`); return; }
      if (marcas.some((k) => k.id === m.id && k.tipo === tipo)) return;
      marcas.push({ id: m.id, tipo, nivel: (+m.elevacion || 0) + (tipo === 'sobre' ? +m.alto : 0), caja: caja(m), grupo: null });
    });
  }
  for (const k of marcas) { // cada tramo: las marcas del mismo tipo y altura que se van tocando
    if (k.grupo) continue;
    k.grupo = `${k.tipo}|${k.id}`;
    const cola = [k];
    while (cola.length) {
      const a = cola.pop();
      for (const b of marcas) if (!b.grupo && b.tipo === a.tipo && Math.abs(a.nivel - b.nivel) <= 2 && seguidos(a.caja, b.caja)) { b.grupo = k.grupo; cola.push(b); }
    }
  }
  for (const k of marcas) (de(k.id).led_tramos ||= []).push(k.grupo);
  return out;
}

// Totales para la lista de materiales (h = herrajes de la Configuración de precios)
export function resumenInsumos(d, h = {}) {
  const mods = Object.values(d.por_modulo || {}), cada = +h.anclaje_cada_cm || ANCLAJE_CADA_CM;
  const repisas = (d.piezas || []).filter((p) => p.movil).length;
  const anclajes = mods.flatMap((x) => x.anclajes || []).reduce((s, l) => s + Math.ceil(l / cada), 0), porBolsa = +h.anclajes_por_bolsa || ANCLAJES_POR_BOLSA;
  const soportes = repisas * (+h.soportes_por_repisa || SOPORTES_POR_REPISA), soportesPorBolsa = +h.soportes_por_bolsa || SOPORTES_POR_BOLSA;
  return {
    led_m: mods.reduce((s, x) => s + (+x.led_cm || 0), 0) / 100,
    tramos: new Set(mods.flatMap((x) => x.led_tramos || [])).size,
    repisas, soportes, soportesPorBolsa, bolsasSoportes: Math.ceil(soportes / soportesPorBolsa),
    anclajes, porBolsa, bolsas: Math.ceil(anclajes / porBolsa),
  };
}

// Gastos fijos que al proyecto le faltan en «Costos internos» (se reconocen por su palabra clave)
const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function gastosQueFaltan(costos, gastos) {
  return (gastos || []).filter((g) => g?.item && !(costos || []).some((c) => normal(c.item).includes(normal(g.clave || g.item))))
    .map((g) => ({ item: g.item, cantidad: +g.cantidad || 1, unitario: +g.unitario || 0, por_melamina: false }));
}
