// Los fondos CSS de las caras (color, foto del catálogo, acabados en SVG, degradados) convertidos en texturas para el
// pintor Three.js (pintor.js). Los colores se usan tal cual; las fotos y acabados se repiten como en CSS; lo demás
// (degradados, listones, quemadores) se dibuja una vez en una lámina compartida («atlas»).

import * as THREE from './three.module.min.js';

// separa por comas sin entrar en los paréntesis ni en las comillas
function partes(s) {
  const out = []; let n = 0, q = '', ini = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '(') n++;
    else if (c === ')') n--;
    else if (c === ',' && !n) { out.push(s.slice(ini, i).trim()); ini = i + 1; }
  }
  out.push(s.slice(ini).trim());
  return out.filter(Boolean);
}

const lienzoColor = document.createElement('canvas').getContext('2d');
const colores = new Map();
// color CSS → [r, g, b, a] de 0 a 1
export function color(s) {
  let c = colores.get(s); if (c) return c;
  lienzoColor.fillStyle = '#cccccc'; lienzoColor.fillStyle = s;
  const v = lienzoColor.fillStyle;
  c = v[0] === '#' ? [parseInt(v.slice(1, 3), 16) / 255, parseInt(v.slice(3, 5), 16) / 255, parseInt(v.slice(5, 7), 16) / 255, 1]
    : v.match(/[\d.]+/g).map(Number).map((x, i) => (i < 3 ? x / 255 : x));
  colores.set(s, c); return c;
}

