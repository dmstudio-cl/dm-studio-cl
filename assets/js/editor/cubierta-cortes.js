// Cortes de la cubierta (dueño, 2026-12-10): de las tiras del despiece salen las piezas y los cortes entre ellas
// (unión del rincón en 90° o 45°, largo sobre el máximo del material y cambio de color). En el estudio se elige un
// corte y se borra (Supr): las dos piezas quedan como una; o se eligen piezas seguidas y se fusionan (fusionarPiezas). Lo usan el estudio y la lámina «Cubiertas».
// Solo dibuja y mide: no cambia el precio.
import { girar, artefactosDe } from './modelo.js';
import { ARTEFACTOS, caladosDeArtefacto } from './artefactos.js';

export const slugCub = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const r1 = (v) => Math.round(v * 10) / 10;
export const cmCub = (v) => String(r1(v)).replace('.', ',');
// Un calado queda a 15 cm o más de una unión (manual de encimeras; la estructura va antes que la estética, dueño 2026-12-10)
const LIBRE_CALADO = 15;
// Calados de un mueble en cm del plano: la cuba de cada lavaplatos y el hueco de cada encimera
function caladosEnPlano(m) {
  return artefactosDe(m).flatMap((a) => {
    const def = ARTEFACTOS[a.tipo];
    const cajas = def?.cubas || def?.agujero ? caladosDeArtefacto(a, def).map((c) => [a.x0 + c.x0, a.x0 + c.x1, a.z0 + c.z0, a.z0 + c.z1]) : [[a.x0, a.x1, a.z0, a.z1]];
    return cajas.map(([x0, x1, z0, z1]) => Object.assign([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const [dx, dz] = girar(x, z, +m.rotacion || 0); return [+m.x + dx, +m.z + dz]; }),
      { cuba: !!def?.cubas, agujero: !!def?.agujero, nombre: def?.nombre || 'Artefacto' }));
  });
}
// distancia de una línea (p0-p1) a un calado (su caja)
function distancia(p0, p1, hueco) {
  const xs = hueco.map((q) => q[0]), zs = hueco.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  let min = Infinity;
  for (let i = 0; i <= 40; i++) { const x = p0[0] + (p1[0] - p0[0]) * i / 40, z = p0[1] + (p1[1] - p0[1]) * i / 40; min = Math.min(min, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))); }
  return min;
}

// Color y material de la cubierta de un mueble: la que eligió el cliente, la del mueble o la del proyecto
export function colorDeMueble(modelo, mid, { cfg = null, seleccion = null } = {}) {
  const m = modelo.modulos.find((x) => x.id === mid), lista = cfg?.cubiertas || [];
  const id = seleccion?.cubiertas_mueble?.[mid] || (!seleccion?.cubierta_propia && m?.cubierta_mat) || seleccion?.cubierta || modelo.cubierta_inicial || '';
  const c = lista.find((x) => slugCub(x.nombre) === slugCub(id)) || null;
  return { id: c ? slugCub(c.nombre) : id, color: c, material: (cfg?.cubiertas_materiales || []).find((x) => x.id === c?.material) || null };
}

// punto del plano (x, z) a partir de «u» (a lo largo) y «v» (desde la línea de atrás) de una tira girada «rot»
const punto = (rot, u, v) => girar(u, v, rot);
const normal = (rot) => { const a = rot * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; };
// cruce de la línea v = va de una tira con la línea v = vb de otra
function cruce(ra, va, rb, vb) {
  const [a, b] = normal(ra), [c, d] = normal(rb), det = a * d - b * c;
  return Math.abs(det) < 1e-6 ? null : [(va * d - b * vb) / det, (a * vb - va * c) / det];
}

