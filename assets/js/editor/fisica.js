// Revisor físico de aperturas (dueño, 2026-12-07): cada puerta, cajón o repisa es un sólido rígido. Se dibuja el modelo
// con el mismo código del 3D sobre un escenario que solo anota las cajas, se barre cada movimiento y, donde topa, se mide
// hasta dónde abre y qué lo arregla: cuánta separación falta, hacia qué lado, o cambiar la bisagra o su ángulo.
// Solo avisa y propone: nunca mueve nada solo. No usa el motor 3D, así sirve en el editor y en pruebas.
import { dibujar, celdas } from './modelo.js';
import { partesInterior } from './esquinero.js';
import { frenteDe } from './secciones.js';

const COMPLETA = .99; // parte de su recorrido desde la que cuenta como abierta del todo (menos de 1° en una puerta de 90°)
const TOL = .5, PASOS = 24, rad = (d) => d * Math.PI / 180;

// ---------- transformaciones rígidas (giro 3×3 + traslado)
const T = (r, t) => ({ r, t });
const ID = T([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0]);
const giroY = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const giroZ = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const vec = (r, v) => [r[0] * v[0] + r[1] * v[1] + r[2] * v[2], r[3] * v[0] + r[4] * v[1] + r[5] * v[2], r[6] * v[0] + r[7] * v[1] + r[8] * v[2]];
const mat = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const por = (A, B) => { const v = vec(A.r, B.t); return T(mat(A.r, B.r), [v[0] + A.t[0], v[1] + A.t[1], v[2] + A.t[2]]); };
const inversa = (A) => { const r = [A.r[0], A.r[3], A.r[6], A.r[1], A.r[4], A.r[7], A.r[2], A.r[5], A.r[8]], t = vec(r, A.t); return T(r, [-t[0], -t[1], -t[2]]); };
const pose = (p) => T(mat(giroY(p.ry || 0), giroZ(p.rz || 0)), [p.x, p.y, p.z]);

// ---------- escenario falso: recibe las llamadas del motor y anota cajas y grupos que se mueven
const nada = () => {};
const falsoEl = () => ({ style: {}, dataset: {}, classList: { add: nada, remove: nada, toggle: nada }, append: nada, prepend: nada, appendChild: nada, setAttribute: nada, querySelectorAll: () => [], querySelector: () => null, animate: () => ({ cancel: nada }) });
const leerTf = (t) => { const m = /translate3d\(([-\d.e]+)em, ([-\d.e]+)em, ([-\d.e]+)em\) rotateY\(([-\d.e]+)deg\)(?: rotateZ\(([-\d.e]+)deg\))?/.exec(t || ''); return m ? { x: +m[1], y: -m[2], z: +m[3], ry: +m[4], rz: -(+m[5] || 0) } : { x: 0, y: 0, z: 0, ry: 0, rz: 0 }; }; // el motor escribe rotateZ(-rz)
const giraDe = (an) => Math.max(Math.abs(an.a.ry - an.c.ry), Math.abs(an.a.rz - an.c.rz)); // grados que gira una parte (sobre Y o sobre Z)

