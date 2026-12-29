// Paso y aperturas (dueño, 2026-12-10): el «copiloto» de la Planta. Mira lo que el modelo ya tiene y avisa antes de
// fabricar: si una puerta de electrodoméstico choca, si algo abierto no deja pasar, si dos cosas se topan al abrirlas
// juntas y si se puede caminar hasta cada puesto en las rutinas de la cocina. Las puertas y cajones contra muebles y
// muros ya los revisa fisica.js: aquí no se repiten. Solo avisa: no mueve nada ni cambia el despiece ni el precio.
//
// El fondo de la puerta del horno y del lavavajillas abiertos lo escribe el dueño en cada proyecto
// (modelo.recorrido); sin la medida no se revisan: no se inventa ninguna.
import { artefactosDe, celdas, cubiertaDe, fondoTotal, girar, huella, muros, ejeMuro, vanosDe, VANOS, desfasesDe, desfaseEn } from './modelo.js';
import { frentesPlanta, geoEsquinero } from './esquinero.js';
import { OBJETOS } from './objetos.js';
import { CORREDERAS } from './despiece.js';
import { frenteDe } from './secciones.js';
import { elementosDeCocina } from './reglas-cocina.js';

const PASO = 10;     // cm: grilla del recorrido
const RADIO = 22;    // cm: medio cuerpo de quien camina
const PERSONA = 50;  // cm: ancho mínimo para pasar de largo
const ALTO_PASO = 100; // cm: lo que parte más arriba (un aéreo) no estorba al caminar
const MAX_HOJA_ESQ = 60;

export const RUTINAS = [
  { id: 'desayuno', nombre: 'Desayuno', color: '#5a0101', puestos: ['frio', 'preparacion', 'coccion', 'lavado'] },
  { id: 'almuerzo', nombre: 'Almuerzo', color: '#1d3fb0', puestos: ['despensa', 'frio', 'lavado', 'preparacion', 'coccion', 'servir'] },
  { id: 'limpieza', nombre: 'Limpieza', color: '#141414', puestos: ['servir', 'coccion', 'lavado', 'vajillero'] },
];
const NOMBRE_PUESTO = { frio: 'el refrigerador', preparacion: 'la preparación', coccion: 'la cocción', lavado: 'el lavaplatos', despensa: 'la despensa', servir: 'donde se sirve', vajillero: 'el vajillero' };

const cm = (v) => `${Math.round(v)}`;
const nombreMueble = (m) => `«${String(m.nombre || 'Mueble').trim()}»`;
const centroPoly = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
const aMundo = (m, x, z) => { const [dx, dz] = girar(x, z, +m.rotacion || 0); return [+m.x + dx, +m.z + dz]; };
const rect = (m, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => aMundo(m, x, z));
const rectObjeto = (o, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const [dx, dz] = girar(x, z, +o.rotacion || 0); return [+o.x + dx, +o.z + dz]; });
const medida = (v) => { const n = +String(v ?? '').replace(',', '.'); return Number.isFinite(n) && n > 0 ? n : 0; };

// ---------- geometría
function dentro([x, z], p) {
  let si = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) si = !si;
  return si;
}
function distPunto(q, p) { // distancia de un punto a un polígono (0 si está dentro)
  if (dentro(q, p)) return 0;
  let min = Infinity;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l)) : 0;
    min = Math.min(min, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dz));
  }
  return min;
}
function seCruzan(A, B, holgura = 1) { // dos polígonos convexos se meten más de `holgura` cm
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue;
    const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], pa = A.map((q) => q[0] * n[0] + q[1] * n[1]), pb = B.map((q) => q[0] * n[0] + q[1] * n[1]);
    if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) <= holgura) return false;
  }
  return true;
}