// Piezas «seguidas» (dueño, 2026-12-14): a menos de 5 cm una de otra se pueden fusionar en una sola losa
export const JUNTO = 5;
export const MIN_PIEZA = 10; // una pieza de cubierta no baja de 10 cm entre cortes
const aSegmento = ([x, z], [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
function separacionPol(A, B) {
  if (A.some((q) => dentro(q, B)) || B.some((q) => dentro(q, A))) return 0;
  let min = Infinity;
  for (const [P, Q] of [[A, B], [B, A]]) for (const q of P) Q.forEach((a, i) => { min = Math.min(min, aSegmento(q, a, Q[(i + 1) % Q.length])); });
  return min;
}
// distancia entre 2 grupos de rectángulos (o polígonos) de cubierta
export const separacion = (ra, rb) => { const pol = (r) => (Array.isArray(r) ? r : esquinas(r)); let min = Infinity; for (const a of ra) for (const b of rb) min = Math.min(min, separacionPol(pol(a), pol(b))); return min; };
// 2 tramos de la misma línea con un espacio entre ellos: la losa fusionada lo cubre (es una sola pieza)
function puente(ra, rb) {
  for (const a of ra) for (const b of rb) {
    if (a.rot !== b.rot || Math.abs(a.v - b.v) > .5) continue;
    const [i, d] = a.s1 <= b.s0 + .01 ? [a, b] : b.s1 <= a.s0 + .01 ? [b, a] : [];
    if (i && d.s0 - i.s1 > .01 && d.s0 - i.s1 < JUNTO) i.s1 = d.s0;
  }
}

export function cortesCubierta(modelo, d, { cfg = null, seleccion = null, fusiones = modelo.cubierta_fusiones || [] } = {}) {
  const base = [], cortes = [], quitados = new Set(fusiones);
  const col = (mid) => colorDeMueble(modelo, mid, { cfg, seleccion });
  const huecos = new Map(modelo.modulos.map((m) => [m.id, caladosEnPlano(m)]));
  (d.cubiertas || []).forEach((t) => {
    if (!t.geo || !t.partes?.length) return;
    const { rot, v } = t.geo, rec = modelo.cubierta_cortes?.recortes?.[`ext:${t.partes[0].m}:${rot}:${v}`]; // extremo recortado a mano (dueño, 2026-12-29)
    let partes = [...t.partes].sort((a, b) => a.s0 - b.s0).map((p) => ({ ...p }));
    if (rec) { // el largo de la cubierta lo decide el estudio, no el mueble: se acorta o se alarga por cualquiera de sus extremos
      partes = partes.filter((p) => p.s1 > +rec.a + .5 && p.s0 < +rec.b - .5);
      if (partes.length) { partes[0].s0 = +rec.a; partes[partes.length - 1].s1 = +rec.b; }
    }
    if (!partes.length) return;
    // tramos del mismo color: entre 2 colores el corte es obligado
    const tramos = [];
    for (const p of partes) {
      const c = col(p.m), u = tramos[tramos.length - 1];
      if (u && u.partes[0].m !== p.m && p.s1 <= u.b + .5) continue; // entera bajo la cubierta anterior: no hay nada que cortar
      // una cubierta por módulo (dueño, 2026-12-14): se unen solo a mano («Editar» → «Fusionar» en la lámina)
      if (u && u.id === c.id && u.partes.every((q) => q.m === p.m)) { u.b = Math.max(u.b, p.s1); u.partes.push(p); }
      else tramos.push({ id: c.id, c, a: u ? Math.min(Math.max(u.b, p.s0), p.s1 - 1) : p.s0, b: p.s1,
      partes: [p], color: !!u && u.id !== c.id, antes: u?.partes[0].m });
    }
    // Los cortes mandan, no los muebles (dueño, 2026-12-29): en la tira, las piezas son los espacios entre cortes y cada pieza toma
    // lo que haya bajo ella (de 1 o varios muebles). Se mueven los cortes entre muebles y los de largo (cubierta_cortes.mover[id])
    // y se agregan otros (cubierta_cortes.extra); solo el cambio de color queda fijo. Entre cortes, 10 cm o más.
    const mov = modelo.cubierta_cortes?.mover || {}, puntos = [];
    tramos.forEach((tr, ti) => {
      const largo = tr.b - tr.a, lmax = +tr.c.material?.largo_max_sin_union || 0;
      const n = lmax && largo + 2 > lmax ? Math.floor((largo + 2) / lmax) : 0; // misma cuenta que el precio
      const bordes = tr.partes.flatMap((p) => [p.s0, p.s1]).filter((x) => x > tr.a + 1 && x < tr.b - 1);
      // zonas a lo largo de la tira donde no puede caer un corte (a menos de 15 cm de un calado)
      const zonas = tr.partes.flatMap((p) => huecos.get(p.m) || []).map((h) => { const us = h.map(([x, z]) => girar(x, z, -rot)[0]); return [Math.min(...us) - LIBRE_CALADO, Math.max(...us) + LIBRE_CALADO]; });
      const libre = (x) => zonas.every(([a, b]) => x <= a + .05 || x >= b - .05);
      // primero lo que se puede (máximo del material y calados), después la estética: partes iguales, arrimado al encuentro de 2 muebles
      const donde = [];
      for (let k = 1; k <= n; k++) {
        const ideal = tr.a + largo * k / (n + 1), prev = donde[k - 2] ?? tr.a;
        const sirve = (x) => libre(x) && x - prev > 20 && x - prev <= lmax && tr.b - x > 20 && tr.b - x <= lmax * (n - k + 1);
        const cerca = (lista) => lista.filter(sirve).sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal))[0];
        donde.push(cerca(bordes) ?? cerca([ideal, ...zonas.flat()]) ?? ideal); // si nada sirve, queda a la mitad y se avisa
      }
      const m0 = tr.partes[0].m;
      if (ti > 0) puntos.push({ id: tr.color ? `color:${m0}:0` : `modulo:${tr.antes}|${m0}`, x: tr.a, tipo: tr.color ? 'material' : 'modulo', fijo: tr.color });
      donde.forEach((x0, i) => puntos.push({ id: `largo:${m0}:${i + 1}`, x: x0, tipo: 'largo', auto: true }));
    });
    const lo = tramos[0].a, hi = Math.max(...tramos.map((q) => q.b));
    for (const e of modelo.cubierta_cortes?.extra || []) if (e && +e.rot === rot && Math.abs(+e.v - v) < .6 && +e.s > lo + MIN_PIEZA && +e.s < hi - MIN_PIEZA) puntos.push({ id: String(e.id), x: +e.s, tipo: 'largo', manual: true });
    for (const p of puntos) { const x = +mov[p.id]; if (!p.fijo && x > lo + MIN_PIEZA && x < hi - MIN_PIEZA) p.x = x; }
    puntos.sort((p, q) => p.x - q.x);
    const limites = [lo, ...puntos.map((p) => p.x), hi];
    let anterior = null;
    limites.slice(1).forEach((hasta, k) => {
      const desde = limites[k], medio = (desde + hasta) / 2;
      const rects = partes.filter((p) => p.s1 > desde + .5 && p.s0 < hasta - .5).map((p) => ({ m: p.m, rot, v, s0: Math.max(p.s0, desde), s1: Math.min(p.s1, hasta), ancho: p.ancho, p }));
      if (!rects.length) return;
      const tr = tramos.find((q) => medio >= q.a - .01 && medio <= q.b + .01) || tramos[0];
      const pieza = { rects, color: tr.c };
      base.push(pieza);
      if (anterior) {
        const pt = puntos[k - 1], ancho = Math.max(...rects.map((r) => r.ancho));
        cortes.push({ id: pt.id, tipo: pt.tipo, grados: '90', fijo: !!pt.fijo, p0: punto(rot, desde, v), p1: punto(rot, desde, v + ancho), a: anterior, b: pieza,
          s: desde, ini: lo, fin: hi, prevX: limites[k - 1] ?? lo, nextX: limites[k + 1] ?? hi, rot, v, movible: !pt.fijo, manual: !!pt.manual });
      }
      anterior = pieza;
    });
  });
  // rincón de cada esquinero: el brazo 2 parte donde termina el fondo del brazo 1
  for (const a of base) for (const ra of a.rects) {
    const e = ra.p.union_esquina; if (!e) continue;
    for (const b of base) for (const rb of b.rects) {
      if (rb.p.esquina !== e || cortes.some((c) => c.id === `rincon:${e}`)) continue;
      const local = (u) => girar(...punto(rb.rot, u, rb.v), -ra.rot)[1] - (ra.v + ra.ancho);
      const u = Math.abs(local(rb.p.s0)) <= Math.abs(local(rb.p.s1)) ? rb.p.s0 : rb.p.s1;
      if (Math.abs(local(u)) > 2 || u < rb.s0 - 1 || u > rb.s1 + 1) continue; // este tramo no es el del rincón
      const mt = a.color.material, grados = mt?.permite_union_45 === false ? '90' : (seleccion?.union_cubierta || modelo.union_cubierta) === '45' ? '45' : '90';
      const afuera = grados === '45' && cruce(ra.rot, ra.v, rb.rot, rb.v), adentro = grados === '45' && cruce(ra.rot, ra.v + ra.ancho, rb.rot, rb.v + rb.ancho);
      cortes.push({ id: `rincon:${e}`, tipo: 'rincon', grados, fijo: a.color.id !== b.color.id, a, b,
        p0: afuera || punto(rb.rot, u, rb.v), p1: adentro || punto(rb.rot, u, rb.v + rb.ancho) });
    }
  }
  // clave de cada pieza de partida: el mueble donde empieza y su orden (así una fusión guardada sigue valiendo)
  const vistos = new Map();
  for (const p of base) { const m = p.rects[0]?.m, k = vistos.get(m) || 0; vistos.set(m, k + 1); p.clave = `${m}:${k}`; }
  // piezas finales: las que ya no tienen corte entre sí se juntan
  const padre = new Map(base.map((p) => [p, p])), raiz = (p) => { while (padre.get(p) !== p) p = padre.get(p); return p; };
  for (const c of cortes) { c.fusionado = !c.fijo && quitados.has(c.id); if (c.fusionado) padre.set(raiz(c.b), raiz(c.a)); }
  // fusiones de 2 piezas seguidas sin corte entre ellas (dueño, 2026-12-14): tiras distintas a menos de 5 cm, del mismo color
  for (const f of quitados) {
    if (!String(f).startsWith('par:')) continue;
    const [ka, kb] = String(f).slice(4).split('|'), a = base.find((p) => p.clave === ka), b = base.find((p) => p.clave === kb);
    if (!a || !b || a === b || a.color.id !== b.color.id || separacion(a.rects, b.rects) >= JUNTO) continue; // el modelo cambió: ya no vale
    puente(a.rects, b.rects); padre.set(raiz(b), raiz(a));
  }
  const grupos = new Map();
  for (const p of base) { const k = raiz(p); const g = grupos.get(k) || grupos.set(k, { rects: [], color: k.color, claves: [] }).get(k); g.rects.push(...p.rects); g.claves.push(p.clave); }
  const piezas = [...grupos.values()].map((g, i) => {
    const porGiro = new Map();
    for (const r of g.rects) { const q = porGiro.get(r.rot) || { rot: r.rot, v: r.v, s0: r.s0, s1: r.s1, ancho: r.ancho }; q.s0 = Math.min(q.s0, r.s0); q.s1 = Math.max(q.s1, r.s1); q.ancho = Math.max(q.ancho, r.ancho); porGiro.set(r.rot, q); }
    const lados = [...porGiro.values()].map((q) => ({ ...q, largo: r1(q.s1 - q.s0) })).sort((a, b) => b.largo - a.largo);
    const lmax = +g.color.material?.largo_max_sin_union || 0;
    return { nombre: `C${i + 1}`, rects: g.rects, claves: g.claves, lados, color: g.color, enL: lados.length > 1,
      medida: lados.map((q) => `${cmCub(q.largo)} × ${cmCub(q.ancho)}`).join(' + '),
      calados: [...new Set(g.rects.map((r) => r.p))].flatMap((p) => p.calados || []),
      aviso: lmax && lados.some((q) => q.largo + 2 > lmax) ? `pasa el máximo sin unión (${cmCub(lmax)} cm)` : '' };
  });
  for (const c of cortes) {
    c.entre = [c.a, c.b].map((p) => piezas.find((q) => q.rects.includes(p.rects[0]))?.nombre || '');
    delete c.a; delete c.b;
    c.aviso = !c.fusionado && [...huecos.values()].flat().some((h) => distancia(c.p0, c.p1, h) < LIBRE_CALADO - .1) ? `a menos de ${LIBRE_CALADO} cm de un calado` : '';
  }
  const todos = [...huecos.values()].flat();
  for (const p of piezas) formaDe(p, piezas, cortes, todos);
  for (const p of piezas) { // el largo real de una pieza recta cuenta la punta del inglete
    if (p.enL || !p.lados[0]) continue;
    const q = p.lados[0], us = p.poligonos.flat().map(([x, z]) => girar(x, z, -q.rot)[0]);
    q.s0 = Math.min(...us); q.s1 = Math.max(...us); q.largo = r1(q.s1 - q.s0);
    p.medida = `${cmCub(q.largo)} × ${cmCub(q.ancho)}`;
    const lmax = +p.color.material?.largo_max_sin_union || 0;
    p.aviso = lmax && q.largo > lmax ? `pasa el máximo sin unión (${cmCub(lmax)} cm)` : '';
  }
  return { piezas, cortes };
}

