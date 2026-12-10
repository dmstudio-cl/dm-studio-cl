// Repisas que el cliente puede sumar o quitar en el portal (dueño, 2026-12-10): puertas y secciones abiertas de basales,
// aéreos y torres, y las repisas en L (2a, 2c) o en trapecio (space corner) de los esquineros. Quedan fuera cajones, sets
// (tablas, especiero, puerta escondida, rincón). Entre repisas deben quedar al menos 20 cm libres.
// Precio «solo sube»: agregar cobra; quitar no descuenta (lo aplica el Worker con las piezas de opcionesRepisas).
import { celdas, cuerpoDe, tablero, esEscondida, esExtraible } from './modelo.js';
import { frenteDe } from './secciones.js';
import { geoEsquinero, ventana, repisasL, repisasTrap } from './esquinero.js';
import { rincones } from './rincon.js';

export const LIBRE_MIN = 20;
const maximo = (alto, T, base, tope = 8) => Math.max(base, Math.min(tope, Math.floor((alto - LIBRE_MIN) / (LIBRE_MIN + T))));
const NOMBRES = { puerta: 'Puerta', puerta_doble: 'Puertas', abierto: 'Abierto' };

// [{ key: 'idMueble|col|fila' | 'idMueble|L' | 'idMueble|T', nombre, base, max }]
export function repisasEditables(o) {
  if (!o || o.artefacto || !o.id) return [];
  if (o.tipo === 'esquinero') {
    const sol = o.solucion;
    if (!['2a', '2c', '3'].includes(sol)) return [];
    const g = geoEsquinero(o), trap = sol === '3', v = ventana(g, trap ? [] : ['a', 'b']);
    if (!v) return [];
    const base = trap ? repisasTrap(o) : repisasL(o), max = maximo(v[1] - v[0], g.T, base, 4);
    return max ? [{ key: `${o.id}|${trap ? 'T' : 'L'}`, nombre: trap ? 'Compartimentos del esquinero' : 'Repisas en L del esquinero', base, max }] : [];
  }
  const m = cuerpoDe(o).m, T = tablero(m), enRincon = new Set(rincones(o, 0).filter((r) => !r.error).flatMap((r) => [r.col, r.puerta]));
  const lista = celdas(m).filter((c) => {
    const f = frenteDe(m, c.col, c.fila);
    return f && NOMBRES[c.tipo] && !enRincon.has(c.col) && !esEscondida(f) && !esExtraible(f);
  }).map((c) => ({ c, key: `${o.id}|${c.col}|${c.fila}`, base: c.repisas, max: maximo(c.h, T, c.repisas) })).filter((x) => x.max);
  return lista.map(({ c, key, base, max }, i) => ({ key, base, max, nombre: `${NOMBRES[c.tipo]}${lista.length > 1 ? ` ${i + 1}` : ''} · ${Math.round(c.w)} × ${Math.round(c.h)} cm` }));
}

// Los muebles con las repisas elegidas (sel = { key: cantidad }); solo copia los que cambian.
export function aplicarRepisas(modulos, sel) {
  const porMueble = {};
  for (const [key, n] of Object.entries(sel || {})) { const [id, a, b] = key.split('|'); (porMueble[id] ||= []).push({ a, b, n: Math.max(0, Math.min(8, Math.round(+n) || 0)) }); }
  return (modulos || []).map((o) => {
    const cambios = porMueble[o?.id]; if (!cambios) return o;
    const m = JSON.parse(JSON.stringify(o));
    for (const { a, b, n } of cambios) {
      if (a === 'L') m.repisas_l = n;
      else if (a === 'T') m.repisas_trap = n;
      else { const f = frenteDe(m, +a, Number.isNaN(+b) ? b : +b); if (f) f.repisas = n; }
    }
    return m;
  });
}

// Lo que el Worker necesita para cobrarlas, calculado al pasar al estudio: por sección, su base y máximo y, para cada
// cantidad mayor que la base, las piezas que se suman y las que salen (despiece de ese mueble con y sin ellas).
export function opcionesRepisas(modelo, despiece, ids) {
  const out = {}, firma = (p) => `${p.k}|${p.tipo}|${p.material}|${p.ancho}|${p.alto}`;
  const resta = (a, b) => { const n = new Map(); for (const p of b) n.set(firma(p), (n.get(firma(p)) || 0) + 1);
    return a.filter((p) => { const k = firma(p), q = n.get(k) || 0; if (q) { n.set(k, q - 1); return false; } return true; }); };
  for (const o of modelo.modulos || []) {
    if (ids && !ids.includes(o?.id)) continue;
    const secciones = repisasEditables(o); if (!secciones.length) continue;
    const piezas = (mod) => despiece({ ...modelo, modulos: [mod] }).piezas, antes = piezas(o);
    for (const s of secciones) {
      const niveles = {};
      for (let n = s.base + 1; n <= s.max; n++) {
        const ahora = piezas(aplicarRepisas([o], { [s.key]: n })[0]);
        niveles[n] = { add: resta(ahora, antes), quita: resta(antes, ahora).map((p) => ({ m: p.m, k: p.k, ancho: p.ancho, alto: p.alto })) };
      }
      out[s.key] = { base: s.base, max: s.max, niveles };
    }
  }
  return out;
}
