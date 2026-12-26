// Apariencia «lámina» (dibujo de arquitectura): sombras duras de un sol fijo, proyectadas sobre el piso, los muros
// y las caras de los muebles. Todo en JavaScript y SVG, sin tarjeta gráfica: se calcula una vez cada vez que se
// dibuja el modelo; girar la cámara no cuesta nada, porque el sol está fijo en la habitación. Abrir una puerta o un
// cajón tampoco (dueño, 2026-12-07): la sombra queda «horneada» con todo cerrado.
//
// Cómo: de cada cara se saca su rectángulo en cm (leyendo sus transformaciones CSS). Cada cara que «tapa» el sol
// se proyecta, siguiendo la dirección de la luz, sobre cada cara iluminada que tiene detrás; lo que cae dentro de
// esa cara se pinta en un SVG propio. Ejes de CSS: x a la derecha, y hacia abajo, z hacia el espectador.

// Luz y sombra de la lámina. Estos son los valores de partida; cada proyecto puede traer los suyos (espacio.lamina),
// que el estudio ajusta en el editor («Luz y sombra»). El Worker repite estos límites
export const LAMINA = {
  sombra: .4, colorSombra: '#2b2318', // sombra proyectada: oscuridad y color
  giro: 0, altura: 48,                // sol: giro sobre la dirección de cada proyecto y altura sobre el horizonte (°)
  relleno: .66, contraste: .46,       // brillo de una cara = relleno + contraste × cuánto mira al sol
  junta: .26, grano: .5,              // línea entre piezas y grano del papel
};
// clave, nombre, para qué sirve, mínimo, máximo, paso (sin mínimo = color)
export const PERILLAS = [
  ['giro', 'Azimut del sol', 'de qué lado entra (°)', -90, 90, 5],
  ['altura', 'Elevación del sol', 'bajo = sombras largas (°)', 20, 75, 1],
  ['sombra', 'Sombra proyectada', 'qué tan oscura es', 0, .7, .02],
  ['colorSombra', 'Temperatura de la sombra', 'café = cálida · azul = fría'],
  ['relleno', 'Luz de relleno', 'brillo de lo que no mira al sol', .45, .95, .01],
  ['contraste', 'Modelado de volúmenes', 'diferencia entre una cara y otra', 0, .7, .01],
  ['junta', 'Arista entre piezas', 'la línea fina de cada tablero', 0, .6, .02],
  ['grano', 'Grano del papel', 'textura de la lámina', 0, 1, .05],
];
export const PARTIDA = Object.freeze({ ...LAMINA });
// Pone los valores de un proyecto (lo que no traiga vuelve a la partida) y avisa a las escenas solo si cambió algo
export function usarLamina(propios) {
  const v = { ...PARTIDA };
  for (const [k, , , min, max] of PERILLAS) {
    const x = propios?.[k];
    if (min === undefined) { if (/^#[0-9a-f]{6}$/i.test(x)) v[k] = x; } else if (x !== undefined && x !== '' && x !== null && Number.isFinite(+x)) v[k] = Math.max(min, Math.min(max, +x));
  }
  if (Object.keys(v).every((k) => v[k] === LAMINA[k])) return;
  Object.assign(LAMINA, v);
  if (typeof document === 'undefined') return;
  const r = document.documentElement.style;
  r.setProperty('--c3-som', v.sombra); r.setProperty('--c3-som-color', v.colorSombra);
  r.setProperty('--c3-junta', v.junta); r.setProperty('--c3-grano', v.grano);
  dispatchEvent(new Event('lamina-ajuste'));
}
export function solAjustado([x, y, z]) {
  const a = LAMINA.giro * Math.PI / 180, h = LAMINA.altura * Math.PI / 180, r = Math.hypot(x, z) || 1, cx = x / r, cz = z / r;
  return [(cx * Math.cos(a) + cz * Math.sin(a)) * Math.cos(h), Math.sin(h), (cz * Math.cos(a) - cx * Math.sin(a)) * Math.cos(h)];
}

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
function matrizDe(el, w, h) { // lo que se abre se mide siempre cerrado (data-cerrado)
  const t = (el.dataset.cerrado || el.style.transform || '').replace('translate(-50%, -50%)', `translate(${-w / 2}px, ${-h / 2}px)`).replace(/(\d)em\b/g, '$1px');
  return new DOMMatrix(t || undefined);
}
// Rectángulo de una cara en el espacio del modelo: origen, ejes unitarios, normal, medidas
export function plano(el, raiz) {
  const w = parseFloat(el.style.width) || 0, h = parseFloat(el.style.height) || 0;
  if (!w || !h) return null;
  let M = matrizDe(el, w, h);
  for (let n = el.parentElement; n && n !== raiz; n = n.parentElement) {
    if (n.style.display === 'none') return null;
    M = matrizDe(n, 0, 0).multiply(M);
  }
  const en = (u, v, z = 0) => { const p = M.transformPoint(new DOMPoint(u, v, z, 1)); return [p.x, p.y, p.z]; };
  const o = en(0, 0), eu = normalizar(resta(en(1, 0), o)), ev = normalizar(resta(en(0, 1), o)), n = normalizar(resta(en(0, 0, 1), o));
  const [a, b] = el.dataset.torno ? el.dataset.torno.split(',').map((v) => v * w) : [0, 0]; // trapecio de un torno
  return { el, w, h, o, eu, ev, n, v4: [en(a, 0), en(w - a, 0), en(w - b, h), en(b, h)] };
}

// Grupo que se abre al que pertenece una cara (el de más afuera), o null si es parte fija
function grupoMovil(el, raiz) {
  let g = null;
  for (let n = el.parentElement; n && n !== raiz; n = n.parentElement) if (n.dataset.esqAnim) g = n;
  return g;
}

// Recorta un polígono dejando la parte con f(p) >= 0 (Sutherland-Hodgman, una arista)
export function recortar(pts, f) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((c, k) => c + (b[k] - c) * t)); }
  }
  return out;
}