// Fusionar varias piezas elegidas en la planta (dueño, 2026-12-14): deben ser del mismo color y estar seguidas (cada una a
// menos de 5 cm de otra de las elegidas). Entre 2 piezas con corte se quita el corte (también el del rincón en 45°: son
// 2 piezas, una hacia cada lado); sin corte entre ellas (tiras distintas) se guarda el par «par:<clave>|<clave>».
// Devuelve la lista nueva de fusiones o { error }.
export function fusionarPiezas(modelo, d, nombres, opciones = {}) {
  const fusiones = [...(opciones.fusiones || modelo.cubierta_fusiones || [])].map(String);
  const { piezas, cortes } = cortesCubierta(modelo, d, { ...opciones, fusiones });
  const sel = [...new Set(nombres)].map((n) => piezas.find((p) => p.nombre === n)).filter(Boolean);
  if (sel.length < 2) return { error: 'Elige 2 o más cubiertas para fusionarlas.' };
  const distintas = sel.find((p) => p.color.id !== sel[0].color.id);
  if (distintas) return { error: `${sel[0].nombre} y ${distintas.nombre} son de distinto color: no pueden ser una sola losa.` };
  // une las elegidas en cadena (cada una con la más cercana ya unida) y revisa que todas queden seguidas
  const unidas = [sel[0]], pares = [];
  while (unidas.length < sel.length) {
    let mejor = null;
    for (const a of unidas) for (const b of sel) if (!unidas.includes(b)) { const sep = separacion(a.rects, b.rects); if (!mejor || sep < mejor.sep) mejor = { a, b, sep }; }
    if (mejor.sep >= JUNTO) return { error: `${mejor.b.nombre} no está seguida de ${unidas.map((p) => p.nombre).join(', ')}: hay ${cmCub(mejor.sep)} cm entre ellas (máximo ${JUNTO} cm).` };
    unidas.push(mejor.b); pares.push(mejor);
  }
  for (const { a, b } of pares) {
    const c = cortes.find((x) => !x.fusionado && x.entre.includes(a.nombre) && x.entre.includes(b.nombre));
    if (c?.fijo) return { error: `Entre ${a.nombre} y ${b.nombre} cambia el color: no se pueden fusionar.` };
    if (c) { fusiones.push(c.id); continue; }
    // sin corte: las 2 piezas de partida más cercanas, una de cada lado
    const ba = porClave(modelo, d, opciones, a.claves), bb = porClave(modelo, d, opciones, b.claves);
    let mejor = null;
    for (const x of ba) for (const y of bb) { const sep = separacion(x.rects, y.rects); if (!mejor || sep < mejor.sep) mejor = { x, y, sep }; }
    fusiones.push(`par:${mejor.x.clave}|${mejor.y.clave}`);
  }
  return { fusiones: [...new Set(fusiones)] };
}
// las piezas de partida (sin ninguna fusión) con esas claves
function porClave(modelo, d, opciones, claves) {
  const { piezas } = cortesCubierta(modelo, d, { ...opciones, fusiones: [] });
  return piezas.filter((p) => claves.includes(p.claves[0])).map((p) => ({ clave: p.claves[0], rects: p.rects }));
}
// Separar una pieza fusionada: vuelve a sus piezas de partida (quita sus cortes unidos y sus pares)
export function separarPieza(modelo, d, nombre, opciones = {}) {
  const fusiones = [...(opciones.fusiones || modelo.cubierta_fusiones || [])].map(String);
  const { piezas, cortes } = cortesCubierta(modelo, d, { ...opciones, fusiones });
  const p = piezas.find((x) => x.nombre === nombre);
  if (!p || p.claves.length < 2) return { error: `${nombre} no está fusionada.` };
  const suyos = new Set(cortes.filter((c) => c.fusionado && c.entre.includes(nombre)).map((c) => c.id));
  return { fusiones: fusiones.filter((f) => !suyos.has(f) && !(f.startsWith('par:') && f.slice(4).split('|').some((k) => p.claves.includes(k)))) };
}