export function escenario(modelo, abrirId, mats, fabricacion = true) {
  const obra = { cuerpos: [], anims: new Map(), ids: new Set(modelo.modulos.map((m) => m.id)), actual: '' };
  const caja = (M, o, nodo) => {
    const { w, h, d, x = 0, y = 0, z = 0, tex, emisiva = false, ref = '' } = o;
    if (!(w > 0 && h > 0 && d > 0) || emisiva) return;
    const r0 = String(ref).split('|')[0];
    if (r0 === 'vano' || r0 === 'suelo' || r0 === 'piston' || (typeof tex !== 'function' && tex?.clip)) return;
    const mod = r0 === 'obj' || r0 === 'muro' ? '' : (obra.ids.has(r0) ? r0 : obra.actual);
    const h2 = [w / 2, h / 2, d / 2];
    obra.cuerpos.push({ an: nodo?.anim()?.key || null, mod, ref: String(ref), M: por(M, T(ID.r, [x, y, z])), h: h2, radio: Math.hypot(...h2) });
  };
  const nodo = (M, padre = null, Mpadre = null) => {
    const self = {
      el: falsoEl(),
      anim() {
        const k0 = self.el.dataset.esqAnim;
        if (!k0) return padre?.anim?.() || null;
        if (!self.an) {
          const sup = padre?.anim?.() || null, doble = sup?.clave === k0; // dos grupos con la misma clave = un movimiento en 2 pasos
          const key = doble ? `${k0}#2` : k0;
          self.an = obra.anims.get(key);
          if (!self.an) {
            self.an = { key, clave: k0, sup, P: Mpadre || ID, c: leerTf(self.el.dataset.cerrado), a: leerTf(self.el.dataset.abierto) };
            self.an.inv = inversa(por(self.an.P, pose(self.an.c)));
            if (doble) { self.an.fase = 2; self.an.jefe = sup; sup.fase = 1; }
            obra.anims.set(key, self.an);
          }
        }
        return self.an;
      },
      box: (o) => caja(M, o, self),
      prism: (o) => caja(M, { w: (o.r1 || 1) * 2, h: o.h, d: (o.r1 || 1) * 2, x: o.x, y: o.y, z: o.z, tex: { bg: o.bg }, ref: o.ref }, self),
      // lo torneado (bidón) cuenta como la caja que lo envuelve; sin esto, un bidón en la cocina trababa todas las puertas
      torno: ({ perfil, x = 0, y = 0, z = 0, ref }) => { const r = Math.max(...perfil.map((p) => p[0])), a = perfil.map((p) => p[1]), y0 = Math.min(...a), y1 = Math.max(...a); caja(M, { w: 2 * r, h: y1 - y0, d: 2 * r, x, y: y + (y0 + y1) / 2, z, ref }, self); },
      quad: nada,
      group: ({ x = 0, y = 0, z = 0, ry = 0, rz = 0 } = {}) => nodo(por(M, T(mat(giroY(ry), giroZ(rz)), [x, y, z])), self, M),
      animate: nada,
    };
    return self;
  };
  const raiz = nodo(ID), grupo = raiz.group;
  let k = 0; // el módulo que se está dibujando (para las cajas sin ref): modelo.js crea un grupo en su posición, en orden
  Object.assign(raiz, { clear: nada, rig: falsoEl(), group: (o = {}) => { const m = modelo.modulos[k]; if (m && +o.x === +m.x && +o.y === +m.elevacion && +o.z === +m.z && (+o.ry || 0) === +m.rotacion) { obra.actual = m.id; k++; } return grupo(o); } });
  const abrir = { id: abrirId, abiertos: [] };
  dibujar(raiz, modelo, { capas: { muros: true, cantoMuro: false }, mats, interior: abrir, abrir, fabricacion });
  return obra;
}

// ---------- choques (eje separador, 15 ejes)
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const obb = (M, h) => ({ c: M.t, a: [[M.r[0], M.r[3], M.r[6]], [M.r[1], M.r[4], M.r[7]], [M.r[2], M.r[5], M.r[8]]], h });
export function cruce(A, B, normal) { // cuánto se atraviesan dos cajas orientadas; 0 = no se tocan
  const d = resta(B.c, A.c); let min = Infinity;
  const eje = (L) => {
    const ra = A.h[0] * Math.abs(punto(A.a[0], L)) + A.h[1] * Math.abs(punto(A.a[1], L)) + A.h[2] * Math.abs(punto(A.a[2], L));
    const rb = B.h[0] * Math.abs(punto(B.a[0], L)) + B.h[1] * Math.abs(punto(B.a[1], L)) + B.h[2] * Math.abs(punto(B.a[2], L));
    const s = punto(d, L), solape = ra + rb - Math.abs(s);
    if (solape < min) { min = solape; if (normal) { const g = s < 0 ? -1 : 1; normal[0] = L[0] * g; normal[1] = L[1] * g; normal[2] = L[2] * g; } }
    return solape > 0;
  };
  for (let i = 0; i < 3; i++) if (!eje(A.a[i]) || !eje(B.a[i])) return 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = A.a[i], b = B.a[j], L = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...L);
    if (l > 1e-3 && !eje([L[0] / l, L[1] / l, L[2] / l])) return 0;
  }
  return min;
}

