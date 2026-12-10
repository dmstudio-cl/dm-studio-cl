// Pintor Three.js del escenario CSS 3D (engine.js). El escenario no cambia: sigue armando las mismas piezas, grupos,
// clases y sombras; aquí solo cambia quién las dibuja. El contenedor «.c3-rig» queda oculto (el navegador ya no
// compone miles de capas 3D) y Three.js pinta lo mismo con una malla por módulo (más una por cada puerta o cajón que
// se mueve). Si la tarjeta gráfica falla, se quita el lienzo y vuelve a verse el CSS.

import { LAMINA } from './lamina.js';
import * as THREE from './three.module.min.js';
import { crearTexturas, leer, uvRepetida } from './fondos.js';

// Materiales procedurales (2026-12-09): melamina dibujada con colores planos + ruido en espacio 3D (vWp, en cm),
// sin fotos. Parámetros por material en assets/data/materiales-procedurales.json (de _data/materiales-procedurales.yml).
const MAXP = 80; // materiales procedurales distintos por escena (6 vec4 cada uno, guardados en una textura: no gastan «uniforms»)
const VERT = `
attribute vec4 aColor;
attribute float aMat;   // índice del material procedural (−1 = ninguno)
varying float vMat;
varying vec3 vWp;
attribute vec4 aCara;   // u, v dentro de la cara y su ancho y alto (cm)
attribute vec4 aLuz;    // brillo, opacidad, estilo, sin borde
varying vec4 vColor, vCara, vLuz;
varying vec2 vUv;
void main() {
  vColor = aColor; vCara = aCara; vLuz = aLuz; vUv = uv; vMat = aMat;
  vWp = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const PROC = `
