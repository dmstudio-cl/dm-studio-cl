// Apariencia «lámina» (dibujo de arquitectura): sombras duras de un sol fijo, proyectadas sobre el piso, los muros
// y las caras de los muebles. Todo en JavaScript y SVG, sin tarjeta gráfica: se calcula una vez cada vez que se
// dibuja el modelo; girar la cámara no cuesta nada, porque el sol está fijo en la habitación.
//
// Cómo: de cada cara se saca su rectángulo en cm (leyendo sus transformaciones CSS). Cada cara que «tapa» el sol
// se proyecta, siguiendo la dirección de la luz, sobre cada cara iluminada que tiene detrás; lo que cae dentro de
// esa cara se pinta en un SVG propio. Ejes de CSS: x a la derecha, y hacia abajo, z hacia el espectador.

// Dirección en que viaja la luz de partida: desde arriba, a la izquierda y por delante
export const SOL = normalizar([.5, .74, -.44]);
// Luz que entra por un muro (dueño, 2026-11-30): viaja desde el muro hacia la habitación, bajando y en diagonal (40°
// hacia la derecha mirando el muro desde adentro). Recibe la normal del muro hacia adentro, en planta [x, z]
const GIRO = 40 * Math.PI / 180;
export function solDeMuro([nx, nz]) {
  const x = nx * Math.cos(GIRO) + nz * Math.sin(GIRO), z = nz * Math.cos(GIRO) - nx * Math.sin(GIRO);
  return normalizar([x * .67, .74, z * .67]);
}
const SVG = 'http://www.w3.org/2000/svg';
// muros de hormigón y suelo claros cuando el proyecto no tiene acabados (los del proyecto mandan)
export const MATS_LAMINA = { muro: '#a9a69e', piso: '#aaa393' };

function normalizar(v) { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 'translate3d(1em, …) rotateY(…) translate(-50%, -50%)' → matriz en cm (1 em = 1 cm, así que em se lee como px)
function matrizDe(el, w, h) {
  const t = (el.style.transform || '').replace('translate(-50%, -50%)', `translate(${-w / 2}px, ${-h / 2}px)`).replace(/(\d)em\b/g, '$1px');
  return new DOMMatrix(t || undefined);
}
// Rectángulo de una cara en el espacio del modelo: origen, ejes unitarios, normal, medidas
function plano(el, raiz) {
  const w = parseFloat(el.style.width) || 0, h = parseFloat(el.style.height) || 0;
  if (!w || !h) return null;
  let M = matrizDe(el, w, h);
  for (let n = el.parentElement; n && n !== raiz; n = n.parentElement) {
    if (n.style.display === 'none') return null;
    M = matrizDe(n, 0, 0).multiply(M);
  }
  const en = (u, v, z = 0) => { const p = M.transformPoint(new DOMPoint(u, v, z, 1)); return [p.x, p.y, p.z]; };
  const o = en(0, 0), eu = normalizar(resta(en(1, 0), o)), ev = normalizar(resta(en(0, 1), o)), n = normalizar(resta(en(0, 0, 1), o));
  return { el, w, h, o, eu, ev, n, v4: [o, en(w, 0), en(w, h), en(0, h)] };
}

// Recorta un polígono dejando la parte con f(p) >= 0 (Sutherland-Hodgman, una arista)
function recortar(pts, f) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((c, k) => c + (b[k] - c) * t)); }
  }
  return out;
}

// Caja en la «vista del sol» (plano perpendicular a la luz): si dos no se cruzan ahí, una no puede sombrear a la otra
function ejesSol(s) {
  const a = normalizar([-s[2], 0, s[0]]), b = normalizar([s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]]);
  return { s, a, b };
}
function vistaSol(p, E) {
  const a = p.v4.map((q) => punto(q, E.a)), b = p.v4.map((q) => punto(q, E.b)), d = p.v4.map((q) => punto(q, E.s));
  p.a0 = Math.min(...a); p.a1 = Math.max(...a); p.b0 = Math.min(...b); p.b1 = Math.max(...b); p.cerca = Math.min(...d);  p.lejos = Math.max(...d);
  return p;
}