// ---------- lo que está en el piso
function obstaculos(modelo, todo = false) { // todo: también lo que está en alto (una puerta del muro, de 2 m, lo topa)
  const out = [];
  for (const m of modelo.modulos || []) {
    if (!m || (!todo && (+m.elevacion || 0) >= ALTO_PASO)) continue;
    const nombre = nombreMueble(m), poner = (poly) => out.push({ tipo: 'mueble', m: m.id, nombre, poly });
    if (m.tipo === 'esquinero') {
      const g = geoEsquinero(m);
      poner(rect(m, g.X(0), g.X(g.W), 0, g.fa + g.T));
      poner(rect(m, g.X(g.xb - g.T), g.X(g.W), g.fa + g.T, g.L));
      continue;
    }
    poner(huella(m));
    if (m.cubierta) { const c = cubiertaDe(m); poner(rect(m, c.x0, c.x1, c.z0, c.z1)); } // la barra de la cubierta también estorba
  }
  for (const o of modelo.objetos || []) {
    if (!o || (!todo && (OBJETOS[o.tipo]?.apoyo !== 'piso' || (+o.elevacion || 0) >= ALTO_PASO))) continue;
    const w = +o.ancho / 2, f = +o.fondo / 2;
    out.push({ tipo: 'objeto', o: o.id, nombre: nombreObjeto(o), poly: rectObjeto(o, -w, w, -f, f) });
  }
  const W = muros(modelo.espacio).filter((w) => !w.oculto);
  for (const w of W) {
    const atras = (p) => [p[0] - w.n[0] * w.espesor, p[1] - w.n[1] * w.espesor];
    out.push({ tipo: 'muro', nombre: w.etiqueta ? `el muro «${w.etiqueta}»` : 'el muro', poly: [w.a, w.b, atras(w.b), atras(w.a)], muro: w });
  }
  return out;
}
const nombreObjeto = (o) => ({ refri1: 'el refrigerador', refri2: 'el refrigerador', lavavajillas: 'el lavavajillas', horno: 'el horno', conservadora: 'la conservadora' }[o.tipo] || `«${o.nombre || OBJETOS[o.tipo]?.nombre || 'Electrodoméstico'}»`);

// ---------- lo que se abre hacia adelante: { poly, borde: [p, q] (canto de afuera), n (hacia dónde sale) }
function zona(base, x0, x1, z0, sale, hacer, rot, extra) {
  const poly = hacer(base, x0, x1, z0, z0 + sale);
  return { ...extra, sale, n: girar(0, 1, rot), poly, borde: [poly[3], poly[2]] };
}
function giroPuerta(m, x0, w, z0, der, extra) { // cuarto de círculo de una hoja
  const eje = der ? x0 + w : x0, s = der ? -1 : 1, pts = [aMundo(m, eje, z0)];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(aMundo(m, eje + s * w * Math.cos(a), z0 + w * Math.sin(a))); }
  return { ...extra, sale: w, n: girar(0, 1, +m.rotacion || 0), poly: pts, borde: [aMundo(m, x0, z0 + w), aMundo(m, x0 + w, z0 + w)] };
}

