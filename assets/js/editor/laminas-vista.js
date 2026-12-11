// Dibujo de las láminas de taller: toma las caras que arma el 3D (dibujar() de modelo.js) y las proyecta sin perspectiva
// a una imagen con el estilo «Lámina» (color plano, junta fina y sombra dura del mismo sol del sitio). Un búfer de
// profundidad decide qué queda delante, así vale para cualquier mueble (esquineros, islas, brazos) sin reglas aparte.
import { createStage } from '../css3d/engine.js';
import { plano, recortar, ejesSol, vistaSol, sombrasEn, LAMINA } from '../css3d/lamina.js';
import { dibujar } from './modelo.js';

const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const rgb = (h) => { const x = h.length === 4 ? [...h.slice(1)].map((c) => c + c).join('') : h.slice(1); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); };

// Color plano de un fondo CSS (hex, degradado, foto con color de respaldo o acabado en SVG)
export function colorPlano(bg) {
  const s = String(bg || '');
  if (s.includes('data:image')) { const m = s.match(/%23([0-9a-f]{6})/i); if (m) return rgb(`#${m[1]}`); }
  const hex = s.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi);
  if (hex) {
    if (s.startsWith('linear-gradient') && hex.length > 1) { const a = rgb(hex[0]), b = rgb(hex[1]); return a.map((v, i) => Math.round((v + b[i]) / 2)); }
    return rgb(hex[hex.length - 1]);
  }
  const c = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return c ? [+c[1], +c[2], +c[3]] : [201, 196, 186];
}

let st = null;
// Caras del modelo en cm, en coordenadas de CSS (x a la derecha, y hacia abajo, z hacia el espectador)
export function carasDe(modelo, opciones) {
  st ||= createStage(document.createElement('div'));
  dibujar(st, modelo, opciones);
  // por defecto lo que se abre se mide cerrado; con «movido», lo que va en «abrir.abiertos» se mide abierto
  if (opciones.movido) for (const g of st.rig.querySelectorAll('[data-esq-anim]')) if (opciones.abrir.abiertos.some((k) => g.dataset.esqAnim === k || g.dataset.esqAnim.startsWith(`${k}|`))) g.dataset.cerrado = g.dataset.abierto;
  const out = [];
  for (const el of st.rig.querySelectorAll('.c3-f, .c3-floor.c3-piso')) {
    if (el.classList.contains('c3-luz')) continue;
    const p = plano(el, st.rig); if (!p) continue;
    const clip = (el.style.clipPath || '').match(/^polygon\((.*)\)$/);
    let pts = p.v4;
    if (clip) {
      pts = clip[1].split(',').map((par) => {
        const [a, b] = par.trim().split(/\s+/), u = a.endsWith('%') ? parseFloat(a) / 100 * p.w : parseFloat(a), v = b.endsWith('%') ? parseFloat(b) / 100 * p.h : parseFloat(b);
        return [0, 1, 2].map((i) => p.o[i] + p.eu[i] * u + p.ev[i] * v);
      });
    }
    const piso = el.classList.contains('c3-floor'), ref = el.dataset.ref || '';
    out.push({ ...p, el, pts, ref, piso, muro: piso || /^(muro|vano|suelo)/.test(ref), color: colorPlano(el._fondo || el.style.background) });
  }
  return out;
}

// Cara hecha a mano (puntas de muro, canto del piso): esquina o, ejes eu y ev (cm), tamaño w × h y normal n
export function caraPlana(o, eu, ev, w, h, n, ref, color) {
  const p = (u, v) => [0, 1, 2].map((i) => o[i] + eu[i] * u + ev[i] * v), v4 = [p(0, 0), p(w, 0), p(w, h), p(0, h)];
  return { o, eu, ev, n, w, h, v4, pts: v4, ref, color, piso: false, muro: true };
}

// Sombras de cada cara (se calculan una vez por escena y sirven para todas las vistas)
export function sombrearCaras(caras, sol) {
  const E = ejesSol(sol), planos = caras.map((c) => vistaSol(c, E));
  const tapan = planos.filter((p) => punto(sol, p.n) < -.001 && !p.muro);
  for (const r of planos) {
    r.som = sombrasEn(r, tapan, sol).map((q) => q.map(([u, v]) => [0, 1, 2].map((i) => r.o[i] + r.eu[i] * u + r.ev[i] * v)));
    r.tono = Math.min(1, LAMINA.relleno + LAMINA.contraste * Math.max(0, -punto(r.n, sol)));
  }
  return planos;
}