// ---------- barrido de un movimiento
const sinPaso = (k) => (k ? k.replace(/#2$/, '') : k);
function transformar(obra, an, t, est) {
  const f = an.fase === 1 ? Math.min(1, t * 2) : an.fase === 2 ? Math.max(0, t * 2 - 1) : t;
  const p = {}; for (const k of ['x', 'y', 'z', 'ry', 'rz']) p[k] = an.c[k] + (an.a[k] - an.c[k]) * f;
  const M = por(por(an.P, pose(p)), an.inv);
  return an.sup ? por(transformar(obra, an.sup, an.jefe ? t : est.get(an.sup.clave) || 0, est), M) : M;
}
const donde = (obra, b, t, est) => (b.an ? por(transformar(obra, obra.anims.get(b.an), t, est), b.M) : b.M);

// Barre el movimiento `key` desde t0 hasta t1 (0 cerrado, 1 abierto). `ctx.contacto` y `ctx.holgura` (portal): se detiene
// antes de tocar, sin meterse en nada; sin ellos (revisor del editor) tolera medio centímetro.
function barrido(ctx, key, est, corre = null, t0 = 0, t1 = 1) {
  const { obra, modulos, unidad } = ctx;
  // lo que se mueve = las cajas de esta parte y las de todo lo que va montado sobre ella (un carro lleva consigo sus cajones)
  const lleva = (a) => { for (let x = a ? obra.anims.get(a) : null; x; x = x.sup) if (sinPaso(x.key) === key) return true; return false; };
  const mias = obra.cuerpos.filter((b) => lleva(b.an)); if (!mias.length) return { t: t1 };
  const mod = (id) => modulos.get(id), mio = mias[0].mod;
  const vuelta = key === 'giro'; // la puerta giratoria da la vuelta entera: también se mira contra su propio mueble
  const juntos = (a, b) => unidad(a) === unidad(b) || mod(unidad(a))?.union?.con === unidad(b);
  const pos = (t) => { const e2 = new Map(est); e2.set(key, t); return mias.map((b) => obb(donde(obra, b, sinPaso(b.an) === key ? t : est.get(sinPaso(b.an)) || 0, e2), b.h)); };
  const A0 = pos(t0), A1 = pos(t1), otros = [];
  for (const o of obra.cuerpos) {
    if (lleva(o.an)) continue;
    // en el space corner todo se revisa (con sus soportes verticales ya no se rozan). En los demás,
    // las piezas de un mismo esquinero (con su brazo) vienen hechas para moverse juntas: sin ingletes en el modelo se rozan
    // (salvo entre el brazo y su esquinero cuando la otra también se mueve: ahí sí se pueden topar)
    if (!vuelta && o.mod && mod(unidad(o.mod))?.tipo === 'esquinero' && mod(unidad(o.mod)).solucion !== '3' && juntos(o.mod, mio) && !(o.an && !!mod(o.mod)?.anexo?.brazo !== !!mod(mio)?.anexo?.brazo)) continue;
    const O = obb(donde(obra, o, est.get(sinPaso(o.an)) || 0, est), o.h);
    if (corre && !(o.mod && ctx.propios.has(o.mod))) O.c = [O.c[0] + corre[0], O.c[1] + corre[1], O.c[2] + corre[2]];
    const cerca = vuelta || mias.some((b, i) => {
      const a = A0[i].c, z = A1[i].c, medio = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (a[2] + z[2]) / 2];
      return Math.hypot(...resta(medio, O.c)) < Math.hypot(...resta(a, z)) * 1.2 + b.radio + o.radio + 6;
    });
    if (cerca) otros.push({ o, O });
  }
  const ignorar = new Set(), tope = new Map(); // lo que ya se cruza al partir es parte del diseño (bisagras, tarugos)
  for (const { o, O } of otros) {
    const ya = Math.max(...A0.map((a) => cruce(a, O)));
    if (ya > TOL) ignorar.add(o); else tope.set(o, ctx.contacto == null ? TOL : ya + ctx.contacto); // no puede meterse más de lo que ya está
  }
  const n = [0, 0, 0];
  const choque = (t, tp) => {
    const cs = pos(t), ps = pos(tp);
    for (const { o, O } of otros) {
      if (ignorar.has(o)) continue;
      for (let i = 0; i < cs.length; i++) if (cruce(cs[i], O, n) > tope.get(o)) {
        const v = resta(cs[i].c, ps[i].c), l = Math.hypot(...v);
        if (l < 1e-6 || punto(v, n) > .25 * l) return o; // solo cuenta si se está metiendo, no si se separa
      }
    }
    return null;
  };
  // cuánto recorre lo que se mueve: los pasos son de medio centímetro, para no saltarse un canto o un tablero delgado
  let largo = 0, ant = A0;
  for (let s = 1; s <= 8; s++) { const ps = pos(t0 + (t1 - t0) * s / 8); largo += Math.max(...ps.map((p, i) => Math.hypot(...resta(p.c, ant[i].c)))); ant = ps; }
  const an = obra.anims.get(key); if (giraDe(an) > 1) largo *= 2; // al girar, el canto libre recorre el doble que el centro
  const pasos = Math.min(400, Math.max(PASOS, Math.ceil(largo / .5)));
  const frenar = (t) => { // retrocede lo justo para quedar a `holgura` cm de lo que iba a tocar
    if (!ctx.holgura) return t;
    const atras = ctx.holgura / Math.max(largo, 1) * Math.abs(t1 - t0);
    return t1 > t0 ? Math.max(t0, t - atras) : Math.min(t0, t + atras);
  };
  let antes = t0;
  for (let i = 1; i <= pasos; i++) {
    const t = t0 + (t1 - t0) * i / pasos, c = choque(t, antes);
    if (c) { let lo = antes, hi = t, con = c; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2, cm = choque(m, lo); if (cm) { hi = m; con = cm; } else lo = m; } return { t: frenar(lo), con }; }
    antes = t;
  }
  return { t: t1 };
}