// El contorno real de cada pieza (con el inglete de 45° recortado) y los calados que caen en ella
export const dentro = ([x, z], pol) => pol.reduce((si, [ax, az], i) => { const [bx, bz] = pol[(i + 1) % pol.length]; return (az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az) ? !si : si; }, false);
const medio = (pts) => pts.reduce((m, q) => [m[0] + q[0] / pts.length, m[1] + q[1] / pts.length], [0, 0]);
const lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function formaDe(pieza, piezas, cortes, huecos) {
  const polis = pieza.lados.map((q) => esquinas(q));
  for (const c of cortes.filter((x) => x.tipo === 'rincon' && x.grados === '45' && !x.fusionado)) {
    const i = c.entre.indexOf(pieza.nombre);
    if (i < 0) continue;
    const otra = piezas.find((p) => p.nombre === c.entre[1]), dueña = piezas.find((p) => p.nombre === c.entre[0]);
    const esquina = [[c.p0[0], c.p1[1]], [c.p1[0], c.p0[1]]], cB = otra.lados.map((q) => medio(esquinas(q)));
    const tercera = esquina.sort((a, b) => Math.min(...cB.map((m) => lejos(a, m))) - Math.min(...cB.map((m) => lejos(b, m))))[0];
    if (i === 1) polis.push([c.p0, c.p1, tercera]); // la que llega al rincón suma el triángulo
    else if (pieza === dueña) for (const pol of polis) { const k = pol.findIndex((v) => lejos(v, tercera) < 1); if (k >= 0) pol[k] = c.p1; } // y la otra lo pierde
  }
  pieza.poligonos = polis;
  pieza.huecos = huecos.filter((h) => polis.some((pol) => dentro(medio(h), pol)));
}