function aperturas(modelo, rec, faltan) {
  const out = [];
  const horno = medida(rec.horno), lava = medida(rec.lavavajillas);
  for (const m of modelo.modulos || []) {
    if (!m || (+m.elevacion || 0) >= ALTO_PASO) continue;
    const rot = +m.rotacion || 0, D = fondoTotal(m), nombre = nombreMueble(m);
    if (m.artefacto) {
      if (!/^cocina/.test(m.artefacto)) continue;
      if (!horno) faltan.add('horno'); else out.push(zona(m, 0, +m.ancho, D, horno, rect, rot, { m: m.id, quien: 'el horno', electro: true }));
      continue;
    }
    if (m.tipo === 'esquinero') {
      if (!m.solucion || m.solucion === '1') continue; // la puerta giratoria no sale del mueble
      const g = geoEsquinero(m);
      frentesPlanta(m).forEach(([p, q], i) => {
        const largo = Math.hypot(q[0] - p[0], q[1] - p[1]), sale = Math.min(largo, MAX_HOJA_ESQ);
        const dir = i === 0 ? [0, 1] : [-Math.sign(g.X(1) - g.X(0)), 0];
        const pts = [p, q, [q[0] + dir[0] * sale, q[1] + dir[1] * sale], [p[0] + dir[0] * sale, p[1] + dir[1] * sale]].map(([x, z]) => aMundo(m, x, z));
        out.push({ m: m.id, quien: `la puerta de ${nombre}`, sale, n: girar(dir[0], dir[1], rot), poly: pts, borde: [pts[3], pts[2]] });
      });
      continue;
    }
    for (const c of celdas(m)) {
      const fr = frenteDe(m, c.col, c.fila) || {};
      if (c.tipo === 'cajon') {
        const largo = CORREDERAS.filter((l) => l <= (+m.profundidad || 0) - 2).pop() || CORREDERAS[0];
        out.push(zona(m, c.x0, c.x1, D, largo, rect, rot, { m: m.id, quien: `el cajón de ${nombre}` }));
      } else if (c.tipo === 'puerta' || c.tipo === 'puerta_doble') {
        if (fr.bisagra === 'arriba') continue; // abre hacia arriba: no ocupa el piso
        const quien = `la puerta de ${nombre}`;
        if (fr.bisagra === 'abajo') { out.push(zona(m, c.x0, c.x1, D, c.h, rect, rot, { m: m.id, quien })); continue; }
        const n = c.hojas || 1, w = c.w / n;
        for (let i = 0; i < n; i++) out.push(giroPuerta(m, c.x0 + i * w, w, D, n === 1 ? fr.bisagra === 'derecha' : i >= n / 2, { m: m.id, quien }));
      }
    }
  }
  for (const o of modelo.objetos || []) {
    if (!o || (+o.elevacion || 0) >= ALTO_PASO) continue;
    const w = +o.ancho / 2, f = +o.fondo / 2;
    let sale = 0;
    if (o.tipo === 'refri1') sale = +o.ancho;         // la puerta sale lo que mide de ancho
    else if (o.tipo === 'refri2') sale = +o.ancho / 2; // 2 puertas
    else if (o.tipo === 'horno') { sale = horno; if (!horno) faltan.add('horno'); }
    else if (o.tipo === 'lavavajillas') { sale = lava; if (!lava) faltan.add('lavavajillas'); }
    if (sale) out.push(zona(o, -w, w, f, sale, rectObjeto, +o.rotacion || 0, { o: o.id, quien: nombreObjeto(o), electro: true, centro: [+o.x, +o.z] }));
  }
  return out;
}

// cuánto queda libre delante de un borde, hacia `n`, hasta lo primero que haya (sin contar `propios`)
function libreDelante(borde, n, obs, propios, max = 300) {
  const [p, q] = borde, largo = Math.hypot(q[0] - p[0], q[1] - p[1]), pasos = Math.max(2, Math.ceil(largo / 8));
  let mejor = { d: max, ob: null };
  for (let i = 0; i <= pasos; i++) {
    const t = .1 + .8 * i / pasos, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
    for (let d = 1; d < mejor.d; d += 2) {
      const q2 = [x + n[0] * d, z + n[1] * d], ob = obs.find((o) => !propios.has(o) && dentro(q2, o.poly));
      if (ob) { mejor = { d: d - 1, ob }; break; }
    }
  }
  return mejor;
}