// Abre primero lo que esté delante en el mismo mueble (una repisa no sale sin abrir su puerta)
function conPrevias(ctx, key, corre = null) {
  const est = new Map(), previas = [];
  let r = barrido(ctx, key, est, corre);
  while (r.t < COMPLETA && r.con?.an && ctx.propios.has(r.con.mod) && previas.length < 6) {
    const k = sinPaso(r.con.an); if (k === key || est.has(k)) break;
    est.set(k, 1); previas.push(k); r = barrido(ctx, key, est, corre);
  }
  // lo del rincón sale en varios pasos (puerta → bandeja → carro): si lo frena algo que no se mueve, se busca el orden más
  // corto de hasta 3 partes que, abiertas antes, le despejan el paso (lo mismo que hace el portal al tocarlo)
  if (r.t < COMPLETA && !corre && key.includes('|rinc|') && !(r.con?.mod && !ctx.propios.has(r.con.mod))) {
    const claves = partesDe(ctx.obra, ctx.propios);
    const busca = (e, hondo) => {
      const q = barrido(ctx, key, e); if (q.t >= COMPLETA) return { q, e };
      if (!hondo) return null;
      for (const k of claves) {
        if (k === key || e.has(k) || barrido(ctx, k, e).t < COMPLETA) continue;
        const res = busca(new Map(e).set(k, 1), hondo - 1); if (res) return res;
      }
      return null;
    };
    for (let h = 1; h <= 3; h++) { const res = busca(new Map(), h); if (res) return { ...res.q, previas: [...res.e.keys()] }; }
  }
  return { ...r, previas };
}