const URL_RX = /url\((?:'([^']*)'|"([^"]*)"|([^)'"]*))\)/;
const leidos = new Map();
// Fondo → { base: [r,g,b,a], url, tam: [w,h], pos } (foto o acabado que se repite) o { pintar: capas } (degradados)
export function leer(bg) {
  const s = String(bg || '');
  let r = leidos.get(s); if (r) return r;
  const capas = partes(s);
  const ult = capas[capas.length - 1] || '';
  const base = capas.length && !/gradient\(|url\(/.test(ult) ? color(capas.pop()) : [0, 0, 0, 0];
  if (!capas.length) r = { base };
  else if (capas.length === 1 && capas[0].startsWith('url(')) r = { base, ...capaUrl(capas[0]) };
  else {
    // opaca si hay color debajo o la capa de más abajo es un degradado sin transparencias
    const fondo = capas[capas.length - 1];
    const calada = base[3] < 1 && (!/gradient\(/.test(fondo) || /transparent|rgba\([^)]*,\s*0?\.\d+\s*\)|rgba\([^)]*,\s*0\s*\)/.test(fondo));
    r = { base, pintar: capas, calada };
  }
  leidos.set(s, r); if (leidos.size > 500) leidos.delete(leidos.keys().next().value);
  return r;
}
// url(...) [center | left Xem top|bottom Yem] / Wem Hem
function capaUrl(c) {
  const m = URL_RX.exec(c), resto = c.slice(m[0].length);
  const tam = /\/\s*([\d.]+)em(?:\s+([\d.]+)em)?/.exec(resto), pos = /left (-?[\d.]+)em (top|bottom) (-?[\d.]+)em/.exec(resto);
  return { url: m[1] || m[2] || m[3], tam: tam ? [+tam[1], +(tam[2] || tam[1])] : [60, 60], pos: pos ? { x: +pos[1], y: +pos[3], abajo: pos[2] === 'bottom' } : null };
}
// Coordenadas de textura de un punto (u, v) cm de una cara de w × h cm, para un fondo que se repite
export function uvRepetida(f, u, v, w, h) {
  const [tw, th] = f.tam;
  const x0 = f.pos ? f.pos.x : (w - tw) / 2;
  const y0 = f.pos ? (f.pos.abajo ? h - th - f.pos.y : f.pos.y) : (h - th) / 2;
  return [(u - x0) / tw, (v - y0) / th];
}

// ---------- imágenes (fotos del catálogo y acabados SVG), compartidas entre escenarios
const imagenes = new Map();
function imagen(url, alCargar) {
  let r = imagenes.get(url);
  if (!r) {
    const img = new Image();
    r = { img, lista: false, esperan: [] };
    img.onload = () => { r.lista = true; for (const f of r.esperan.splice(0)) f(); };
    img.src = url;
    imagenes.set(url, r);
  }
  if (!r.lista && alCargar) r.esperan.push(alCargar);
  return r;
}

function ajustar(t) {
  t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// Texturas de un escenario: repetida(fondo) y pintada(fondo, w, h)
export function crearTexturas(alCambiar) {
  const repetidas = new Map();
  function repetida(f) {
    const k = f.url + (f.url.startsWith('data:') ? `|${f.tam}` : '');
    let t = repetidas.get(k); if (t) return t;
    t = ajustar(new THREE.Texture());
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { lista: false };
    const poner = () => {
      const img = imagenes.get(f.url).img;
      if (f.url.startsWith('data:')) { // el acabado SVG se dibuja grande (6 px por cm) para que no se vea borroso
        const c = document.createElement('canvas');
        c.width = Math.min(1024, Math.max(8, Math.round(f.tam[0] * 6))); c.height = Math.min(1024, Math.max(8, Math.round(f.tam[1] * 6)));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); t.image = c;
      } else t.image = img;
      t.userData.lista = true; t.needsUpdate = true; alCambiar();
    };
    if (imagen(f.url, poner).lista) poner();
    repetidas.set(k, t);
    return t;
  }

  // atlas: láminas de 2048 px donde se dibujan los degradados
  const LADO = 2048, MARGEN = 2;
  let laminas = [], hechos = new Map();
  function lamina() {
    const c = document.createElement('canvas'); c.width = c.height = LADO;
    const t = ajustar(new THREE.CanvasTexture(c));
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.userData = { lista: true };
    const L = { c, ctx: c.getContext('2d'), t, x: 0, y: 0, alto: 0 };
    laminas.push(L); return L;
  }
  function pintada(f, bg, w, h) {
    const k = `${bg}|${w.toFixed(1)}|${h.toFixed(1)}`;
    let r = hechos.get(k); if (r) return r;
    const e = Math.min(6, 1000 / Math.max(w, h)); // px por cm
    const W = Math.max(2, Math.round(w * e)), H = Math.max(2, Math.round(h * e));
    let L = laminas[laminas.length - 1] || lamina();
    if (L.x + W + MARGEN > LADO) { L.x = 0; L.y += L.alto + MARGEN; L.alto = 0; }
    if (L.y + H + MARGEN > LADO) L = lamina();
    const x = L.x, y = L.y;
    L.x += W + MARGEN; L.alto = Math.max(L.alto, H);
    r = { t: L.t, uv: (u, v) => [(x + .5 + (u / w) * (W - 1)) / LADO, (y + .5 + (v / h) * (H - 1)) / LADO] };
    hechos.set(k, r);
    const dibujar = () => {
      const g = L.ctx; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); g.clearRect(0, 0, W, H);
      for (let i = f.pintar.length - 1; i >= 0; i--) capa(g, f.pintar[i], W, H, e, dibujar); // la primera capa CSS va encima
      g.restore(); L.t.needsUpdate = true; alCambiar();
    };
    dibujar();
    return r;
  }
  return {
    repetida, pintada,
    // las láminas se rehacen cuando se acumulan demasiados degradados de medidas distintas
    depurar() { if (laminas.length > 3) { for (const L of laminas) L.t.dispose(); laminas = []; hechos = new Map(); } },
    liberar() { for (const t of repetidas.values()) t.dispose(); for (const L of laminas) L.t.dispose(); },
  };
}