// ---------- avisos de lo que se abre
function revisarZonas(zonas, obs, modelo) {
  const avisos = [], vistos = new Set(), peor = new Map(); // de cada mueble, lo que menos paso deja
  const poner = (id, nivel, texto, ref, polys) => { if (vistos.has(id)) return; vistos.add(id); avisos.push({ id, nivel, texto, ref, zonas: polys }); };
  const unidad = (id) => (modelo.modulos || []).find((m) => m.id === id)?.anexo?.esq || id;
  const clave = (z) => z.o || unidad(z.m), Mayus = (t) => t[0].toUpperCase() + t.slice(1);
  for (const z of zonas) {
    const ref = z.o ? { o: z.o } : { m: z.m };
    // lo suyo: el propio mueble o equipo, y el mueble sobre el que está apoyado
    const propios = new Set(obs.filter((o) => (z.o ? o.o === z.o || (z.centro && o.tipo === 'mueble' && dentro(z.centro, o.poly)) : o.m && unidad(o.m) === unidad(z.m))));
    const choque = obs.find((o) => !propios.has(o) && seCruzan(z.poly, o.poly));
    if (choque) { // puertas y cajones contra muebles y muros ya los avisa «Revisión de aperturas»
      if (z.electro) poner(`choca:${clave(z)}:${choque.m || choque.o || choque.nombre}`, 'rojo', `Al abrir ${z.quien} choca con ${choque.nombre}.`, ref, [z.poly]);
      continue;
    }
    const lejos = libreDelante(z.borde, z.n, obs, propios);
    // solo importa donde, cerrado, sí se podía pasar (no en el rincón de una L)
    if (lejos.ob && lejos.d < PERSONA && lejos.d + z.sale >= PERSONA) {
      const queda = `quedan ${cm(lejos.d)} cm y para pasar hacen falta ${PERSONA}`, antes = peor.get(clave(z));
      if (antes && antes.d <= lejos.d) continue;
      peor.set(clave(z), { d: lejos.d, aviso: [`paso:${clave(z)}`, 'amarillo', z.electro ? `Al abrir ${z.quien} bloqueas el paso: ${queda}.` : `Con ${z.quien} abiert${z.quien.startsWith('el ') ? 'o' : 'a'} no se puede pasar: ${queda}.`, ref, [z.poly]] });
    }
  }
  for (const { aviso } of peor.values()) poner(...aviso);
  for (let i = 0; i < zonas.length; i++) for (let j = i + 1; j < zonas.length; j++) {
    const a = zonas[i], b = zonas[j];
    if (clave(a) === clave(b) || !seCruzan(a.poly, b.poly, 2)) continue;
    // entre 2 muebles (típico del rincón) queda en la lista; con un electrodoméstico, además se notifica
    poner(`topan:${[clave(a), clave(b)].sort().join(':')}`, a.electro || b.electro ? 'amarillo' : 'info', `${Mayus(a.quien)} y ${b.quien} se topan si los abres a la vez.`, a.o ? { o: a.o } : { m: a.m }, [a.poly, b.poly]);
  }
  return avisos;
}