// ---------- cómo se llama cada cosa
export function nombreParte(modelo, ctx, key) {
  const p = key.split('|');
  if (key === 'giro') return 'La puerta giratoria';
  if (p.length === 1) { const m = modelo.modulos.find((x) => x.id === ctx.deClave); return partesInterior(m || {}).find((q) => q.key === key)?.nombre || 'Una puerta'; }
  const m = modelo.modulos.find((x) => x.id === p[0]);
  if (p[1] === 'tapa') return 'La cubierta con su conservadora (sube con pistones)';
  if (p[1] === 'rinc') return /^e/.test(p[3]) ? 'Lo escondido del rincón' : /^m/.test(p[3]) ? 'Lo de la puerta del rincón' : 'El carro del rincón';
  const c = celdas(m).find((q) => q.col === +p[2] && q.fila === +p[3]);
  const que = c?.tipo === 'cajon' ? 'Cajón' : 'Puerta';
  const n = new Set(celdas(m).map((q) => q.col)).size, f = celdas(m).filter((q) => q.col === c?.col).length;
  return `${que}${n > 1 ? ` de la columna ${+p[2] + 1}` : ''}${f > 1 ? `, fila ${+p[3] + 1} (desde abajo)` : ''}${p[4] ? `, hoja ${+p[4].slice(1) + 1}` : ''}`;
}
// Con qué topa, dicho con nombre: el electrodoméstico, el muro o la pieza exacta y de qué mueble (dueño, 2026-12-11:
// «el aviso debe ser más específico»). `propios` = ids del mueble que se abre. Lo usan el editor y el portal.
export function nombreContra(modelo, con, propios = new Set()) {
  if (!con) return 'otra pieza';
  const ref = String(con.ref || ''), p = ref.split('|');
  if (p[0] === 'muro') { const mu = modelo.espacio?.muros?.[+p[1]]; return mu?.etiqueta ? `el muro «${mu.etiqueta}»` : 'el muro'; }
  if (p[0] === 'vano') return 'una ventana o puerta del muro';
  if (p[0] === 'obj') { const o = (modelo.objetos || []).find((x) => x.id === p[1]); return o ? `${/^(el|la|los|las)\s/i.test(o.nombre || '') ? '' : 'el electrodoméstico '}${o.nombre || o.tipo}` : 'un electrodoméstico'; }
  const m = modelo.modulos.find((x) => x.id === con.mod);
  if (m?.artefacto) return `${m.nombre || 'la cocina o artefacto'} (artefacto de piso)`;
  const dueno = propios.has(con.mod) ? 'del mismo mueble' : m?.nombre ? `de «${m.nombre}»` : 'del mueble de al lado';
  if (con.an) {
    const n = nombreParte(modelo, { deClave: con.mod }, sinPaso(con.an)).replace(/^./, (c) => c.toLowerCase());
    return `${/^(puerta|repisa|carro)/.test(n) ? 'la ' : /^caj/.test(n) ? 'el ' : ''}${n} ${dueno}`;
  }
  const t = p.slice(1).join('|');
  const pieza = /^a\|/.test(t) ? 'el lavaplatos o la encimera (su cuba baja bajo la cubierta)' : /zocalo/.test(t) ? 'el zócalo' : /cubierta/.test(t) ? 'la cubierta' : /tirador|(^|\|)tir/.test(t) ? 'un tirador'
    : /soporte/.test(t) ? 'un soporte' : /rep/.test(t) ? 'una repisa' : /(^|\|)div/.test(t) ? 'una división' : /fondo|trasera/.test(t) ? 'la trasera'
    : /izq/.test(t) ? 'el costado izquierdo' : /der/.test(t) ? 'el costado derecho' : /techo/.test(t) ? 'el techo' : /base|piso/.test(t) ? 'la base'
    : /^f\|/.test(t) ? 'un frente' : 'una pieza';
  return `${pieza} ${dueno}`;
}
function nombreChoque(modelo, ctx, con) { return con ? nombreContra(modelo, con, ctx.propios) : 'algo'; }

