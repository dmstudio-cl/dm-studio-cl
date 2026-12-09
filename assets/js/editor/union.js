// Compartimento compartido entre 2 space corner (dueño, 2026-11-29). Dos esquineros tipo 3 que quedan frente a frente en
// el mismo muro, tocándose, se unen: salen los 2 costados rectos del encuentro (las divisiones diagonales, que llevan las
// correderas, se mantienen), queda un compartimento en trapecio isósceles con UNA puerta, que cuelga de una de las
// diagonales con bisagras de 45°, una repisa isósceles de una pieza y los soportes de una sola pieza de lado a lado.
// Uno de los 2 es el «dueño»: lleva la puerta, la repisa y los soportes compartidos. Cada uno guarda en m.union los datos
// del otro, así el dibujo, el despiece y el portal trabajan módulo por módulo. Funciones puras sobre el modelo.
import { girar } from './modelo.js';
import { geoEsquinero, ladoUnion, repisasTrap, PUERTA_DESDE } from './esquinero.js';
import { anchoEsquinero } from './vecinos.js';

const r1 = (v) => Math.round(v * 10) / 10;
const r3 = (v) => Math.round(v * 1000) / 1000;
const cm = (v) => `${r1(v)}`.replace('.', ',');
export const MARGEN_UNION = 30; // se pueden unir si entre sus puntas hay hasta 30 cm (o se pisan hasta 30): se ajusta el otro
const sirve = (m) => m?.tipo === 'esquinero' && !m.aereo && m.solucion === '3';
const largoDe = (m, l) => (l === 'a' ? +m.ancho : +m.profundidad);
export const nombreLado = (l) => (l === 'a' ? 1 : 2);

const mundo = (m, lx, lz) => { const [dx, dz] = girar(lx, lz, +m.rotacion || 0); return [+m.x + dx, +m.z + dz]; };
// Punta de un lado (en la línea del frente del cuerpo) y hacia dónde apunta ese lado desde su rincón
function punta(m, l) {
  const g = geoEsquinero(m);
  const p = l === 'a' ? mundo(m, g.X(0), g.fa) : mundo(m, g.X(g.xb), g.L);
  const d = girar(...(l === 'a' ? [g.izq ? 1 : -1, 0] : [0, 1]), +m.rotacion || 0);
  return { p, d, g };
}
const rincon = (m) => { const g = geoEsquinero(m); return mundo(m, g.X(g.W), 0).map(r1); };
// ¿Se enfrentan esos 2 lados? Devuelve lo que falta para tocarse (negativo = se pisan) o null
function encuentro(a, la, b, lb) {
  const A = punta(a, la), B = punta(b, lb), fondo = (g, l) => (l === 'a' ? g.fa : g.fb);
  if (A.d[0] * B.d[0] + A.d[1] * B.d[1] > -.999) return null; // no se miran
  const dx = B.p[0] - A.p[0], dz = B.p[1] - A.p[1];
  if (Math.abs(dx * A.d[1] - dz * A.d[0]) > .3) return null; // frentes en distinta línea
  if (Math.abs(fondo(A.g, la) - fondo(B.g, lb)) > .2 || Math.abs(+a.alto - +b.alto) > .2 || Math.abs(A.g.Z - B.g.Z) > .2 || Math.abs((+a.elevacion || 0) - (+b.elevacion || 0)) > .2) return null;
  return dx * A.d[0] + dz * A.d[1];
}
function alargar(m, l, d) { const v = r3(largoDe(m, l) + d); if (l === 'a') anchoEsquinero(m, v); else m.profundidad = v; }
const cabe = (m, l) => ladoUnion(geoEsquinero(m), l).lat >= -.05;