uniform sampler2D uParTex;
vec4 par(int k, int j) { return texture2D(uParTex, vec2((float(j) + 0.5) / 6.0, (float(k) + 0.5) / ${MAXP}.0)); }
uniform vec4 uEsc; // ajuste de escala (solo estudio): x tronco, y anillo, z grano, w tamaño de nudos y manchas
varying float vMat;
varying vec3 vWp;
vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float noise3D(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash33(i).x, hash33(i + vec3(1.0, 0.0, 0.0)).x, f.x), mix(hash33(i + vec3(0.0, 1.0, 0.0)).x, hash33(i + vec3(1.0, 1.0, 0.0)).x, f.x), f.y),
    mix(mix(hash33(i + vec3(0.0, 0.0, 1.0)).x, hash33(i + vec3(1.0, 0.0, 1.0)).x, f.x), mix(hash33(i + vec3(0.0, 1.0, 1.0)).x, hash33(i + vec3(1.0, 1.0, 1.0)).x, f.x), f.y),
    f.z);
}
// Voronoi 3D de 8 celdas (2x2x2): x = distancia al centro más cercano, y = id de esa celda
vec2 voronoi8(vec3 x) {
  vec3 p = floor(x), f = fract(x), b = step(0.5, f) - 1.0;
  float md = 8.0, id = 0.0;
  for (int k = 0; k <= 1; k++) for (int j = 0; j <= 1; j++) for (int i = 0; i <= 1; i++) {
    vec3 g = b + vec3(float(i), float(j), float(k)), o = hash33(p + g), r = g + o - f;
    float d = dot(r, r);
    if (d < md) { md = d; id = o.x; }
  }
  return vec2(sqrt(md), id);
}
// k = índice del material; pos en cm; dW = fwidth(pos) (suaviza el patrón a distancia, sin parpadeo)
vec3 patron(vec3 pos, vec3 dW, int k) {
  vec4 p0 = par(k, 0);
  int tipo = int(p0.x + 0.5);
  float escala = p0.y * uEsc.z, contraste = p0.z;
  vec3 cBase = par(k, 1).rgb, cVeta = par(k, 2).rgb;
  vec3 coord = pos * escala;
  float fade = 1.0 - smoothstep(0.35, 1.15, length(dW) * escala);
  vec3 promedio = mix(cBase, cVeta, 0.25 * contraste), col = cBase;
  if (tipo == 0) { // liso con porosidad
    float poro = noise3D(coord);
    col = clamp(cBase + (poro - 0.5) * 0.25 * contraste * (cVeta - cBase + 0.08), 0.0, 1.0);
  } else if (tipo == 1) { // madera: la veta sale de la foto (rampa de 5 tonos, arcos de «catedral» y nudos) y se calcula en el espacio 3D
    float h = pos.x + pos.z, y = pos.y, arco = par(k, 1).w, nudos = par(k, 2).w, tronco = par(k, 3).w * uEsc.x, anillo = par(k, 4).w * uEsc.y;
    float nes = par(k, 5).w;
    float warp = noise3D(vec3(h / (tronco * 0.4), y / (anillo * 2.5), 3.7));
    float zona = smoothstep(0.3, 0.7, noise3D(vec3(h / 120.0, y / 180.0, 7.3))); // el corte cambia a lo largo de la plancha: recto aquí, catedral allá
    float fib = mix(0.5, noise3D(vec3(h * escala, y * escala * 0.035, 1.3)), fade);
    float fino = mix(0.5, noise3D(vec3(h * escala * 3.0, y * escala * 0.08, 9.1)), fade);
    float hc = h / tronco + warp * 0.5;
    vec3 az = hash33(vec3(floor(hc), 1.0, 2.0)); // cada «tronco» con su propio azar: el dibujo no se repite
    float u = fract(hc) - 0.5;
    float arcos = sin(6.2832 * (u * u * (1.6 + az.x * 1.2) + y / anillo * (0.75 + az.y * 0.6) + az.z * 6.0 + warp * 1.1)) * 0.5 + 0.5;
    float t = mix(fib, arcos * 0.45 + fib * 0.55, arco * mix(0.35, 1.0, zona));
    float v = clamp(0.5 + (t - 0.5) * 2.0 + (fino - 0.5) * 0.5 + (zona - 0.5) * 0.12, 0.0, 0.999) * 4.0; // posición en la rampa de la foto
    int s = int(v);
    vec3 c0 = par(k, 1 + s).rgb, c1 = par(k, 2 + s).rgb;
    col = mix(c0, c1, fract(v));
    if (nudos > 0.0) { // manchas oscuras con aro: nudos y vetas locas (rareza según la foto)
      vec2 q = vec2(h, y) / (110.0 * uEsc.w * nes); vec2 ci = floor(q); vec3 az2 = hash33(vec3(ci, 4.0));
      if (az2.x < nudos * 0.6) {
        vec2 c = (ci + 0.3 + 0.4 * az2.yz) * (110.0 * uEsc.w * nes); float d = length(vec2(h - c.x, (y - c.y) * 0.45));
        float r = (2.0 + az2.y * 3.0) * uEsc.w * nes; // nes = escalaNudos del material (melaminas 0,4, cubiertas 0,55; fijadas por Diego)
        col = mix(col, par(k, 1).rgb, smoothstep(r, r * 0.35, d) * 0.75 * fade + smoothstep(r * 1.7, r, d) * 0.15);
      }
    }
    return col;
  } else if (tipo == 5) { // madera simple (Diego, 2026-12-10; fórmula de Gemini con su regulador): anillos + ruido entre dos colores, sin rampa
    vec3 c5 = pos * p0.y; // escala propia (ciclos/cm); no usa el ajuste de escalas del estudio
    float f5 = 1.0 - smoothstep(0.9, 2.4, length(dW) * p0.y); // se difumina más tarde que en las demás: a distancia de cocina (1 px ≈ 1 cm) la veta sigue viéndose
    vec3 pm = vec3(c5.x, c5.y * 0.07, c5.z);
    float n1 = noise3D(pm), n2 = noise3D(vec3(c5.x * 3.5, c5.y * 0.15, c5.z * 3.5));
    float an = sin((pm.x + pm.z * 0.5) * 3.14159 + n1 * 4.5) * 0.5 + 0.5;
    float vt = clamp(an * 0.65 + n2 * 0.35, 0.0, 1.0);
    return mix(mix(cBase, cVeta, 0.25 * contraste), mix(cBase, cVeta, vt * contraste), f5);
  } else if (tipo == 3) { // textil: hilos cruzados (lino, fibra)
    float h = pos.x + pos.z, y = pos.y;
    float a = noise3D(vec3(h * escala * 0.25, y * escala, 0.0)), b = noise3D(vec3(h * escala, y * escala * 0.25, 5.0));
    col = mix(cBase, cVeta, smoothstep(0.3, 0.8, (a + b) * 0.5) * contraste);
  } else if (tipo == 4) { // piedra de cubierta: moteado (granito) y venas (mármol) según lo medido en la foto
    float mt = par(k, 2).w, vn = par(k, 3).w, ev = par(k, 4).w;
    vec2 vor = voronoi8(coord);
    float fino = noise3D(coord * 2.2), mota = smoothstep(0.55, 0.25, vor.x);
    vec3 tono = vor.y > 0.66 ? par(k, 4).rgb : vor.y > 0.33 ? par(k, 3).rgb : cVeta;
    col = mix(cBase, cVeta, fino * 0.2 * contraste);
    col = mix(col, tono, mota * mt * contraste);
    if (vn > 0.0) { // venas: línea fina donde un ruido deformado cruza su valor medio
      vec3 q = pos * ev;
      float w1 = noise3D(q + vec3(noise3D(q * 2.3 + 3.0), noise3D(q * 2.1 + 7.0), noise3D(q * 1.9 + 11.0)) * 1.6);
      float ve = smoothstep(0.88, 0.99, 1.0 - abs(w1 * 2.0 - 1.0)) * fade;
      col = mix(col, cVeta, ve * vn * min(1.0, contraste * 1.6));
    }
  } else { // piedra, cuarzo, mármol moteado
    vec2 vor = voronoi8(coord);
    float fino = noise3D(coord * 2.2), mota = smoothstep(0.55, 0.25, vor.x);
    vec3 tono = vor.y > 0.66 ? par(k, 4).rgb : vor.y > 0.33 ? par(k, 3).rgb : cVeta;
    col = mix(mix(cBase, cVeta, fino * 0.22 * contraste), tono, mota * contraste);
  }
  int ef = int(p0.w + 0.5);
  if (ef > 0) { // rasgos propios de cada piedra (Diego, 2026-12-10): 1 mica del granito, 2 travertino, 3 pizarra, 4 cuarcita
    float s = pos.y + pos.z; // coordenada «a través» de los estratos: en una cara vertical sube, en la cubierta avanza hacia el fondo
    float dl = length(dW);
    if (ef == 1) { // escamas de mica: puntos brillantes y pequeños, esparcidos al azar (más claros que su entorno)
      vec3 q = pos * 1.6, f = fract(q) - 0.5, h = hash33(floor(q));
      float m = step(0.9, h.x) * smoothstep(0.32, 0.08, length(f + (h - 0.5) * 0.3)) * (1.0 - smoothstep(0.6, 1.6, dl * 1.6));
      col = mix(col, mix(vec3(0.95, 0.92, 0.84), col * 1.7 + 0.12, 0.35), m * 0.85);
    } else if (ef == 2) { // travertino: estratos paralelos y poros alargados a lo largo de los estratos
      float b = sin(s * 0.95 + noise3D(vec3(pos.x * 0.05, 0.0, s * 0.2)) * 4.0) * 0.5 + 0.5;
      col = mix(col, col * vec3(0.9, 0.86, 0.8), smoothstep(0.55, 0.95, b) * 0.55);
      float poro = smoothstep(0.8, 0.86, noise3D(vec3(pos.x * 0.35, s * 2.2, 3.3))) * (1.0 - smoothstep(0.5, 1.4, dl * 2.2));
      col = mix(col, col * 0.55, poro * 0.8);
    } else if (ef == 3) { // pizarra: capas finas y micro-escalones, mate
      float l1 = noise3D(vec3(pos.x * 0.08, s * 0.9, 0.7)), l2 = noise3D(vec3(pos.x * 0.45, s * 3.2, 1.9)) * (1.0 - smoothstep(0.5, 1.4, dl * 3.2));
      col *= 0.9 + 0.14 * l1 + 0.1 * (l2 - 0.5);
    } else { // cuarcita: vetas vítreas, claras y translúcidas, con un halo suave
      vec3 q = pos * 0.04;
      float w = noise3D(q + vec3(noise3D(q * 2.3 + 3.0), noise3D(q * 2.1 + 7.0), noise3D(q * 1.9 + 11.0)) * 1.6);
      float v = 1.0 - abs(w * 2.0 - 1.0);
      col = mix(col, mix(col, vec3(1.0), 0.6), smoothstep(0.9, 0.99, v) * 0.85 + smoothstep(0.7, 0.99, v) * 0.1);
    }
  }
  return mix(promedio, col, fade);
}`;
const FRAG = `
uniform sampler2D map;
uniform float conMapa, bordeAncho;
uniform vec4 bordeColor, selColor;
varying vec4 vColor, vCara, vLuz;
varying vec2 vUv;
${PROC}
float borde(float d, float ancho) { float px = max(fwidth(d), 1e-4); return clamp((ancho - d) / px + 0.5, 0.0, 1.0) * clamp(ancho / px, 0.0, 1.0); }
void main() {
  vec4 t = conMapa > 0.5 ? texture2D(map, vUv) : vec4(0.0);
  float a = t.a + vColor.a * (1.0 - t.a);
  vec3 c = a > 0.0 ? (t.rgb * t.a + vColor.rgb * vColor.a * (1.0 - t.a)) / a : vec3(0.0);
  vec3 dW = fwidth(vWp); // fuera de las ramas: las derivadas necesitan que todos los píxeles vecinos lleguen aquí
  if (vMat > -0.5) { c = patron(vWp, dW, int(vMat + 0.5)); a = 1.0; }
  float d = min(min(vCara.x, vCara.z - vCara.x), min(vCara.y, vCara.w - vCara.y));
  float estilo = vLuz.z;
  if (estilo > 3.5) { // piso con grilla de 10 cm que se desvanece hacia los bordes
    vec2 g = mod(vCara.xy, 10.0), px = max(fwidth(vCara.xy), vec2(1e-4));
    float linea = max(clamp((0.06 - g.x) / px.x + 0.5, 0.0, 1.0) * clamp(0.06 / px.x, 0.0, 1.0), clamp((0.06 - g.y) / px.y + 0.5, 0.0, 1.0) * clamp(0.06 / px.y, 0.0, 1.0));
    float r = length(vCara.xy - vCara.zw * 0.5) / (min(vCara.z, vCara.w) * 0.5);
    gl_FragColor = vec4(0.925, 0.906, 0.867, 0.07 * linea * (1.0 - smoothstep(0.55, 1.0, r)));
    return;
  }
  if (vLuz.w < 0.5) { // junta fina entre piezas
    float k = borde(d, bordeAncho) * bordeColor.a;
    c = mix(c, bordeColor.rgb, k); a = a + k * (1.0 - a);
  }
  if (estilo > 0.5 && estilo < 1.5) { float k = borde(d, 0.3) * selColor.a; c = mix(c, selColor.rgb, k); a = a + k * (1.0 - a); } // pieza seleccionada
  if (estilo > 1.5 && estilo < 2.5) { c = mix(c, vec3(0.706, 0.196, 0.18), max(0.35, step(d / max(fwidth(d), 1e-4), 2.0))); a = max(a, 0.35); } // destino al soltar un set
  // sombreado de la cara: igual que una capa negra encima
  float s = 1.0 - vLuz.x, fin = s + a * (1.0 - s);
  vec3 rgb = fin > 0.0 ? c * a * (1.0 - s) / fin : vec3(0.0);
  float alfa = fin * vLuz.y;
  if (alfa < 0.004) discard;
  gl_FragColor = vec4(rgb, alfa);
}`;

const SOMBRA_FRAG = `uniform vec4 tinta; void main() { gl_FragColor = tinta; }`;
const SOMBRA_VERT = `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// transform CSS de una pieza (em = cm) → matriz
function matrizCSS(el, w = 0, h = 0) {
  const t = (el.style.transform || '').replace('translate(-50%, -50%)', `translate(${-w / 2}px, ${-h / 2}px)`).replace(/([\d.])em\b/g, '$1px');
  return new DOMMatrix(t || undefined);
}
// posición de un grupo que se mueve: translate3d + rotateY + rotateZ
function pose(t) {
  const m = /translate3d\(([-\d.e]+)(?:em|px)?, ([-\d.e]+)(?:em|px)?, ([-\d.e]+)(?:em|px)?\)/.exec(t || '');
  const y = /rotateY\(([-\d.e]+)deg\)/.exec(t || ''), z = /rotateZ\(([-\d.e]+)deg\)/.exec(t || '');
  return [m ? +m[1] : 0, m ? +m[2] : 0, m ? +m[3] : 0, y ? +y[1] : 0, z ? +z[1] : 0];
}
const matrizPose = ([x, y, z, ry, rz]) => new DOMMatrix().translate(x, y, z).rotateAxisAngle(0, 1, 0, ry).rotateAxisAngle(0, 0, 1, rz);
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// curva «ease-in-out» de CSS: cubic-bezier(.42, 0, .58, 1)
function suave(t) {
  const x = (u) => 3 * u * (1 - u) * (1 - u) * .42 + 3 * u * u * (1 - u) * .58 + u * u * u;
  let a = 0, b = 1;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (x(m) < t) a = m; else b = m; }
  const u = (a + b) / 2; return 3 * u * u * (1 - u) + u * u * u;
}