// ---------- la revisión
const LADOS = [['a la izquierda', [-1, 0]], ['a la derecha', [1, 0]], ['por delante', [0, 1]]];
// cuánto habría que alejar lo de afuera (mueble, muro, artefacto), y hacia qué lado, para que abra completo
function separacion(ctx, key, ry) {
  const c = Math.cos(rad(ry)), s = Math.sin(rad(ry));
  let mejor = null;
  for (const [lado, [lx, lz]] of LADOS) {
    const dir = [lx * c + lz * s, 0, -lx * s + lz * c], abre = (d) => conPrevias(ctx, key, [dir[0] * d, 0, dir[2] * d]).t >= .99;
    const tope = mejor ? mejor.cm : 40; if (!abre(tope)) continue;
    let lo = 0, hi = tope;
    while (hi - lo > .5) { const m = (lo + hi) / 2; if (abre(m)) hi = m; else lo = m; }
    const cm = Math.ceil(hi * 2) / 2;
    if (!mejor || cm < mejor.cm) mejor = { cm, lado };
  }
  return mejor;
}

const unidad0 = (modelo, id) => modelo.modulos.find((x) => x.id === id)?.anexo?.esq || id; // el esquinero al que pertenece un brazo
// Revisa las partes que se mueven de un mueble (el brazo va con su esquinero). Devuelve solo lo que no abre completo.
// Las partes que se mueven. Lo apoyado sobre el carro de otro mueble (un bidón) no vuelve a ese carro parte de este
const partesDe = (obra, propios, giro = false) => [...obra.anims.keys()].filter((k) => !k.endsWith('#2') && (giro || k !== 'giro')
  && obra.cuerpos.some((b) => sinPaso(b.an) === k && (!b.ref.startsWith('obj|') || propios.has(k.split('|')[0]))));

// El mismo cálculo para el editor y para el estudio/portal (dueño, 2026-12-11: «la fabricación siempre manda»): los sólidos
// son los de fabricación y la tolerancia es la del editor (TOL). La vista del cliente solo dibuja; no decide qué abre.
function contextoFisico(modelo, id, mats, raizDe = id) {
  const modulos = new Map(modelo.modulos.map((m) => [m.id, m]));
  const unidad = (x) => modulos.get(x)?.anexo?.esq || x;
  const raiz = unidad(raizDe), propios = new Set(modelo.modulos.filter((x) => unidad(x.id) === raiz).map((x) => x.id));
  const obra = escenario(modelo, id, mats, true);
  return { modulos, unidad, raiz, propios, ctx: { obra, modulos, unidad, propios, deClave: raiz } };
}