// ---------- dibujo de una capa de fondo CSS en un lienzo de W × H px (e = px por cm)
function capa(g, c, W, H, e, repintar) {
  if (c.startsWith('url(')) {
    const f = capaUrl(c), r = imagen(f.url, repintar);
    if (!r.lista) return;
    const tw = f.tam[0] * e, th = f.tam[1] * e, x0 = f.pos ? f.pos.x * e : (W - tw) / 2, y0 = f.pos ? (f.pos.abajo ? H - th - f.pos.y * e : f.pos.y * e) : (H - th) / 2;
    for (let x = x0 - Math.ceil(x0 / tw) * tw; x < W; x += tw) for (let y = y0 - Math.ceil(y0 / th) * th; y < H; y += th) g.drawImage(r.img, x, y, tw + .5, th + .5);
    return;
  }
  const m = /^(repeating-)?(linear|radial)-gradient\((.*)\)$/s.exec(c);
  if (!m) { g.fillStyle = c; g.fillRect(0, 0, W, H); return; }
  const [, repite, tipo, dentro] = m, args = partes(dentro);
  if (tipo === 'linear') {
    let a = 180;
    const d = args[0];
    if (/deg$/.test(d)) { a = parseFloat(d); args.shift(); } else if (d.startsWith('to ')) { a = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[d] ?? 180; args.shift(); }
    const rad = a * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad), L = Math.abs(W * dx) + Math.abs(H * dy);
    const x0 = W / 2 - dx * L / 2, y0 = H / 2 - dy * L / 2;
    const gr = g.createLinearGradient(x0, y0, x0 + dx * L, y0 + dy * L);
    paradas(gr, args, L, e, !!repite);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    return;
  }
  // radial: «circle at X% Y%» o «ellipse at X% Y%», hasta la esquina más lejana
  const forma = /^(circle|ellipse)?\s*(?:at\s+([\d.]+)%\s+([\d.]+)%)?$/.exec(args[0]);
  const elipse = forma?.[1] === 'ellipse';
  const cx = (forma?.[2] != null ? forma[2] / 100 : .5) * W, cy = (forma?.[3] != null ? forma[3] / 100 : .5) * H;
  if (forma) args.shift();
  const dx = Math.max(cx, W - cx), dy = Math.max(cy, H - cy);
  const R = elipse ? dx * Math.SQRT2 : Math.hypot(dx, dy), k = elipse ? dy / dx : 1;
  g.save(); g.translate(cx, cy); g.scale(1, k);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
  paradas(gr, args, R, e, false);
  g.fillStyle = gr; g.fillRect(-cx, -cy / k, W, H / k);
  g.restore();
}

// paradas de un degradado: «color [p1 [p2]]» con % o em; largo = px de la línea del degradado
function paradas(gr, args, largo, e, repite) {
  const P = [];
  for (const a of args) {
    const m = /^(.*?)((?:\s+-?[\d.]+(?:%|em|px)?){0,2})$/.exec(a.trim());
    const col = m[1].trim(), pos = m[2].trim() ? m[2].trim().split(/\s+/) : [];
    const px = (v) => (v.endsWith('%') ? parseFloat(v) / 100 * largo : v.endsWith('em') ? parseFloat(v) * e : parseFloat(v) || 0);
    const c = col === 'transparent' ? null : color(col);
    if (!pos.length) P.push({ c, p: null }); else for (const v of pos) P.push({ c, p: px(v) });
  }
  if (!P.length) return;
  if (P[0].p == null) P[0].p = 0;
  if (P[P.length - 1].p == null) P[P.length - 1].p = largo;
  for (let i = 1; i < P.length; i++) { // las que no traen posición se reparten entre sus vecinas
    if (P[i].p == null) { let j = i; while (P[j].p == null) j++; const de = P[i - 1].p, paso = (P[j].p - de) / (j - i + 1); for (let q = i; q < j; q++) P[q].p = de + paso * (q - i + 1); }
    P[i].p = Math.max(P[i].p, P[i - 1].p);
  }
  // «transparent» toma el color de su vecina con opacidad 0, como en CSS (si no, el degradado se ensucia hacia el negro)
  const vecino = (i, d) => { for (let j = i + d; j >= 0 && j < P.length; j += d) if (P[j].c) return P[j].c; return null; };
  const S = [];
  for (let i = 0; i < P.length; i++) {
    if (P[i].c) { S.push(P[i]); continue; }
    const a = vecino(i, -1), b = vecino(i, 1);
    S.push({ c: [...(a || b || [0, 0, 0]).slice(0, 3), 0], p: P[i].p });
    if (a && b) S.push({ c: [...b.slice(0, 3), 0], p: P[i].p });
  }
  const css = (c) => `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${c[3]})`;
  const periodo = S[S.length - 1].p - S[0].p;
  const veces = repite && periodo > .01 ? Math.ceil(largo / periodo) + 1 : 1;
  for (let n = 0; n < veces; n++) {
    for (const s of S) {
      const q = (s.p + n * periodo) / largo;
      if (q <= 1) gr.addColorStop(Math.max(0, q), css(s.c));
    }
  }
}