// recorte «polygon(...)» de una cara en cm; sin recorte, el rectángulo
function contorno(clip, w, h) {
  const m = /polygon\((.*)\)/.exec(clip || '');
  if (!m) return [[0, 0], [w, 0], [w, h], [0, h]];
  const v = (t, L) => (t.endsWith('%') ? parseFloat(t) / 100 * L : parseFloat(t));
  return m[1].split(',').map((p) => { const [a, b] = p.trim().split(/\s+/); return [v(a, w), v(b, h)]; });
}
// triángulos del contorno, ordenados para que el frente de la cara sea el que se ve
function triangulos(pts) {
  const T = pts.length === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(pts.map(([u, v]) => new THREE.Vector2(u, v)), []);
  return T.map((t) => {
    const [a, b, c] = t.map((i) => pts[i]);
    return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0 ? [t[0], t[2], t[1]] : t;
  });
}
function dentro(pts, u, v) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[j];
    if ((ay > v) !== (by > v) && u < (bx - ax) * (v - ay) / (by - ay) + ax) r = !r;
  }
  return r;
}

// parámetros de los materiales procedurales: id de melamina → colores (0–1) y ruido
let promesaProc = null;
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// ajuste de escala compartido por todas las escenas; lo mueve el panel de estudio (assets/js/portal/ajuste-veta.js)
const ESC = new THREE.Vector4(1, 1, 1, 1), REPINTAR = new Set(), REDIM = new Set();
const RES_CEL = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900 ? 0.75 : 1; // celulares: 75 % de resolución (Adreno 613 pasa de 47 a 60 cuadros/s; Diego, 2026-12-09)
window.DMVeta = { v: ESC, res: RES_CEL, resBase: RES_CEL, aplicar() { REPINTAR.forEach((f) => f()); }, redim() { REDIM.forEach((f) => f()); } }; // res = fracción de la resolución de pantalla (prueba de rendimiento)
function cargarProcedurales() {
  promesaProc ||= fetch(`${window.DM?.base || ''}/assets/data/materiales-procedurales.json`).then((r) => r.json()).then((lista) => {
    const m = new Map();
    for (const d of lista) {
      const base = hex3(d.colorBase), veta = hex3(d.colorVeta);
      m.set(d.id, { tipo: { liso: 0, madera: 1, granito: 2, textil: 3, piedra: 4, madera_simple: 5 }[d.tipoPatron] ?? 0, arco: d.arco ?? 0, nudos: d.nudos ?? 0, tronco: d.tronco ?? 60, nudoEsc: d.escalaNudos ?? 0.4, anillo: d.anillo ?? 35, rampa: d.rampa ? d.rampa.map(hex3) : null, base, veta, m2: d.colorMota2 ? hex3(d.colorMota2) : veta, m3: d.colorMota3 ? hex3(d.colorMota3) : base, escala: d.escalaGrano, mota: d.mota ?? 0, vena: d.vena ?? 0, escV: d.escalaVena ?? 0.03, contraste: d.contrasteVeta, rug: d.rugosidad, efecto: { mica: 1, travertino: 2, pizarra: 3, cuarcita: 4 }[d.efecto] || 0 });
    }
    return m;
  }).catch(() => new Map());
  return promesaProc;
}