export function revisarModulo(modelo, id, mats = {}) {
  const m0 = modelo.modulos.find((x) => x.id === id); if (!m0 || m0.artefacto) return { partes: 0, fallas: [] };
  const { modulos, unidad, raiz, propios, ctx } = contextoFisico(modelo, unidad0(modelo, id), mats, id);
  const obra = ctx.obra;
  const claves = partesDe(obra, propios, true);
  const vuelta = obra.anims.get('giro'); if (vuelta) vuelta.a = { ...vuelta.a, ry: vuelta.c.ry + 360 }; // «Dejar girada» son 180°, pero en uso da la vuelta completa
  const fallas = [];
  for (const key of claves) {
    const r = conPrevias(ctx, key);
    if (r.t >= COMPLETA) continue;
    const an = obra.anims.get(key), gira = giraDe(an) > 1;
    const total = gira ? giraDe(an) : Math.hypot(an.a.x - an.c.x, an.a.y - an.c.y, an.a.z - an.c.z);
    const f = { id: raiz, key, parte: nombreParte(modelo, ctx, key), contra: nombreChoque(modelo, ctx, r.con), gira, total: Math.round(total), logra: Math.floor(total * r.t) };
    if (key.split('|')[1] === 'tapa') f.tapa = Math.max(30, Math.floor(f.logra / 5) * 5); // sube de canto: se baja los grados de apertura (o se sube lo que tiene encima)
    else if (r.con && !(r.con.mod && propios.has(r.con.mod))) f.separar = separacion(ctx, key, +modulos.get(raiz).rotacion || 0);
    if (key.split('|')[1] === 'rinc' && /^(cuerpo\|dv|a\|)/.test(String(r.con?.an || r.con?.ref || '').split('|').slice(1).join('|'))) f.libre_arriba = true; // el carro choca con la cuba: se sube el espacio libre de arriba
    // puertas de una hoja: probar con las bisagras al otro lado, o dejarlas con tope
    const p = key.split('|');
    if (key === 'giro') f.vuelta = true;
    const esc = key.split('|')[1] === 'f' && frenteDe(modulos.get(key.split('|')[0]), +key.split('|')[2], +key.split('|')[3]);
    if (esc?.escondida && r.t > .45) { f.bolsillo = true; f.alta = /piso|base|techo|soporte|\|div/.test(r.con?.ref || ''); } // giró completa y no entra a guardarse
    if (gira && p[1] === 'f' && p.length >= 4) {
      const fr = frenteDe(modulos.get(p[0]), +p[2], +p[3]);
      if (fr?.tipo === 'puerta' && !fr.escondida && fr.bisagra !== 'arriba' && fr.bisagra !== 'abajo') {
        const otro = fr.bisagra === 'derecha' ? 'izquierda' : 'derecha';
        const copia = JSON.parse(JSON.stringify(modelo));
        frenteDe(copia.modulos.find((x) => x.id === p[0]), +p[2], +p[3]).bisagra = otro;
        const ctx2 = { ...ctx, modulos: new Map(copia.modulos.map((x) => [x.id, x])), obra: escenario(copia, raiz, mats) };
        if (conPrevias(ctx2, key).t >= COMPLETA) f.bisagra = otro;
      }
      if (fr && f.logra >= 80) f.tope = Math.floor(f.logra / 5) * 5;
    }
    fallas.push(f);
  }
  return { partes: claves.length, fallas };
}

// Aperturas en vivo del portal (dueño, 2026-12-07): ninguna pieza toca a otra, ni del mismo mueble ni de otro.
export function fisicaDe(modelo, id, mats = {}) {
  const { propios, ctx } = contextoFisico(modelo, id, mats); // lo mismo que ve el cliente (sin el detalle de fabricación)
  const claves = partesDe(ctx.obra, propios);
  return { claves, propios, limite: (key, t0, t1, est = new Map()) => (claves.includes(key) ? barrido(ctx, key, est, null, t0, t1) : { t: t1 }) };
}

export function textoFalla(f) {
  const abre = f.logra < 3 ? (f.vuelta ? 'no gira' : 'no abre') : f.bolsillo ? 'gira, pero no entra en su bolsillo' : f.vuelta ? `no da la vuelta completa (se detiene a los ${f.logra}°)` : f.gira ? `abre ${f.logra}° de ${f.total}°` : `sale ${f.logra} de ${f.total} cm`;
  const arreglos = [];
  if (f.bolsillo && f.alta) arreglos.push('que la puerta quede más baja que el hueco (hoy tapa por fuera la base o el soporte, y así no puede guardarse)');
  if (f.separar) arreglos.push(`dejar ${String(f.separar.cm).replace('.', ',')} cm más ${f.separar.lado} (pieza de ajuste o mover)`);
  if (f.libre_arriba) arreglos.push('subir «Libre arriba» del rincón (5 cm o más deja pasar la cuba y el sifón)');
  if (f.tapa) arreglos.push(`bajar la «Apertura» de la cubierta a ${f.tapa}° (panel de la cubierta) o subir lo que tiene encima`);
  if (f.bisagra) arreglos.push(`poner las bisagras a la ${f.bisagra}`);
  if (f.tope) arreglos.push(`usar la puerta con tope a ${f.tope}°`);
  if (!f.gira && f.logra >= 25 && !f.separar) arreglos.push(`usar una corredera de ${[25, 30, 35, 40, 45, 50, 55, 60].filter((l) => l <= f.logra).pop()} cm`);
  return { que: `${f.parte}: ${abre}, topa con ${f.contra}.`, arreglo: arreglos.length ? `Para que abra: ${arreglos.join(', o ')}.` : 'Revisa el diseño: moverlo no alcanza.' };
}