// ---------- el camino
function grilla(obs) {
  const pts = obs.flatMap((o) => o.poly); if (!pts.length) return null;
  const x0 = Math.min(...pts.map((p) => p[0])) - 80, z0 = Math.min(...pts.map((p) => p[1])) - 80;
  const nx = Math.ceil((Math.max(...pts.map((p) => p[0])) + 80 - x0) / PASO) + 1, nz = Math.ceil((Math.max(...pts.map((p) => p[1])) + 80 - z0) / PASO) + 1;
  if (nx * nz > 40000) return null; // espacio demasiado grande o un mueble perdido muy lejos
  const murosObs = obs.filter((o) => o.muro);
  const tapiada = (q) => murosObs.some(({ muro: w }) => { // detrás de un muro no se camina
    const dx = q[0] - w.a[0], dz = q[1] - w.a[1], s = dx * w.n[0] + dz * w.n[1], t = (dx * (w.b[0] - w.a[0]) + dz * (w.b[1] - w.a[1])) / (w.largo * w.largo);
    return s < 0 && s > -250 && t >= 0 && t <= 1;
  });
  const cajas = obs.map((o) => ({ p: o.poly, x0: Math.min(...o.poly.map((q) => q[0])) - RADIO, x1: Math.max(...o.poly.map((q) => q[0])) + RADIO, z0: Math.min(...o.poly.map((q) => q[1])) - RADIO, z1: Math.max(...o.poly.map((q) => q[1])) + RADIO }));
  const punto = (i, j) => [x0 + i * PASO, z0 + j * PASO];
  const cabe = (q) => !tapiada(q) && cajas.every((c) => q[0] < c.x0 || q[0] > c.x1 || q[1] < c.z0 || q[1] > c.z1 || distPunto(q, c.p) >= RADIO - 5);
  const libre = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) libre[j * nx + i] = cabe(punto(i, j)) ? 1 : 0;
  const celda = (q) => [Math.round((q[0] - x0) / PASO), Math.round((q[1] - z0) / PASO)];
  return { nx, nz, libre, punto, celda, ok: (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && libre[j * nx + i] === 1 };
}
function camino(G, a, b) { // A* en 8 direcciones, sin cortar esquinas
  const [ai, aj] = G.celda(a), [bi, bj] = G.celda(b);
  if (!G.ok(ai, aj) || !G.ok(bi, bj)) return null;
  const k = (i, j) => j * G.nx + i, g = new Map([[k(ai, aj), 0]]), de = new Map(), cola = [[0, ai, aj]];
  const sacar = () => { const top = cola[0], u = cola.pop(); if (cola.length) { cola[0] = u; let i = 0; for (;;) { let h = i * 2 + 1; if (h >= cola.length) break; if (h + 1 < cola.length && cola[h + 1][0] < cola[h][0]) h++; if (cola[h][0] >= cola[i][0]) break; [cola[i], cola[h]] = [cola[h], cola[i]]; i = h; } } return top; };
  const meter = (e) => { cola.push(e); let i = cola.length - 1; while (i) { const p = (i - 1) >> 1; if (cola[p][0] <= cola[i][0]) break; [cola[i], cola[p]] = [cola[p], cola[i]]; i = p; } };
  const hechos = new Set();
  while (cola.length) {
    const [, i, j] = sacar(), c = k(i, j);
    if (hechos.has(c)) continue; hechos.add(c);
    if (i === bi && j === bj) {
      const out = [[i, j]]; let n = c;
      while (de.has(n)) { n = de.get(n); out.unshift([n % G.nx, Math.floor(n / G.nx)]); }
      return out;
    }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if ((!di && !dj) || !G.ok(i + di, j + dj) || (di && dj && !(G.ok(i + di, j) && G.ok(i, j + dj)))) continue;
      const n = k(i + di, j + dj), d = g.get(c) + Math.hypot(di, dj);
      if (g.has(n) && g.get(n) <= d) continue;
      g.set(n, d); de.set(n, c); meter([d + Math.hypot(bi - i - di, bj - j - dj), i + di, j + dj]);
    }
  }
  return null;
}
function suavizar(G, celdasRuta) { // tira el cordel: salta de un punto al más lejano que se ve
  const ve = ([ai, aj], [bi, bj]) => { const n = Math.ceil(Math.max(Math.abs(bi - ai), Math.abs(bj - aj)) * 3) || 1; for (let s = 0; s <= n; s++) { const x = ai + (bi - ai) * s / n, z = aj + (bj - aj) * s / n; if (!G.ok(Math.round(x), Math.round(z))) return false; } return true; };
  const out = [celdasRuta[0]];
  let i = 0;
  while (i < celdasRuta.length - 1) { let j = celdasRuta.length - 1; while (j > i + 1 && !ve(celdasRuta[i], celdasRuta[j])) j--; out.push(celdasRuta[j]); i = j; }
  return out.map(([x, z]) => G.punto(x, z));
}

// donde se para quien usa algo: delante, en la primera celda donde cabe
function delante(G, centro, n) {
  for (let d = 15; d <= 220; d += 5) { const q = [centro[0] + n[0] * d, centro[1] + n[1] * d], [i, j] = G.celda(q); if (G.ok(i, j)) return G.punto(i, j); }
  return null;
}
function puestos(modelo, cfg, G, rec) {
  const out = {}, els = elementosDeCocina(modelo, cfg), modulo = (id) => (modelo.modulos || []).find((m) => m.id === id);
  const frente = (e) => {
    if (e.ref.o) return girar(0, 1, +(modelo.objetos || []).find((o) => o.id === e.ref.o)?.rotacion || 0);
    const m = modulo(e.ref.m), a = e.ref.a ? artefactosDe(m).find((x) => x.id === e.ref.a) : null;
    return girar(0, 1, (+m.rotacion || 0) + (+a?.giro || 0));
  };
  for (const z of ['frio', 'lavado', 'coccion']) {
    const e = els.find((x) => x.zona === z && (z === 'frio' || x.clase !== 'objeto')) || els.find((x) => x.zona === z);
    if (e) out[z] = { punto: delante(G, e.c, frente(e)), hay: true };
  }
  const a = out.lavado?.punto, b = out.coccion?.punto;
  if (a && b) { const medio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [i, j] = G.celda(medio); out.preparacion = { punto: G.ok(i, j) ? G.punto(i, j) : a, hay: true }; }
  for (const k of ['despensa', 'servir', 'vajillero']) {
    const m = rec[k] ? modulo(rec[k]) : null; if (!m) continue;
    out[k] = { punto: delante(G, centroPoly(huella(m)), girar(0, 1, +m.rotacion || 0)), hay: true };
  }
  return out;
}