// Polígonos de sombra (en cm dentro de la cara receptora) que proyectan las caras de «tapan»
function sombrasEn(r, tapan, sol) {
  const pend = punto(sol, r.n);
  if (pend > -.03) return []; // mira para otro lado que el sol: ya queda oscura por su orientación
  const polis = [];
  for (const c of tapan) {
    if (c.el === r.el || c.a0 > r.a1 || c.a1 < r.a0 || c.b0 > r.b1 || c.b1 < r.b0 || c.cerca > r.lejos) continue;
    const delante = recortar(c.v4, (p) => punto(resta(p, r.o), r.n) - .12); // solo lo que está delante de la cara
    if (delante.length < 3) continue;
    let q = delante.map((p) => {
      const t = punto(resta(p, r.o), r.n) / -pend, s = [p[0] + sol[0] * t, p[1] + sol[1] * t, p[2] + sol[2] * t], d = resta(s, r.o);
      return [punto(d, r.eu), punto(d, r.ev)];
    });
    for (const f of [(p) => p[0], (p) => r.w - p[0], (p) => p[1], (p) => r.h - p[1]]) { q = recortar(q, f); if (q.length < 3) break; }
    if (q.length < 3) continue;
    let area = 0;
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(area) < .6) continue;
    polis.push(area < 0 ? q.reverse() : q); // todos en el mismo sentido: al superponerse no se anulan
  }
  return polis;
}

// Agrega a un elemento su capa de sombra (una sola forma: las sombras que se cruzan no se oscurecen dos veces)
function pintar(el, w, h, polis) {
  if (!polis.length) return;
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('class', 'c3-som'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('preserveAspectRatio', 'none');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', polis.map((q) => 'M' + q.map(([u, v]) => `${u.toFixed(2)} ${v.toFixed(2)}`).join('L') + 'Z').join(''));
  s.append(p); el.append(s);
}

export function quitarSombras(raiz) { raiz.querySelectorAll('.c3-som, .c3-som-piso').forEach((x) => x.remove()); }

// caras: elementos .c3-f del escenario; rig: su contenedor; limites: { x0, x1, z0, z1 } para el suelo sin piso dibujado;
// sol: dirección en que viaja la luz
export function sombrear(rig, caras, limites, sol = SOL) {
  quitarSombras(rig);
  const E = ejesSol(sol);
  const planos = [];
  for (const el of caras) {
    if (el.classList.contains('c3-tenue') || el.classList.contains('c3-tenue-ed')) continue; // lo atenuado no da ni recibe sombra
    const p = plano(el, rig); if (p) planos.push(vistaSol(p, E));
  }
  // Tapan el sol las caras que lo miran (en un tablero cerrado bastan para dibujar toda su sombra: la mitad de trabajo).
  // Los muros y vanos no tapan (si no, la «casa de muñecas» quedaría entera en sombra)
  const tapan = planos.filter((p) => punto(sol, p.n) < -.001 && !/^(muro|vano)\|/.test(p.el.dataset.ref || ''));
  for (const r of planos) pintar(r.el, r.w, r.h, sombrasEn(r, tapan, sol));
  // el suelo: el piso dibujado (con la forma de la habitación) o, si no hay, un rectángulo con margen
  const piso = rig.querySelector(':scope > .c3-piso'), suelo = document.createElement('div');
  suelo.className = 'c3-floor c3-som-piso';
  if (piso) { suelo.style.width = piso.style.width; suelo.style.height = piso.style.height; suelo.style.clipPath = piso.style.clipPath; suelo.style.transform = piso.style.transform.replace('-0.05em', '-0.1em'); }
  else {
    const M = 250, w = limites.x1 - limites.x0 + M * 2, d = limites.z1 - limites.z0 + M * 2;
    suelo.style.width = w + 'em'; suelo.style.height = d + 'em';
    suelo.style.transform = `translate3d(${(limites.x0 + limites.x1) / 2}em, -0.1em, ${(limites.z0 + limites.z1) / 2}em) rotateX(90deg) translate(-50%, -50%)`;
  }
  rig.prepend(suelo);
  const r = vistaSol(plano(suelo, rig), E);
  pintar(suelo, r.w, r.h, sombrasEn(r, tapan, sol));
}