// Lados del contorno de unas piezas que se tocan: [[a, b], …], con la pieza a la derecha de a→b (pantalla)
export function contorno(poligonos) {
  const R = (v) => Math.round(v * 2) / 2, K = (p) => `${p[0]},${p[1]}`;
  const polis = poligonos.map((pol) => {
    const q = pol.map(([x, y]) => [R(x), R(y)]), area = q.reduce((s, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * y; }, 0);
    return area < 0 ? q.reverse() : q;
  });
  const vertices = polis.flat(), lados = new Map();
  for (const pol of polis) pol.forEach((a, i) => {
    const b = pol[(i + 1) % pol.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    if (!L2) return;
    const cortesEn = vertices.map((v) => ({ v, t: ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / L2 })).filter(({ v, t }) => t > .001 && t < .999 && Math.abs((v[0] - a[0]) * dy - (v[1] - a[1]) * dx) / Math.sqrt(L2) < .6).sort((m, n) => m.t - n.t);
    const pts = [a, ...cortesEn.map((c) => c.v), b];
    for (let k = 0; k + 1 < pts.length; k++) {
      if (K(pts[k]) === K(pts[k + 1])) continue;
      const vuelta = `${K(pts[k + 1])}>${K(pts[k])}`;
      if (lados.has(vuelta)) lados.delete(vuelta); else lados.set(`${K(pts[k])}>${K(pts[k + 1])}`, [pts[k], pts[k + 1]]);
    }
  });
  const libres = [...lados.values()], out = [];
  while (libres.length) { // en orden, juntando los tramos que siguen derecho
    const vuelta = [libres.shift()];
    for (;;) { const j = libres.findIndex((l) => K(l[0]) === K(vuelta[vuelta.length - 1][1])); if (j < 0) break; vuelta.push(libres.splice(j, 1)[0]); }
    const recto = (a, b) => { const u = [a[1][0] - a[0][0], a[1][1] - a[0][1]], v = [b[1][0] - b[0][0], b[1][1] - b[0][1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) < .01 * Math.hypot(...u) * Math.hypot(...v) && u[0] * v[0] + u[1] * v[1] > 0; };
    const juntos = [];
    for (const l of vuelta) { const ult = juntos[juntos.length - 1]; if (ult && recto(ult, l)) ult[1] = l[1]; else juntos.push([l[0], l[1]]); }
    if (juntos.length > 1 && recto(juntos[juntos.length - 1], juntos[0])) juntos[0][0] = juntos.pop()[0];
    out.push(...juntos);
  }
  return out;
}

// Esquinas (en cm del plano) de un rectángulo de cubierta
export const esquinas = (r) => [[r.s0, r.v], [r.s1, r.v], [r.s1, r.v + r.ancho], [r.s0, r.v + r.ancho]].map(([u, v]) => punto(r.rot, u, v));
export const centroDe = (pieza) => { const r = pieza.rects.reduce((m, q) => (q.s1 - q.s0 > m.s1 - m.s0 ? q : m)); return punto(r.rot, (r.s0 + r.s1) / 2, r.v + r.ancho / 2); };

// Dibuja las piezas (solo su borde de afuera: dos pasadas) con X, Y que pasan de cm a la hoja
export function svgPiezas(piezas, X, Y, { relleno = () => '#948d83', borde = '#141414', grosor = .5 } = {}) {
  const n = (v) => Math.round(v * 100) / 100, pts = (r) => esquinas(r).map(([x, z]) => `${n(X(x))},${n(Y(z))}`).join(' ');
  // con el inglete de 45° recortado (poligonos): así cada pieza llega solo hasta la diagonal del rincón
  const formas = (p) => p.poligonos?.length ? p.poligonos.map((pol) => pol.map(([x, z]) => `${n(X(x))},${n(Y(z))}`).join(' ')) : p.rects.map(pts);
  return piezas.map((p) => formas(p).map((f) => `<polygon points="${f}" fill="none" stroke="${borde}" stroke-width="${grosor * 2}" stroke-linejoin="miter"/>`).join('')
    + formas(p).map((f) => `<polygon points="${f}" fill="${relleno(p)}" stroke="${relleno(p)}" stroke-width="${grosor * .6}" data-pieza="${p.nombre}"/>`).join('')).join('');
}

// ---------- cortes puestos por el dueño (2026-12-29) ----------
// Se escriben en la cota: «distancia desde el inicio de la tira» (cm). Devuelven el objeto nuevo { mover, extra } o { error }.
const clonarCortes = (modelo) => ({ recortes: { ...(modelo.cubierta_cortes?.recortes || {}) }, mover: { ...(modelo.cubierta_cortes?.mover || {}) }, extra: [...(modelo.cubierta_cortes?.extra || [])].map((e) => ({ ...e })) });
export function moverCorte(modelo, d, id, desdeInicio, opciones = {}) {
  const c = cortesCubierta(modelo, d, opciones).cortes.find((x) => x.id === id);
  if (!c) return { error: 'No encuentro ese corte.' };
  if (!c.movible) return { error: 'Este corte lo define la geometría (rincón o cambio de color): no se mueve.' };
  const largo = +desdeInicio; if (!(largo > 0)) return { error: 'Escribe una distancia en cm.' };
  const s = r1(c.ini + largo);
  if (s < c.prevX + MIN_PIEZA - .05) return { error: `Quedaría una pieza de ${cmCub(s - c.prevX)} cm: el mínimo es ${MIN_PIEZA}.` };
  if (s > c.nextX - MIN_PIEZA + .05) return { error: `Quedaría una pieza de ${cmCub(c.nextX - s)} cm: el mínimo es ${MIN_PIEZA}.` };
  const cc = clonarCortes(modelo);
  if (c.manual) { const e = cc.extra.find((x) => String(x.id) === id); if (e) e.s = s; } else cc.mover[id] = s;
  return { cortes: cc, desde: r1(s - c.ini), resto: r1(c.fin - s) };
}
// Cambiar el largo de una pieza por uno de sus extremos (dueño, 2026-12-29): la medida de la cubierta no depende del mueble. Mueve el
// extremo que está sobre otra pieza; si no, el final (o el inicio si se pide). Acorta o alarga.
export function recortarExtremo(modelo, d, info, nuevo, opciones = {}, porInicio = null) {
  const { piezas } = cortesCubierta(modelo, d, opciones), largo = info.s1 - info.s0;
  const mia = piezas.find((p) => p.nombre === info.p);
  if (!mia) return { error: 'No encuentro esa cubierta.' };
  if (!(nuevo >= MIN_PIEZA)) return { error: `El mínimo es ${MIN_PIEZA} cm.` };
  if (nuevo > 600) return { error: 'El largo máximo es 600 cm.' };
  const ancho = Math.max(...mia.lados.map((l) => l.ancho)), sobre = (s) => piezas.some((o) => o !== mia && o.poligonos.some((pol) => dentro(punto(info.rot, s, info.v + ancho / 2), pol)));
  const alIni = sobre(info.s0 + 1), alFin = sobre(info.s1 - 1), porIni = porInicio ?? (alIni && !alFin);
  const t = (d.cubiertas || []).find((q) => q.geo && q.geo.rot === info.rot && Math.abs(q.geo.v - info.v) < .6 && q.partes.some((p) => p.s0 <= info.s1 + .5 && p.s1 >= info.s0 - .5));
  if (!t) return { error: 'No encuentro la tira de esa cubierta.' };
  const cc = clonarCortes(modelo), id = `ext:${t.partes[0].m}:${info.rot}:${t.geo.v}`, prev = cc.recortes[id] || { a: Math.min(...t.partes.map((p) => p.s0)), b: Math.max(...t.partes.map((p) => p.s1)) };
  if (porIni) prev.a = r1(info.s1 - nuevo); else prev.b = r1(info.s0 + nuevo);
  cc.recortes[id] = prev;
  return { cortes: cc, extremo: porIni ? 'inicio' : 'final' };
}

// agrega un corte al medio del lado más largo de la pieza; después se escribe su cota exacta
export function agregarCorte(modelo, d, nombre, opciones = {}) {
  const { piezas, cortes } = cortesCubierta(modelo, d, opciones), p = piezas.find((x) => x.nombre === nombre);
  if (!p) return { error: 'Elige primero una cubierta.' };
  const q = p.lados[0], mismos = cortes.filter((c) => !c.fusionado && c.rot === q.rot && Math.abs(c.v - q.v) < .6);
  const medio = r1((q.s0 + q.s1) / 2);
  if (q.largo < 2 * MIN_PIEZA) return { error: `${nombre} mide ${cmCub(q.largo)} cm: no cabe un corte (cada parte de ${MIN_PIEZA} cm o más).` };
  if (mismos.some((c) => Math.abs(c.s - medio) < MIN_PIEZA)) return { error: 'Ya hay un corte en el medio de esa cubierta: muévelo primero y vuelve a agregar.' };
  const cc = clonarCortes(modelo), id = `man:${Date.now().toString(36)}`;
  cc.extra.push({ id, rot: q.rot, v: q.v, s: medio });
  return { cortes: cc, id };
}
export function quitarCorteManual(modelo, id) {
  const cc = clonarCortes(modelo); cc.extra = cc.extra.filter((e) => String(e.id) !== id); delete cc.mover[id];
  return { cortes: cc };
}

// Líneas de unión para el 3D (dueño, 2026-12-29): los cortes por largo (automáticos, movidos y agregados) como segmentos del plano.
// Se guardan en cubierta_cortes.lineas al editar en la lámina; así el 3D los dibuja sin recalcular el despiece.
export function lineasCortes(modelo, d, opciones = {}) {
  return cortesCubierta(modelo, d, opciones).cortes.filter((c) => (c.tipo === 'largo' || c.tipo === 'modulo') && !c.fusionado).map((c) => ({ p0: c.p0.map(r1), p1: c.p1.map(r1) }));
}