function recorridos(modelo, cfg, obs, rec, avisos) {
  const G = grilla(obs); if (!G) return [];
  const P = puestos(modelo, cfg, G, rec), out = [], sinPaso = new Set();
  for (const R of RUTINAS) {
    const paradas = R.puestos.filter((k) => P[k]);
    if (paradas.length < 2) continue;
    const pts = [], cortes = [];
    let largo = 0;
    for (let i = 1; i < paradas.length; i++) {
      const a = P[paradas[i - 1]].punto, b = P[paradas[i]].punto, c = a && b ? camino(G, a, b) : null;
      if (!c) { cortes.push(!a ? paradas[i - 1] : paradas[i]); continue; }
      const tramo = suavizar(G, c);
      for (let s = 1; s < tramo.length; s++) largo += Math.hypot(tramo[s][0] - tramo[s - 1][0], tramo[s][1] - tramo[s - 1][1]);
      pts.push(tramo);
    }
    for (const k of cortes) if (!sinPaso.has(k)) { sinPaso.add(k); avisos.push({ id: `sinpaso:${k}`, nivel: 'rojo', texto: `${R.nombre}: no hay paso hasta ${NOMBRE_PUESTO[k]}.`, ref: null, zonas: [] }); }
    if (pts.length) out.push({ id: R.id, nombre: R.nombre, color: R.color, tramos: pts, largo, paradas: paradas.filter((k) => P[k].punto).map((k) => P[k].punto) });
  }
  return out;
}