// Vistas: r = derecha de la pantalla, d = abajo, t = hacia quien mira
export const VISTAS = {
  frente: (n) => ({ r: [n[2], 0, -n[0]], d: [0, 1, 0], t: [n[0], 0, n[2]] }), // n = hacia dónde mira el mueble
  planta: (n) => ({ r: [n[2], 0, -n[0]], d: [n[0], 0, n[2]], t: [0, -1, 0] }),
  lado: (n) => ({ r: [n[0], 0, n[2]], d: [0, 1, 0], t: [-n[2], 0, n[0]] }),
  iso: (hor) => { // hor = hacia dónde está quien mira, en planta
    const h = norm(hor), t = norm([h[0] * 1.2247, -1, h[2] * 1.2247]), r = norm([h[2], 0, -h[0]]);
    const d = norm([t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]]);
    return { r, d: d[1] < 0 ? d.map((c) => -c) : d, t };
  },
};
export const proyectar = (V, p) => [punto(p, V.r), punto(p, V.d), punto(p, V.t)];

// Recorta las caras dejando lo que está del lado positivo de eje·p = c (para los cortes)
export const cortar = (caras, eje, c) => caras.map((f) => ({ ...f, pts: recortar(f.pts, (p) => punto(p, eje) - c), som: f.som.map((q) => recortar(q, (p) => punto(p, eje) - c)).filter((q) => q.length > 2) })).filter((f) => f.pts.length > 2);
// Líneas donde el plano de corte atraviesa los tableros
export function lineasCorte(caras, eje, c) {
  const out = [];
  for (const f of caras) {
    if (f.muro && f.piso) continue;
    const q = [];
    for (let i = 0; i < f.pts.length; i++) {
      const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length], fa = punto(a, eje) - c, fb = punto(b, eje) - c;
      if ((fa > 0) !== (fb > 0)) { const t = fa / (fa - fb); q.push(a.map((v, k) => v + (b[k] - v) * t)); }
    }
    if (q.length === 2) out.push(q);
  }
  return out;
}

export function medir(caras, V) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const f of caras) for (const p of f.pts) { const [x, y] = proyectar(V, p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < x0 ? { x0: 0, x1: 1, y0: 0, y1: 1 } : { x0, x1, y0, y1 };
}

// Rellena un polígono de pantalla (par/impar) llamando a fn(índice de píxel, x, y)
function rellenar(pts, W, H, fn) {
  let a = 1e9, b = -1e9;
  for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  for (let y = Math.max(0, Math.ceil(a - .5)); y <= Math.min(H - 1, Math.floor(b - .5)); y++) {
    const yc = y + .5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if ((p[1] <= yc) !== (q[1] <= yc)) xs.push(p[0] + (q[0] - p[0]) * (yc - p[1]) / (q[1] - p[1]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - .5)); x < Math.min(W, xs[i + 1] - .5); x++) fn(y * W + x, x + .5, yc);
  }
}