export function pintar(st) {
  const el = st.el, rig = st.rig;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // los colores se mezclan igual que en CSS
  renderer.setClearColor(0x000000, 0);
  const lienzo = renderer.domElement;
  lienzo.className = 'c3-lienzo';
  const pines = document.createElement('div');
  pines.className = 'c3-pines';
  el.classList.add('c3-pintado');
  rig.after(lienzo, pines);

  const escena = new THREE.Scene(), camara = new THREE.Camera();
  camara.matrixAutoUpdate = false;
  const selColor = el.closest('#pcanvas') ? new THREE.Vector4(.925, .906, .867, .95) : new THREE.Vector4(.706, .196, .18, .95);
  const datosPar = new Float32Array(MAXP * 6 * 4), parTex = new THREE.DataTexture(datosPar, 6, MAXP, THREE.RGBAFormat, THREE.FloatType);
  parTex.minFilter = parTex.magFilter = THREE.NearestFilter; parTex.needsUpdate = true;
  const uPar = Array.from({ length: MAXP * 6 }, (_, n) => ({ set(x, y, z, w) { datosPar.set([x, y, z, w], n * 4); parTex.needsUpdate = true; } }));
  const comun = { uParTex: { value: parTex }, uEsc: { value: ESC }, bordeAncho: { value: .08 }, bordeColor: { value: new THREE.Vector4(1, .925, .839, .13) }, selColor: { value: selColor } };

  let sucio = true, pendiente = 0, vivo = true;
  const pedir = () => { if (!pendiente && vivo) pendiente = requestAnimationFrame(cuadro); };
  REPINTAR.add(() => { sucio = true; pedir(); });
  const texturas = crearTexturas(() => pedir());
  let procedurales = null; // se carga una vez; al llegar, se vuelve a armar con colores planos + ruido
  cargarProcedurales().then((m) => { procedurales = m; sucio = true; pedir(); });
  const paleta = new Map(); // id de melamina → índice en uPar (por armado)

  const materiales = new Map();
  function material(tex, transparente, piso) {
    const k = `${tex ? tex.id : 0}|${transparente ? 1 : 0}|${piso ? 1 : 0}`;
    let m = materiales.get(k); if (m) return m;
    m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: transparente, depthWrite: !transparente,
      uniforms: { ...comun, map: { value: tex || null }, conMapa: { value: 0 } },
    });
    if (piso) Object.assign(m, { stencilWrite: true, stencilRef: 2, stencilWriteMask: 2, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    m.userData.tex = tex;
    materiales.set(k, m);
    return m;
  }
  // sombras del sol (las calcula lamina.js): con la plantilla, dos sombras que se cruzan no se oscurecen dos veces
  const tinta = { value: new THREE.Vector4() };
  const entintar = () => { const n = parseInt(LAMINA.colorSombra.slice(1), 16); tinta.value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, LAMINA.sombra); };
  entintar();
  const sombraMat = (o) => new THREE.ShaderMaterial({ vertexShader: SOMBRA_VERT, fragmentShader: SOMBRA_FRAG, uniforms: { tinta }, transparent: true, depthWrite: false, stencilWrite: true, ...o });
  const matSombra = sombraMat({ stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFuncMask: 1, stencilWriteMask: 1, stencilZPass: THREE.ReplaceStencilOp });
  const matSombraPiso = sombraMat({ stencilRef: 2, stencilFunc: THREE.EqualStencilFunc, stencilFuncMask: 3, stencilWriteMask: 1, stencilZPass: THREE.IncrementStencilOp });

  // ---------- los grupos que se mueven reciben las mismas órdenes que con CSS (style.transform y animate)
  const animados = new Set(); // grupos con un movimiento en curso
  st.alCrearGrupo((g) => {
    g.animate = (cuadros, o) => {
      const a = { giro: cuadros.map((c) => pose(c.transform)), t0: performance.now(), dur: o.duration, veces: o.iterations ?? 1, lineal: o.easing === 'linear' };
      a.cancel = () => { if (g._giro === a) { g._giro = null; if (g._cont) { g._cont.pose = pose(g.style.transform); colocar(g._cont); } pedir(); } };
      g._giro = a; animados.add(g); pedir();
      return a;
    };
    g.getAnimations = () => (g._giro ? [g._giro] : []);
  });

  // ---------- armado
  let conts = [], caras = new Map(), listaPines = [];
  const raiz = { obj: new THREE.Group(), world: () => new DOMMatrix() };
  escena.add(raiz.obj);

  function colocar(c) {
    const M = c.base.multiply(matrizPose(c.pose));
    c.obj.matrix.fromArray(M.toFloat32Array());
    c.obj.matrixWorldNeedsUpdate = true;
  }
  function nuevoContenedor(padre, base, g) {
    const c = { padre, base, el: g, pose: [0, 0, 0, 0, 0], obj: new THREE.Group(), caras: [] };
    c.obj.matrixAutoUpdate = false;
    c.world = () => padre.world().multiply(c.base).multiply(matrizPose(c.pose));
    padre.obj.add(c.obj);
    conts.push(c);
    return c;
  }
  function movil(c, g) { // posición actual de un grupo que se mueve (si hay un movimiento en curso, se sigue desde ahí)
    g._cont = c;
    const meta = pose(g.style.transform), t = g._tween;
    g._meta = g.style.transform;
    c.pose = t ? mezcla(t.de, t.a, suave(Math.max(0, Math.min(1, (performance.now() - t.t0) / t.dur)))) : meta;
    colocar(c);
  }

  function recorrer(nodo, cont, M, modulo) {
    for (const n of nodo.children) {
      const cl = n.classList;
      if (cl.contains('c3-g')) {
        if (n.dataset.esqAnim) {
          const c = nuevoContenedor(cont, M, n);
          movil(c, n);
          recorrer(n, c, new DOMMatrix(), true);
        } else if (!modulo) { // cada módulo (y cada muro) es un contenedor propio: una malla
          const c = nuevoContenedor(cont, M.multiply(matrizCSS(n)), n);
          c.base = M.multiply(matrizCSS(n)); colocar(c);
          recorrer(n, c, new DOMMatrix(), true);
        } else recorrer(n, cont, M.multiply(matrizCSS(n)), true);
      } else if (cl.contains('c3-f') || cl.contains('c3-floor')) anotar(n, cont, M);
      else if (cl.contains('c3-pin')) listaPines.push(n);
    }
  }
  function anotar(n, cont, M) {
    const w = parseFloat(n.style.width) || 0, h = parseFloat(n.style.height) || 0;
    if (!w || !h) return;
    const r = { el: n, cont, M: M.multiply(matrizCSS(n, w, h)), w, h, pts: contorno(n.style.clipPath, w, h) };
    cont.caras.push(r);
    caras.set(n, r);
  }

  const brilloDe = (n) => { const i = n.firstElementChild; return i && i.tagName === 'I' ? 1 - (+i.style.opacity || 0) : 1; };

  function malla(c, lamina, noche, plano) {
    const pos = [], col = [], uv = [], cara = [], luz = [], mat = [], sPos = [], sPiso = [];
    const porMaterial = new Map(); // material → índices
    const p = new DOMPoint();
    const punto = (M, u, v, z = 0) => { p.x = u; p.y = v; p.z = z; const q = M.transformPoint(p); return [q.x, q.y, q.z]; };
    let n = 0;
    const conLuz = [];
    for (const r of c.caras) {
      const e = r.el, cl = e.classList, piso = cl.contains('c3-floor'), sombraPiso = cl.contains('c3-som-piso');
      const grilla = piso && !sombraPiso && !cl.contains('c3-piso');
      if (grilla && lamina) continue; // en «Lámina» el piso con grilla no se ve
      const opacidad = cl.contains('c3-tenue') ? .07 : cl.contains('c3-tenue-ed') ? .22 : cl.contains('c3-fuera') ? .28 : 1;
      const T = triangulos(r.pts);
      if (!sombraPiso) {
        const emisiva = cl.contains('c3-luz'), bg = grilla ? '' : e._fondo;
        let f = leer(bg);
        // «sólidos con color plano» (editor liviano, 2026-12-09): el color del material sin foto ni textura
        if (plano && !emisiva && !grilla && (f.url || f.pintar)) f = { base: f.base[3] > 0 ? f.base : [.8, .78, .74, 1] };
        // melamina del catálogo con parámetros procedurales: color plano + ruido (no en el editor liviano)
        let proc = -1;
        if (!plano && !emisiva && !grilla && procedurales && f.url) {
          const mm = /\/(?:melaminas\/([^/.]+)|cubiertas\/([^/]+\/[^/.]+))\.webp/.exec(f.url), clave = mm && (mm[1] || mm[2]), pr = clave && procedurales.get(clave);
          if (pr) {
            let i = paleta.get(clave);
            if (i === undefined && paleta.size < MAXP) {
              i = paleta.size; paleta.set(clave, i);
              uPar[i * 6].set(pr.tipo, pr.escala, pr.contraste, pr.efecto); // 4º valor: efecto de piedra (la rugosidad aún no se dibuja)
              if (pr.rampa) { pr.rampa.forEach((c, n) => uPar[i * 6 + 1 + n].set(...c, n === 0 ? pr.arco : n === 1 ? pr.nudos : n === 2 ? pr.tronco : n === 3 ? pr.anillo : n === 4 ? pr.nudoEsc : 0)); } // madera: 5 tonos de la foto
              else { uPar[i * 6 + 1].set(...pr.base, pr.arco); uPar[i * 6 + 2].set(...pr.veta, pr.mota); uPar[i * 6 + 3].set(...pr.m2, pr.vena); uPar[i * 6 + 4].set(...pr.m3, pr.escV); }
            }
            if (i !== undefined) { proc = i; f = { base: [...pr.base, 1] }; }
          }
        }
        let tex = null, uvDe = () => [0, 0];
        if (f.url) { tex = texturas.repetida(f); uvDe = (u, v) => uvRepetida(f, u, v, r.w, r.h); } else if (f.pintar) { const a = texturas.pintada(f, String(bg), r.w, r.h); tex = a.t; uvDe = a.uv; }
        const calado = emisiva || grilla || (f.pintar ? f.calada : !f.url && f.base[3] < 1);
        const m = material(tex, calado || opacidad < 1, piso && cl.contains('c3-piso'));
        let idx = porMaterial.get(m); if (!idx) porMaterial.set(m, idx = []);
        const brillo = piso && !grilla && noche ? .4 : brilloDe(e);
        const estilo = grilla ? 4 : cl.contains('ed-set-destino') ? 2 : cl.contains('c3-sel') ? 1 : 0;
        for (const [u, v] of r.pts) {
          pos.push(...punto(r.M, u, v));
          col.push(...f.base);
          uv.push(...uvDe(u, v));
          cara.push(u, v, r.w, r.h);
          luz.push(brillo, opacidad, estilo, piso ? 1 : 0);
          mat.push(proc);
        }
        // emisiva: las dos caras (en CSS no se ocultan al darse vuelta)
        for (const t of T) { idx.push(...t.map((i) => n + i)); if (emisiva) idx.push(n + t[0], n + t[2], n + t[1]); }
        r.luz = { ini: n, n: r.pts.length, piso: piso && !grilla };
        conLuz.push(r);
        n += r.pts.length;
      }
      // sombras proyectadas sobre esta cara
      const d = e.querySelector(':scope > .c3-som > path')?.getAttribute('d');
      if (!d) continue;
      const destino = sombraPiso && rig.querySelector(':scope > .c3-piso') ? sPiso : sPos;
      for (const sub of d.split('M')) {
        const q = (sub.replace('Z', '').match(/-?[\d.]+ -?[\d.]+/g) || []).map((s) => s.split(' ').map(Number));
        if (q.length < 3) continue;
        for (const t of triangulos(q)) for (const i of t) destino.push(...punto(r.M, q[i][0], q[i][1], .04));
      }
    }
    if (pos.length) {
      const geo = new THREE.BufferGeometry(), idx = [], mats = [];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 4));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('aCara', new THREE.Float32BufferAttribute(cara, 4));
      geo.setAttribute('aLuz', new THREE.Float32BufferAttribute(luz, 4));
      geo.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 1));
      for (const [m, lista] of porMaterial) { geo.addGroup(idx.length, lista.length, mats.length); mats.push(m); for (const i of lista) idx.push(i); }
      geo.setIndex(idx);
      const o = new THREE.Mesh(geo, mats);
      for (const r of conLuz) r.luz.attr = geo.attributes.aLuz;
      o.frustumCulled = false; o.userData.malla = true;
      c.obj.add(o);
    }
    for (const [lista, m] of [[sPos, matSombra], [sPiso, matSombraPiso]]) {
      if (!lista.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(lista, 3));
      const o = new THREE.Mesh(geo, m);
      o.frustumCulled = false; o.userData.malla = true; o.renderOrder = -1; // antes de las luces: la luz va sobre la sombra, como en CSS
      c.obj.add(o);
    }
  }

  function construir() {
    sucio = false;
    escena.traverse((o) => { if (o.userData.malla) o.geometry.dispose(); });
    raiz.obj.clear();
    for (const c of conts) if (c.el._cont === c) c.el._cont = null;
    conts = []; caras = new Map(); listaPines = [];
    texturas.depurar();
    paleta.clear();
    const base = { obj: raiz.obj, world: raiz.world, caras: [] };
    recorrer(rig, base, new DOMMatrix(), false);
    const lamina = el.classList.contains('c3-lamina'), noche = el.classList.contains('c3-noche'), plano = el.classList.contains('c3-plano');
    for (const c of [base, ...conts]) malla(c, lamina, noche, plano);
    pines.replaceChildren(...listaPines.map((n) => { const k = n.cloneNode(true); k.style.transform = ''; k.style.position = 'absolute'; k._origen = n; return k; }));
    ubicarPines();
  }

  // ---------- cámara: la misma transformación del «.c3-rig», sin perspectiva
  function proyeccion() {
    const s = st.scale;
    const t = (rig.style.transform || '').replace(/(-?[\d.]+(?:e-?\d+)?)em\b/g, (_, v) => `${+v * s}px`);
    return new DOMMatrix(t || undefined);
  }
  let W = 0, H = 0;
  function enfocar() {
    const s = st.scale;
    const P = new DOMMatrix().scale(2 / (W || 1), -2 / (H || 1), -1 / (6000 * s)).multiply(proyeccion()).scale(s, s, s);
    camara.projectionMatrix.fromArray(P.toFloat32Array());
  }
  function ajustarTamano() {
    W = el.clientWidth; H = el.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(Math.min((devicePixelRatio || 1) * (window.DMVeta?.res ?? 1), 2));
    renderer.setSize(W, H, false);
    ubicarPines(); pedir();
  }
  REDIM.add(ajustarTamano);
  const aPantalla = (x, y, z) => { const s = st.scale, q = proyeccion().transformPoint(new DOMPoint(x * s, y * s, z * s)); return [el.clientWidth / 2 + q.x, el.clientHeight / 2 + q.y]; };
  function ubicarPines() {
    for (const k of pines.children) {
      const q = matrizCSS(k._origen).transformPoint(new DOMPoint(0, 0, 0)), [x, y] = aPantalla(q.x, q.y, q.z);
      k.style.left = `${x}px`; k.style.top = `${y}px`;
    }
  }

  // ---------- cambios en el escenario
  function procesar(cambios) {
    for (const c of cambios) {
      const n = c.target;
      if (c.type === 'childList') {
        const som = [...c.addedNodes, ...c.removedNodes].some((x) => x.nodeType === 1);
        if (som) sucio = true;
        continue;
      }
      if (c.attributeName === 'class') { if (n.getAttribute('class') !== c.oldValue) sucio = true; continue; }
      if (n.tagName === 'I') { sombrearCara(n.parentElement); continue; } // al girar cambia el brillo: solo esa cara
      if (n.classList?.contains('c3-g') && n.dataset.esqAnim) mover(n);
      else if (n !== rig && !n.closest?.('.c3-pin')) sucio = true;
    }
  }
  function sombrearCara(face) {
    const r = caras.get(face), L = r?.luz;
    if (!L?.attr) return;
    const b = L.piso && el.classList.contains('c3-noche') ? .4 : brilloDe(face);
    for (let i = 0; i < L.n; i++) L.attr.setX(L.ini + i, b);
    L.attr.needsUpdate = true; pedir();
  }
  // la transición CSS de una puerta o cajón, hecha a mano
  function mover(g) {
    if (!g._cont || g.style.transform === g._meta) return;
    g._meta = g.style.transform;
    const dur = (parseFloat(g.style.transitionDuration) || 0) * 1000, espera = (parseFloat(g.style.transitionDelay) || 0) * 1000;
    const a = pose(g.style.transform);
    if (!dur) { g._tween = null; g._cont.pose = a; colocar(g._cont); pedir(); return; }
    g._tween = { de: g._cont.pose.slice(), a, t0: performance.now() + espera, dur };
    animados.add(g); pedir();
  }
  function avanzar(ahora) {
    for (const g of animados) {
      const c = g._cont, a = g._giro, t = g._tween;
      if (a) {
        const n = (ahora - a.t0) / a.dur;
        if (n >= a.veces) { g._giro = null; if (c) { c.pose = pose(g.style.transform); colocar(c); } } else if (c) { const f = n % 1; c.pose = mezcla(a.giro[0], a.giro[a.giro.length - 1], a.lineal ? f : suave(f)); colocar(c); }
      } else if (t) {
        const n = Math.max(0, Math.min(1, (ahora - t.t0) / t.dur));
        if (c) { c.pose = mezcla(t.de, t.a, suave(n)); colocar(c); }
        if (n >= 1) { g._tween = null; animados.delete(g); g.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'transform', bubbles: true })); continue; }
      }
      if (!g._giro && !g._tween) animados.delete(g);
      if (!g.isConnected) animados.delete(g);
    }
  }

  const vigia = new MutationObserver((c) => { procesar(c); if (sucio) pedir(); });
  const OPCIONES = { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'], attributeOldValue: true };
  vigia.observe(rig, OPCIONES);
  const alDia = () => { procesar(vigia.takeRecords()); if (sucio) construir(); };

  function cuadro(ahora) {
    pendiente = 0;
    alDia();
    if (animados.size) avanzar(ahora);
    if (W && H) {
      enfocar();
      for (const m of materiales.values()) m.uniforms.conMapa.value = m.userData.tex?.userData.lista ? 1 : 0;
      renderer.render(escena, camara);
    }
    if (animados.size) pedir();
  }

  // junta entre piezas: oscura en «Lámina», clara en el dibujo técnico
  function modo() {
    const lamina = el.classList.contains('c3-lamina'), plano = el.classList.contains('c3-plano');
    comun.bordeAncho.value = plano ? .14 : lamina ? .12 : .08;
    comun.bordeColor.value.set(...(plano ? [.04, .035, .03, .85] : lamina ? [.149, .11, .071, LAMINA.junta] : [1, .925, .839, .13])); // plano: contorno negro fino
    sucio = true; pedir();
  }
  const vigiaEl = new MutationObserver(modo);
  vigiaEl.observe(el, { attributes: true, attributeFilter: ['class'] });
  const tamano = new ResizeObserver(ajustarTamano);
  tamano.observe(el);
  st.onApply(() => { ubicarPines(); pedir(); });
  addEventListener('lamina-ajuste', () => { entintar(); modo(); });

  // ---------- lo que el CSS resolvía solo: qué hay bajo el cursor y dónde cae cada punto en la pantalla
  const enRig = (r) => r.cont.world().multiply(r.M);
  const css = { bajo: st.bajo, pick: st.pick, proyeccion: st.proyeccion, quad: st.quad };
  function tocar(clientX, clientY) {
    alDia();
    const b = el.getBoundingClientRect(), sx = clientX - (b.left + b.width / 2), sy = clientY - (b.top + b.height / 2);
    const s = st.scale, V = proyeccion().scale(s, s, s);
    const porCont = new Map(); // la matriz de cada módulo se calcula una vez por toque
    let mejor = null;
    for (const r of caras.values()) {
      const e = r.el, cl = e.classList;
      if (cl.contains('c3-luz') || cl.contains('c3-tenue') || cl.contains('c3-som-piso') || (cl.contains('c3-floor') && !e.dataset.ref)) continue;
      let A = porCont.get(r.cont); if (!A) porCont.set(r.cont, A = V.multiply(r.cont.world()));
      const M = r.M; // el producto A × M a mano, solo lo que se usa (la cara está en z = 0)
      const m11 = A.m11 * M.m11 + A.m21 * M.m12 + A.m31 * M.m13, m12 = A.m12 * M.m11 + A.m22 * M.m12 + A.m32 * M.m13;
      const m21 = A.m11 * M.m21 + A.m21 * M.m22 + A.m31 * M.m23, m22 = A.m12 * M.m21 + A.m22 * M.m22 + A.m32 * M.m23;
      const det = m11 * m22 - m21 * m12;
      if (det <= 1e-9) continue; // de espaldas o de canto
      const dx = sx - (A.m11 * M.m41 + A.m21 * M.m42 + A.m31 * M.m43 + A.m41), dy = sy - (A.m12 * M.m41 + A.m22 * M.m42 + A.m32 * M.m43 + A.m42);
      const u = (dx * m22 - m21 * dy) / det, v = (m11 * dy - dx * m12) / det;
      if (!dentro(r.pts, u, v)) continue;
      const z = (A.m13 * M.m11 + A.m23 * M.m12 + A.m33 * M.m13) * u + (A.m13 * M.m21 + A.m23 * M.m22 + A.m33 * M.m23) * v + A.m13 * M.m41 + A.m23 * M.m42 + A.m33 * M.m43 + A.m43;
      if (!mejor || z >= mejor.z - 1e-6) mejor = { r, u, v, z };
    }
    return mejor;
  }
  Object.assign(st, {
    bajo(x, y) {
      const e = document.elementFromPoint(x, y);
      return e === lienzo ? tocar(x, y)?.r.el || el : e;
    },
    proyeccion() { return proyeccion(); },
    pick(x, y) {
      if (document.elementFromPoint(x, y) !== lienzo) return null;
      const h = tocar(x, y); if (!h?.r.el.dataset.ref) return null;
      const q = enRig(h.r).transformPoint(new DOMPoint(h.u, h.v, 0));
      return { ref: h.r.el.dataset.ref, x: q.x, y: -q.y, z: q.z, el: h.r.el, cara: h.r.el.dataset.cara, u: h.u, v: h.v, w: h.r.w, h: h.r.h };
    },
    quad(face) {
      alDia();
      const r = caras.get(face); if (!r) return [0, 1, 2, 3].map(() => ({ x: 0, y: 0 }));
      const M = enRig(r);
      return [[0, 0], [r.w, 0], [r.w, r.h], [0, r.h]].map(([u, v]) => { const q = M.transformPoint(new DOMPoint(u, v, 0)), [x, y] = aPantalla(q.x, q.y, q.z); return { x, y }; });
    },
  });

  // si la tarjeta gráfica falla, vuelve el CSS (las piezas siguen ahí)
  function soltar() {
    if (!vivo) return;
    vivo = false;
    vigia.disconnect(); vigiaEl.disconnect(); tamano.disconnect(); cancelAnimationFrame(pendiente);
    lienzo.remove(); pines.remove(); el.classList.remove('c3-pintado');
    Object.assign(st, css);
    texturas.liberar(); renderer.dispose();
  }
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); soltar(); });

  ajustarTamano();
  modo();
}