// ---------- puertas del muro (dueño, 2026-12-29): cada hoja gira de 0 a 90° hacia adentro o afuera, con la bisagra a la izquierda o la
// derecha. Se mide, mientras abre, lo que queda entre su canto y lo más cercano (muebles, electrodomésticos y otros muros,
// no el muro donde está) y se prueban las otras formas de abrirla para sugerir la que deja más paso.
const GROSOR_HOJA = 4;
function barrido(w, v, E, FD, abre, bisagra) {
  const a = v.desde, b = v.desde + v.ancho, off = desfaseEn(FD, a + v.ancho / 2), doble = VANOS[v.tipo].hojas === 2;
  const sg = abre === 'afuera' ? -1 : 1, fuera = sg < 0 ? off + w.espesor : off; // hacia afuera, la bisagra queda en la cara de afuera del muro
  const P = (d) => [E.O[0] + d * E.u[0] - w.n[0] * fuera, E.O[1] + d * E.u[1] - w.n[1] * fuera];
  const hojas = doble ? [[a, v.ancho / 2, 1], [b, v.ancho / 2, -1]] : bisagra === 'der' ? [[b, v.ancho, -1]] : [[a, v.ancho, 1]];
  return hojas.map(([d, r, su]) => ({ r, bis: P(d), en: (g) => { const c = Math.cos(g), s = Math.sin(g); return [su * E.u[0] * c + sg * w.n[0] * s, su * E.u[1] * c + sg * w.n[1] * s]; } }));
}
function medirPuerta(hojas, obs, w) {
  let mejor = { d: Infinity, ob: null };
  for (const h of hojas) for (let g = 10; g <= 90; g += 10) {
    const dir = h.en(g * Math.PI / 180), n = Math.max(2, Math.ceil(h.r / 3));
    for (let i = 0; i <= n; i++) {
      const q = [h.bis[0] + dir[0] * h.r * i / n, h.bis[1] + dir[1] * h.r * i / n];
      for (const o of obs) { if (o.muro && o.muro.i === w.i) continue; const d = distPunto(q, o.poly); if (d < mejor.d) mejor = { d, ob: o }; }
    }
  }
  return { d: Math.max(0, mejor.d - GROSOR_HOJA / 2), ob: mejor.ob };
}
function puertasDeMuro(modelo) {
  const avisos = [], obs = obstaculos(modelo, true), Mayus = (t) => t[0].toUpperCase() + t.slice(1);
  for (const w of muros(modelo.espacio).filter((x) => !x.oculto)) {
    const E = ejeMuro(w), FD = desfasesDe(w);
    vanosDe(w).forEach((v, k) => {
      const def = VANOS[v.tipo]; if (!def?.puerta) return;
      const doble = def.hojas === 2, quien = `la puerta del muro ${w.i + 1}${w.etiqueta ? ` «${w.etiqueta}»` : ''}`;
      const actual = medirPuerta(barrido(w, v, E, FD, v.abre, v.bisagra), obs, w); if (!actual.ob || actual.d >= 300) return;
      const nombreOb = actual.ob.nombre, id = v.id || String(k);
      const otras = [['adentro', 'izq'], ['adentro', 'der'], ['afuera', 'izq'], ['afuera', 'der']].filter(([x, y]) => (x !== v.abre || y !== v.bisagra) && (!doble || y === 'izq'));
      const alt = otras.map(([x, y]) => ({ x, y, ...medirPuerta(barrido(w, v, E, FD, x, y), obs, w) })).sort((p, q) => q.d - p.d)[0];
      const sug = alt && alt.d > actual.d + 5 ? ` Si abre hacia ${alt.x}${doble ? '' : ` con la bisagra a la ${alt.y === 'der' ? 'derecha' : 'izquierda'}`}: ${alt.d >= 300 ? 'queda libre' : `quedan ${cm(alt.d)} cm`}. Se cambia tocando la puerta.` : '';
      const sector = barrido(w, v, E, FD, v.abre, v.bisagra).map((h) => [h.bis, ...[0, 15, 30, 45, 60, 75, 90].map((g) => { const dir = h.en(g * Math.PI / 180); return [h.bis[0] + dir[0] * h.r, h.bis[1] + dir[1] * h.r]; })]);
      const nivel = actual.d <= .5 ? 'rojo' : actual.d < PERSONA ? 'amarillo' : 'info';
      const texto = nivel === 'rojo' ? `Al abrir ${quien} choca con ${nombreOb}.${sug}`
        : nivel === 'amarillo' ? `${Mayus(quien)} abierta deja ${cm(actual.d)} cm hasta ${nombreOb}: para pasar hacen falta ${PERSONA}.${sug}`
          : `${Mayus(quien)} abierta deja ${cm(actual.d)} cm libres hasta ${nombreOb}.`;
      avisos.push({ id: `puerta-muro:${w.i}:${id}:${cm(actual.d)}:${v.abre}${v.bisagra}`, nivel, texto, ref: { vano: { i: w.i, v: v.id } }, zonas: sector, siempre: true });
    });
  }
  return avisos;
}

/** Revisa paso y aperturas del modelo: { avisos, rutas, faltan: Set('horno'|'lavavajillas') } */
export function revisarRecorrido(modelo, cfg) {
  const rec = modelo.recorrido || {}, faltan = new Set(), obs = obstaculos(modelo);
  const zonas = aperturas(modelo, rec, faltan);
  const avisos = revisarZonas(zonas, obs, modelo);
  avisos.push(...puertasDeMuro(modelo));
  const rutas = recorridos(modelo, cfg, obs, rec, avisos);
  const orden = { rojo: 0, amarillo: 1, info: 2 };
  return { avisos: avisos.sort((a, b) => orden[a.nivel] - orden[b.nivel]), rutas, faltan };
}