const PPM = 7; // píxeles por mm de hoja (unos 180 puntos por pulgada)
// Imagen de las caras vistas con V a k mm por cm. Devuelve el SVG en mm con su esquina en (ox, oy) = punto (0,0) de la vista,
// y las líneas segmentadas de lo que queda detrás (de las caras que pase «ocultas»).
export function pintar(caras, V, k, ox, oy, { ocultas = null } = {}) {
  const M = medir(caras, V), ppc = k * PPM; // píxeles por cm
  const W = Math.ceil((M.x1 - M.x0) * ppc) + 4, H = Math.ceil((M.y1 - M.y0) * ppc) + 4;
  const aPx = (p) => { const [x, y, z] = proyectar(V, p); return [(x - M.x0) * ppc + 2, (y - M.y0) * ppc + 2, z]; };
  const ids = new Int32Array(W * H).fill(-1), prof = new Float32Array(W * H).fill(-1e9), som = new Uint8Array(W * H);
  caras.forEach((f, id) => {
    if (punto(f.n, V.t) < .02) return; // de espaldas
    const P = f.pts.map(aPx);
    // profundidad: plana dentro de la cara (z = a·x + b·y + c)
    const o = aPx(f.o), u = aPx(f.o.map((v, i) => v + f.eu[i] * 10)), v = aPx(f.o.map((q, i) => q + f.ev[i] * 10));
    const ux = u[0] - o[0], uy = u[1] - o[1], uz = u[2] - o[2], vx = v[0] - o[0], vy = v[1] - o[1], vz = v[2] - o[2], det = ux * vy - uy * vx;
    if (Math.abs(det) < 1e-6) return;
    const a = (uz * vy - uy * vz) / det, b = (ux * vz - uz * vx) / det, c = o[2] - a * o[0] - b * o[1];
    rellenar(P, W, H, (i, x, y) => { const z = a * x + b * y + c; if (z > prof[i] + .02) { prof[i] = z; ids[i] = id; } });
  });
  caras.forEach((f, id) => { for (const q of f.som) rellenar(q.map(aPx), W, H, (i) => { if (ids[i] === id) som[i] = 1; }); });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), img = cx.createImageData(W, H), D = img.data;
  const base = caras.map((f) => f.color.map((c) => c * f.tono));
  const igual = (a, b) => a === b || (a >= 0 && b >= 0 && caras[a].muro && caras[b].muro && punto(caras[a].n, caras[b].n) > .99 && String(base[a]) === String(base[b]));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, id = ids[i];
    if (id < 0) continue;
    let [r, g, b] = base[id];
    if (som[i]) { const s = LAMINA.sombra; r = r * (1 - s) + 43 * s; g = g * (1 - s) + 35 * s; b = b * (1 - s) + 24 * s; }
    const borde = x === 0 || y === 0 || !igual(id, ids[i - 1]) || !igual(id, ids[i - W]) || (x < W - 1 && ids[i + 1] < 0) || (y < H - 1 && ids[i + W] < 0);
    if (borde) { r = r * .35 + 38 * .65; g = g * .35 + 28 * .65; b = b * .35 + 18 * .65; }
    D.set([r, g, b, 255], i * 4);
  }
  cx.putImageData(img, 0, 0);
  const X = (x) => ox + x * k, Y = (y) => oy + y * k;
  let svg = `<image href="${cv.toDataURL('image/png')}" x="${(X(M.x0) - 2 / PPM).toFixed(2)}" y="${(Y(M.y0) - 2 / PPM).toFixed(2)}" width="${(W / PPM).toFixed(2)}" height="${(H / PPM).toFixed(2)}" preserveAspectRatio="none"/>`;
  if (ocultas) {
    const hechas = new Set();
    for (const f of caras) {
      if (f.muro || !ocultas(f)) continue;
      const P = f.pts.map(aPx);
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3);
        if (L < 8) continue;
        let ini = null, fin = null;
        const cerrar = () => {
          if (ini && Math.hypot(fin[0] - ini[0], fin[1] - ini[1]) > 8) {
            const q = [ini, fin].map(([px, py]) => `${(X(M.x0) + (px - 2) / PPM).toFixed(1)},${(Y(M.y0) + (py - 2) / PPM).toFixed(1)}`).sort(), clave = q.join(' ');
            if (!hechas.has(clave)) { hechas.add(clave); svg += `<polyline points="${clave}" fill="none" stroke="#261c12" stroke-width=".13" stroke-dasharray="1.1 .8"/>`; }
          }
          ini = null;
        };
        for (let s = 0; s <= n; s++) {
          const t = s / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
          let tapado = true; // en los cantos del contorno basta que un píxel vecino deje ver la línea
          for (let dy = -2; dy <= 2 && tapado; dy += 2) for (let dx = -2; dx <= 2 && tapado; dx += 2) {
            const j = Math.min(H - 1, Math.max(0, Math.round(py + dy - .5))) * W + Math.min(W - 1, Math.max(0, Math.round(px + dx - .5)));
            if (prof[j] <= z + .8) tapado = false;
          }
          if (tapado) { ini ||= [px, py]; fin = [px, py]; } else cerrar();
        }
        cerrar();
      }
    }
  }
  return { svg, M, X, Y, punto: (p) => { const [x, y] = proyectar(V, p); return [X(x), Y(y)]; } };
}
