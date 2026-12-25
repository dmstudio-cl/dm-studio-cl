// Sitios de un mueble donde se puede dejar un electrodoméstico o un bidón (dueño, 2026-12-11): cubierta, base y repisas
// (a la vista o detrás de una puerta), cajones y las bandejas de los carros en L. Las medidas son en ejes del mueble
// (x desde su izquierda, z desde atrás, y desde su base). «mueve» = los grupos que se abren y arrastran lo que está encima.
import { CT, espesorCub, celdas, cuerpoDe, tablero, girar, cubiertaDe, nivelesRepisa, traseraPorDetras, CORREDERAS_M } from './modelo.js';
import { frenteDe } from './secciones.js';
import { rincones, HOLGURA, RETIRO } from './rincon.js';

const CERCA = 50; // cm entre el objeto y el mueble para proponer sus secciones
const r1 = (v) => Math.round(v * 10) / 10;

export function sitiosDe(modelo, m) {
  if (!m || m.artefacto) return [];
  const out = [], b = cuerpoDe(m).m, W = +m.ancho, H = +m.alto, D = +m.profundidad, T = tablero(m), id = m.id;
  const aereo = m.tipo === 'aereo' || !!m.aereo, Z = aereo ? 0 : +m.zocalo || 0;
  const add = (s) => out.push({ libre: null, mueve: [], ...s });

  if (m.cubierta) {
    const c = cubiertaDe(m);
    add({ nombre: 'Sobre la cubierta', y: H + espesorCub(m), x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1 });
  } else if (!aereo) add({ nombre: 'Encima del mueble', y: H, x0: 0, x1: W, z0: 0, z1: D });
  if (m.tipo === 'esquinero') return out;

  const zT = traseraPorDetras(m, modelo), rinc = rincones(m, zT).filter((r) => !r.error);
  const conRincon = new Set(rinc.flatMap((r) => [r.col, r.puerta]));
  const varias = (b.columnas?.length || 0) > 1;

  for (const c of celdas(m)) {
    if (conRincon.has(c.col) || c.tipo === 'panel') continue;
    const col = varias ? ` · columna ${c.col + 1}` : '';
    const abajo = c.y0 <= Z + .05, arriba = c.y1 >= H - .05, techo = arriba ? H - (aereo || m.tipo === 'torre' ? T : 0) : c.y1 - T / 2;
    const x0 = c.x0 + (c.x0 < .05 ? T : T / 2), x1 = c.x1 - (c.x1 > W - .05 ? T : T / 2);
    const sinBase = abajo && Array.isArray(m.quitar) && m.quitar.includes('piso');
    if (c.tipo === 'cajon') { // el fondo de la caja; sale con su cajón
      const fr = frenteDe(m, c.col, c.fila) || {}, lc = Math.max(10, D - (zT > .5 ? T : 0) - 2);
      const corr = CORREDERAS_M.filter((l) => l <= lc).pop() || CORREDERAS_M[0];
      const piso = (abajo ? Z + T : c.y0 + T / 2) + .5 + (fr.caja ? T : .8);
      add({ nombre: `Dentro del cajón${col}`, y: piso, libre: c.y1 - piso - 1, x0: x0 + 1.25 + T, x1: x1 - 1.25 - T, z0: D - corr + T, z1: D - T,
        mueve: [{ key: `${id}|f|${c.col}|${c.fila}`, d: { x: 0, y: 0, z: corr } }] });
      continue;
    }
    const donde = c.tipo === 'abierto' ? 'Sección abierta' : 'Detrás de la puerta';
    const base = abajo ? (sinBase ? Z : Z + T) : c.y0 + T / 2;
    const pisos = [base, ...nivelesRepisa(c).map((y) => y + T / 2)];
    pisos.forEach((y, i) => add({ nombre: `${donde}${col}: ${i ? `repisa ${i}` : 'base'}`, y, libre: (i < pisos.length - 1 ? pisos[i + 1] - T : techo) - y,
      x0, x1, z0: zT || .3, z1: D - 1 }));
  }

  for (const r of rinc.filter((q) => q.modo === 'lateral')) { // las bandejas de los 2 carros
    const { frente: fr, atras: a, yb } = r, borde = r.s > 0 ? r.esc[1] : r.esc[0], X = (u0, u1) => (r.s > 0 ? [borde + u0, borde + u1] : [borde - u1, borde - u0]); // mismas medidas que dibujarRincon
    const carro = { key: `${id}|rinc|${r.col}|carro`, d: { x: r.s * r.viaje, y: 0, z: 0 } }, H0 = HOLGURA;
    const alFrente = (k) => ({ key: `${id}|rinc|${r.col}|${k}`, d: { x: 0, y: 0, z: r.corr } });
    const fz1 = r.z1 - RETIRO, az1 = r.z0 + H0 + a.fondo;
    for (let i = 0; i < fr.n; i++) {
      const y = yb + (i * fr.alto) / fr.n + r.T, [p, q] = X(H0 + r.T, H0 + fr.ancho); // por el lado del costado no lleva pared propia
      add({ nombre: `Carro de adelante: bandeja ${i + 1}`, y, libre: fr.alto / fr.n - r.T, x0: p, x1: q, z0: fz1 - fr.fondo + r.T, z1: fz1 - r.T, mueve: [carro, alFrente('jaula')] });
    }
    for (let i = 0; i < a.n; i++) {
      const y = yb + (i * a.alto) / a.n + r.T + .5 + r.T, [p, q] = X(-a.ancho + r.T + H0, -r.T - H0);
      add({ nombre: `Carro de atrás: cajón ${i + 1}`, y, libre: a.alto / a.n - r.T - .5, x0: p + r.T, x1: q - r.T, z0: az1 - a.cajon.fondo + r.T, z1: az1 - r.T, mueve: [carro, alFrente(`e${i}`)] });
    }
  }
  return out.sort((p, q) => q.y - p.y || p.x0 - q.x0); // de arriba hacia abajo, como se mira el mueble
}