// Caja en la «vista del sol» (plano perpendicular a la luz): si dos no se cruzan ahí, una no puede sombrear a la otra
export function ejesSol(s) {
  const a = normalizar([-s[2], 0, s[0]]), b = normalizar([s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]]);
  return { s, a, b };
}
export function vistaSol(p, E) {
  const a = p.v4.map((q) => punto(q, E.a)), b = p.v4.map((q) => punto(q, E.b)), d = p.v4.map((q) => punto(q, E.s));
  p.a0 = Math.min(...a); p.a1 = Math.max(...a); p.b0 = Math.min(...b); p.b1 = Math.max(...b); p.cerca = Math.min(...d);  p.lejos = Math.max(...d);
  return p;
}

// Polígonos de sombra (en cm dentro de la cara receptora) que proyectan las caras de «tapan»
export function sombrasEn(r, tapan, sol) {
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
    if (el.classList.contains('c3-tenue') || el.classList.contains('c3-tenue-ed') || el.classList.contains('c3-fantasma')) continue; // lo atenuado no da ni recibe sombra
    const p = plano(el, rig); if (p) { p.mov = grupoMovil(el, rig); planos.push(vistaSol(p, E)); }
  }
  // Tapan el sol las caras que lo miran (en un tablero cerrado bastan para dibujar toda su sombra: la mitad de trabajo).
  // Los muros y vanos no tapan (si no, la «casa de muñecas» quedaría entera en sombra)
  const tapan = planos.filter((p) => punto(sol, p.n) < -.001 && !/^(muro|vano)\|/.test(p.el.dataset.ref || ''));
  // Lo que se abre no da sombra a lo fijo: al abrirlo nada queda con la sombra de la puerta cerrada. En cada puerta o
  // cajón solo recibe sombra su frente (cubierta, tirador); la caja queda limpia para cuando sale
  const fijos = tapan.filter((p) => !p.mov), propios = new Map(), frentes = new Map();
  for (const p of tapan) if (p.mov) { if (!propios.has(p.mov)) propios.set(p.mov, []); propios.get(p.mov).push(p); }
  const vertical = (p) => Math.abs(p.n[1]) < .5;
  for (const p of planos) if (p.mov && vertical(p)) frentes.set(p.mov, Math.max(frentes.get(p.mov) || 0, p.w * p.h));
  for (const r of planos) {
    if (r.el.dataset.torno) continue; // lo torneado (bidón) da sombra pero no la recibe: se sombreaba a sí mismo en puntas
    if (r.mov && !(vertical(r) && r.w * r.h >= frentes.get(r.mov) * .6)) continue;
    pintar(r.el, r.w, r.h, sombrasEn(r, r.mov ? fijos.concat(propios.get(r.mov) || []) : fijos, sol));
  }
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
  pintar(suelo, r.w, r.h, sombrasEn(r, fijos, sol));
}