// Space corners con los que se puede unir por el lado l: [{ id, nombre, lado, falta }]
export function candidatosUnion(modelo, e, l) {
  if (!sirve(e) || e.union || e[`anexo_${l}`]) return [];
  const out = [];
  for (const p of modelo.modulos) {
    if (p === e || p.id === e.id || !sirve(p) || p.union) continue;
    for (const q of ['a', 'b']) {
      if (p[`anexo_${q}`]) continue;
      const g = encuentro(e, l, p, q);
      if (g != null && Math.abs(g) <= MARGEN_UNION && ladoUnion(geoEsquinero(p), q).lat + g >= -.05) out.push({ id: p.id, nombre: p.nombre, lado: q, falta: g });
    }
  }
  return out;
}
function datos(m, p, l, q, dueno, repisas) {
  const o = ladoUnion(geoEsquinero(p), q);
  return { lado: l, con: p.id, dueno, nombre: p.nombre, ext: r3(o.lat), atras: r3(o.atras), frente: r3(o.frente), sopF: r3(o.sopF), sopA: r3(o.sopA),
    repisas, largo: largoDe(m, l), rincon: rincon(m), ...(m.union && 'zx' in m.union ? { zx: m.union.zx } : {}) };
}
function actualizar(a, b) { // a = dueño
  const la = a.union.lado, lb = b.union.lado, n = repisasTrap(a);
  const ua = datos(a, b, la, lb, true, n), ub = datos(b, a, lb, la, false, n);
  a.union = ua; b.union = ub;
}
// Zócalo del extremo del encuentro a ras (0), para que se vea continuo; al separar vuelve a lo que tenía
function zocaloJunto(m, l) { const k = `zocalo_ext_${l}`; m.union.zx = m[k] ?? null; m[k] = 0; }
function soltar(m) {
  const u = m.union; if (!u) return;
  const k = `zocalo_ext_${u.lado}`;
  if ('zx' in u && +m[k] === 0) { if (u.zx == null) delete m[k]; else m[k] = u.zx; }
  delete m.union;
}
export function unirCompartimentos(modelo, e, l, idOtro, q) {
  const c = candidatosUnion(modelo, e, l).find((x) => x.id === idOtro && x.lado === q);
  if (!c) return { error: 'No se pueden unir: deben ser 2 space corner frente a frente en el mismo muro, con el mismo fondo, alto y zócalo, y sin secciones en esos lados.' };
  const p = modelo.modulos.find((x) => x.id === idOtro), antes = largoDe(p, q);
  alargar(p, q, c.falta);
  e.union = { lado: l, con: p.id, dueno: true }; p.union = { lado: q, con: e.id, dueno: false };
  zocaloJunto(e, l); zocaloJunto(p, q); actualizar(e, p);
  return { aviso: `Compartimentos unidos: una sola puerta de ${cm(anchoPuertaCentral(e))} cm.${Math.abs(c.falta) > .05 ? ` El lado ${nombreLado(q)} de «${p.nombre}» pasa de ${cm(antes)} a ${cm(largoDe(p, q))} cm para que se toquen.` : ''}` };
}
export function separarCompartimentos(modelo, m) {
  const p = modelo.modulos.find((x) => x.id === m.union?.con);
  if (p?.union?.con === m.id) soltar(p);
  soltar(m);
}
// Para agrandar el frente del cajón de uno más allá de lo que deja su lado del encuentro, el encuentro se corre: ese
// lado crece y el otro se acorta (dueño, 2026-11-29). Devuelve el aviso si no se puede, o nada si quedó hecho.
export function frenteCajonEnUnion(modelo, m, v) {
  const antes = m.frente_cajon, g = geoEsquinero(m), l = m.union?.lado, p = l && modelo.modulos.find((x) => x.id === m.union.con);
  const pedido = r1(v), deshacer = () => { if (antes == null) delete m.frente_cajon; else m.frente_cajon = antes; };
  if (pedido < 20) return 'El frente del cajón mide al menos 20 cm.';
  m.frente_cajon = pedido;
  const topeEncuentro = p ? (l === 'a' ? g.W - g.fb : g.L - g.fa) - g.T - 5 : Infinity, falta = r3(pedido - topeEncuentro);
  if (p && falta > .001) {
    const q = p.union.lado, gp = geoEsquinero(p), topeOtro = (q === 'a' ? gp.W - gp.fb : gp.L - gp.fa) - gp.T - 5;
    if (topeOtro - falta < gp.ld - .05) { deshacer(); return `No alcanza: al correr el encuentro, el frente del cajón de «${p.nombre}» tendría que achicarse. Primero redúcelo o alarga el muro.`; }
    alargar(m, l, falta);
  }
  const real = geoEsquinero(m).ld;
  if (Math.abs(real - pedido) > .05) { if (p && falta > .001) alargar(m, l, -falta); deshacer(); return `El frente del cajón de «${m.nombre}» llega hasta ${cm(real)} cm con esos largos: alarga su otro lado.`; }
  return undefined;
}
// Ancho de la puerta compartida (medida final), visto desde cualquiera de los 2
export function anchoPuertaCentral(m) {
  if (!m.union) return 0;
  return ladoUnion(geoEsquinero(m), m.union.lado).lat + (+m.union.ext || 0) - 2 * PUERTA_DESDE;
}
// Tras cualquier cambio: si uno cambió el largo de ese lado, el otro se ajusta para seguir tocándose; si se separan, se
// mueve uno o dejan de ser space corner, se deshace la unión. Devuelve los avisos.
export function sincronizarUniones(modelo) {
  const avisos = [], de = (id) => modelo.modulos.find((x) => x.id === id);
  for (const m of modelo.modulos.filter((x) => x.union)) {
    if (!m.union) continue;
    const p = de(m.union.con);
    if (!p || p.union?.con !== m.id) { soltar(m); avisos.push(`«${m.nombre}» ya no comparte compartimento`); continue; }
    if (!m.union.dueno) continue; // se revisa desde el dueño
    const l = m.union.lado, q = p.union.lado;
    const romper = (por) => { separarCompartimentos(modelo, m); avisos.push(`Los compartimentos de «${m.nombre}» y «${p.nombre}» se separaron: ${por}`); };
    if (!sirve(m) || !sirve(p) || m[`anexo_${l}`] || p[`anexo_${q}`]) { romper('los 2 deben ser space corner, sin secciones en esos lados'); continue; }
    let g = encuentro(m, l, p, q);
    if (g == null) { romper('ya no quedan frente a frente con el mismo fondo, alto y zócalo'); continue; }
    if (Math.abs(g) > .05) {
      const quieto = (x) => x.union.rincon && rincon(x).every((v, i) => Math.abs(v - x.union.rincon[i]) < .15);
      const cambio = (x, k) => Math.abs(largoDe(x, k) - +x.union.largo) > .05;
      const otro = !quieto(m) || !quieto(p) ? null : cambio(m, l) && !cambio(p, q) ? [p, q] : cambio(p, q) && !cambio(m, l) ? [m, l] : null;
      if (!otro) { romper('ya no se tocan'); continue; }
      alargar(otro[0], otro[1], g);
      if (!cabe(otro[0], otro[1])) { alargar(otro[0], otro[1], -g); romper('el otro lado no alcanza a acortarse tanto'); continue; }
      avisos.push(`El lado ${nombreLado(otro[1])} de «${otro[0].nombre}» queda de ${cm(largoDe(otro[0], otro[1]))} cm para seguir tocando al otro`);
    }
    actualizar(m, p);
  }
  return avisos;
}