// Punto del mundo en ejes del mueble
const local = (m, x, z) => girar(x - +m.x, z - +m.z, -(+m.rotacion || 0));

// Muebles a menos de 50 cm del objeto (el más cercano y los que estén a la misma distancia, ej. el aéreo sobre su basal)
export function cercanos(modelo, o) {
  const radio = Math.min(+o.ancho || 0, +o.fondo || 0) / 2;
  const l = (modelo.modulos || []).filter((m) => !m.artefacto).map((m) => {
    const [lx, lz] = local(m, +o.x, +o.z);
    return { m, d: Math.max(0, Math.hypot(Math.max(-lx, 0, lx - +m.ancho), Math.max(-lz, 0, lz - +m.profundidad)) - radio) };
  }).filter((c) => c.d <= CERCA).sort((a, b) => a.d - b.d);
  return l.filter((c) => c.d <= (l[0]?.d ?? 0) + 5);
}

// Dónde queda el objeto en ese sitio: a lo ancho, donde se soltó (sin salirse); a lo hondo, al centro
export function ubicarEn(m, s, o) {
  const [ox] = local(m, +o.x, +o.z), medio = (+o.ancho || 0) / 2;
  const lx = s.x1 - s.x0 <= medio * 2 ? (s.x0 + s.x1) / 2 : Math.min(s.x1 - medio, Math.max(s.x0 + medio, ox));
  const [dx, dz] = girar(lx, (s.z0 + s.z1) / 2, +m.rotacion || 0);
  return { x: r1(+m.x + dx), z: r1(+m.z + dz), elevacion: r1((+m.elevacion || 0) + s.y), rotacion: +m.rotacion || 0 };
}

// Por qué no entra (vacío si entra). Se avisa, no se impide: es una referencia
export function noCabe(s, o) {
  const an = s.x1 - s.x0, fo = s.z1 - s.z0, w = +o.ancho, d = +o.fondo, f = [];
  if (s.libre != null && +o.alto > s.libre + .05) f.push(`quedan ${r1(s.libre)} cm de alto y mide ${r1(+o.alto)}`);
  if (!((w <= an + .05 && d <= fo + .05) || (d <= an + .05 && w <= fo + .05))) f.push(`el espacio es de ${r1(an)} × ${r1(fo)} cm`);
  return f.join(' · ');
}

// En qué sitio está apoyado el objeto (null en el piso o en un esquinero, cuya cubierta es una L)
export function sitioDe(modelo, o) {
  let mejor = null;
  for (const m of modelo.modulos || []) {
    if (m.artefacto || m.tipo === 'esquinero') continue;
    const y = (+o.elevacion || 0) - (+m.elevacion || 0), [lx, lz] = local(m, +o.x, +o.z);
    if (y < 0) continue;
    for (const s of sitiosDe(modelo, m)) {
      if (Math.abs(s.y - y) >= .3 || lx < s.x0 - .1 || lx > s.x1 + .1 || lz < s.z0 - 1 || lz > s.z1 + 1) continue;
      const d = Math.hypot(lx - (s.x0 + s.x1) / 2, lz - (s.z0 + s.z1) / 2);
      if (!mejor || d < mejor.d) mejor = { m, s, d, lx, y, lz };
    }
  }
  return mejor;
}

// Al centro de ese sitio (a lo ancho y a lo hondo), sin girarlo ni cambiar su altura
export function centrarEn(m, s) {
  const [dx, dz] = girar((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, +m.rotacion || 0);
  return { x: r1(+m.x + dx), z: r1(+m.z + dz) };
}

// El sitio móvil (cajón o carro) sobre el que está el objeto, para que salga con él al abrirlo
export function apoyoMovil(modelo, o) {
  const a = sitioDe(modelo, o);
  return a?.s.mueve.length ? { m: a.m, mueve: a.s.mueve, lx: a.lx, y: a.y, lz: a.lz } : null;
}
