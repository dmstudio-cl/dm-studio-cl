// «Personalizar» las láminas (dueño, 2027-01-02): lo que antes había que pedir (mover, agrandar, cambiar textos, anotar,
// acotar, agregar vistas u hojas) son funciones dentro de la ventana de láminas. La lámina tal como se genera es la plantilla:
// aquí solo se guarda lo que cambia, por hoja y por bloque, así una medida nueva del modelo se sigue viendo sola.
//
// datos = { v, orden: [hoja], propias: [{ id, de?, titulo }], h: { [hoja]: {
//   oculta, b: { [bloque]: { x, y, s, oculto, sin: ['cota' | 'globo'] } },       bloque = vista, tabla o lista
//   e: { ['bloque|clave']: { x, y, s, txt, oculto } },                            elemento = cota, número o texto de la plantilla
//   notas: [{ id, b, t, p: [[x, y], …], txt, s, c, w, eje, d }], vistas: [{ id, x, y, s, tipo, de, … }] } } }
// Las notas puestas sobre una vista a escala guardan sus puntos en cm del modelo: siguen a la vista al moverla o agrandarla.
import { ESCALAS } from './laminas.js';

const NS = 'http://www.w3.org/2000/svg';
const ROJO = '#5a0101', TINTA = '#141414';
const COLORES = [[ROJO, 'Burdeo'], [TINTA, 'Negro'], ['#1d46c4', 'Azul'], ['#1f6b3a', 'Verde'], ['#757575', 'Gris']];
const TODAS_ESCALAS = [1, 2, 2.5, 5, 7.5, ...ESCALAS, 125, 150, 200];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r2 = (v) => Math.round(v * 100) / 100;
const cm = (v) => String(Math.round(+v * 10) / 10).replace('.', ',');
const nuevoId = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const clon = (o) => JSON.parse(JSON.stringify(o));
const esObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// ---------- datos ----------
export function leerLaminas(raw) {
  let v = raw; try { if (typeof v === 'string') v = JSON.parse(v); } catch { v = null; }
  const P = { v: 1, orden: [], propias: [], h: {} };
  if (!esObj(v)) return P;
  if (Array.isArray(v.orden)) P.orden = v.orden.map(String);
  if (Array.isArray(v.propias)) P.propias = v.propias.filter((p) => p?.id).map((p) => ({ ...p, id: String(p.id) }));
  if (esObj(v.h)) for (const [k, h] of Object.entries(v.h)) if (esObj(h)) P.h[k] = { ...h };
  return P;
}
// Sin lo vacío; null = la plantilla tal cual (se quita del proyecto)
export function limpiarLaminas(P) {
  const h = {};
  for (const [k, q] of Object.entries(P.h)) {
    const o = q.oculta ? { oculta: true } : {};
    for (const c of ['b', 'e']) { const x = Object.entries(q[c] || {}).filter(([, v]) => esObj(v) && Object.keys(v).length); if (x.length) o[c] = Object.fromEntries(x); }
    for (const c of ['notas', 'vistas']) if (q[c]?.length) o[c] = q[c];
    if (Object.keys(o).length) h[k] = o;
  }
  const r = { v: 1, ...(P.orden.length ? { orden: P.orden } : {}), ...(P.propias.length ? { propias: P.propias } : {}), ...(Object.keys(h).length ? { h } : {}) };
  return Object.keys(r).length > 1 ? r : null;
}
// Las hojas movidas ocupan, en su nuevo orden, los lugares de la plantilla; una hoja nueva del modelo queda donde siempre
export function ordenarHojas(base, orden) {
  const van = orden.filter((id) => base.includes(id)), set = new Set(van); let i = 0;
  return base.map((id) => (set.has(id) ? van[i++] : id));
}
// Orden nuevo de las hojas que se ven, sin perder el de las que no están en esta ventana (la de la marmolería tiene menos)
export function unirOrden(viejo, visto) {
  const r = ordenarHojas(viejo, visto);
  visto.forEach((id, i) => { if (!r.includes(id)) r.splice(i ? r.indexOf(visto[i - 1]) + 1 : 0, 0, id); });
  return viejo.length ? r : [...visto];
}
// Cota entre 2 puntos: horizontal, vertical o directa. Devuelve lo que mide (en la unidad de los puntos)
export const medidaCota = (a, b, eje) => (eje === 'h' ? Math.abs(b[0] - a[0]) : eje === 'v' ? Math.abs(b[1] - a[1]) : Math.hypot(b[0] - a[0], b[1] - a[1]));

const CSS = `
body.lam-per{padding-right:316px}
.lam-panel{position:fixed;z-index:9;top:0;right:0;bottom:0;width:300px;box-sizing:border-box;overflow:auto;padding:12px 14px 40px;background:#1b1a19;color:#ece7dd;font:13px/1.4 system-ui,sans-serif;border-left:1px solid #3a3735}
.lam-panel[hidden]{display:none}.lam-panel h3{margin:16px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#cfa79f}
.lam-panel p{margin:4px 0;color:#b9b3a7}.lam-panel .fila{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.lam-panel label{display:block;margin:7px 0;color:#cfc9bc}
.lam-panel label.op{display:flex;gap:7px;align-items:center}.lam-panel label.op input{width:auto;margin:0}
.lam-panel button{font:inherit;padding:6px 10px;border-radius:6px;border:1px solid #6b6660;background:#2a2826;color:#ece7dd;cursor:pointer}.lam-panel button:disabled{opacity:.4;cursor:default}
.lam-panel button[aria-pressed=true],.lam-panel button.rojo{background:#5a0101;border-color:#b4322e}
.lam-panel input,.lam-panel select,.lam-panel textarea{width:100%;box-sizing:border-box;margin-top:3px;font:inherit;padding:6px 8px;border-radius:6px;border:1px solid #6b6660;background:#141414;color:#ece7dd}
.lam-panel :focus-visible{outline:2px solid #e6837f;outline-offset:1px}
.lam-panel ol{list-style:none;margin:0;padding:0}.lam-panel li{display:flex;gap:4px;align-items:center;margin:3px 0}.lam-panel li button{padding:4px 7px}.lam-panel li .ir{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lam-panel li.fuera .ir{opacity:.5;text-decoration:line-through}
.lam-panel .col{width:26px;height:26px;padding:0;border-radius:50%}.lam-panel .col[aria-pressed=true]{outline:2px solid #ece7dd;outline-offset:2px}
section.lam-fuera{display:none}.lam-solo section:not(.lam-esta){display:none}
.lam-sin-cota [data-e=cota],.lam-sin-cota .lam-cota-t,.lam-sin-cota .lam-cota-lin,.lam-sin-globo [data-e=globo]{display:none}
.lam-fondo{fill:transparent;stroke:none}
body.lam-per section:not(.lam-editando) [data-b]:not([data-fijo]),body.lam-per .lam-nota{cursor:move}
body.lam-per section:not(.lam-editando) text,body.lam-per section:not(.lam-editando) .lam-e circle{pointer-events:auto!important}
body.lam-per section:not(.lam-editando) text:hover,body.lam-per section:not(.lam-editando) .lam-e:hover text{fill:#d1281f}
.lam-mas,.lam-quitar{cursor:pointer!important}
body.lam-herr section,body.lam-herr section *{cursor:crosshair!important}
.lam-marco{fill:none;stroke:#d1281f;stroke-width:.35;stroke-dasharray:1.5 1;pointer-events:none}.lam-asa{fill:#fff;stroke:#d1281f;stroke-width:.4;pointer-events:auto!important;cursor:nwse-resize!important}.lam-asa.punto{cursor:grab!important}
.lam-guia{stroke:#1d46c4;stroke-width:.2;pointer-events:none}.lam-iman{fill:none;stroke:#1d46c4;stroke-width:.4;pointer-events:none}
@media print{body.lam-per{padding:0}.lam-util,.lam-panel{display:none!important}}`;

const HERR = [['texto', 'Texto'], ['flecha', 'Flecha con nota'], ['cota', 'Cota'], ['linea', 'Línea'], ['rect', 'Recuadro'], ['circulo', 'Círculo']];
const AYUDA = {
  texto: 'Haz clic donde va el texto.', flecha: 'Primer clic: lo que señala la flecha. Segundo clic: dónde va el texto.',
  cota: 'Haz clic en los 2 puntos a medir. Se pegan a las esquinas y cantos (con Alt, libre).', linea: 'Haz clic en el inicio y en el final.',
  rect: 'Haz clic en 2 esquinas opuestas.', circulo: 'Haz clic en 2 esquinas del espacio que ocupa.',
};
const TIPOS_VISTA = [['frente', 'Frente'], ['atras', 'Atrás'], ['izq', 'Costado izquierdo'], ['der', 'Costado derecho'], ['planta', 'Planta'], ['abajo', 'Desde abajo'], ['iso', 'Isométrica'], ['corte-v', 'Corte vertical'], ['corte-h', 'Corte horizontal'], ['corte-f', 'Corte de frente']];
const DESDE = { 'corte-v': 'desde la izquierda', 'corte-h': 'desde el piso', 'corte-f': 'desde atrás' };

// w: ventana de las láminas. datos: lo que devuelve leerLaminas (se cambia ahí mismo). salida: lo que deja laminasHTML
// (escala de cada vista y cómo dibujar otra). guardar(texto o null): promesa con true si quedó guardado.
export function personalizarLaminas(w, { datos: P, salida, guardar, soloCubiertas = false }) {
  const doc = w.document, info = new Map(), dibujadas = new Map(); // hoja → { sec, bloques, els }; vista agregada → su dibujo
  let activo = false, sel = null, herr = null, pend = null, arr = null, antes = [], despues = [], reloj = 0, estado = '', base = [], ultima = '';
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  const panel = doc.createElement('aside'); panel.className = 'lam-panel no-print'; panel.hidden = true; panel.setAttribute('aria-label', 'Personalizar láminas'); doc.body.append(panel);
  const barra = doc.querySelector('.lam-barra'), boton = doc.createElement('button');
  boton.type = 'button'; boton.textContent = 'Personalizar'; boton.setAttribute('aria-pressed', 'false'); boton.addEventListener('click', () => poner(!activo));
  barra?.querySelector('[data-lam="imprimir"]')?.before(boton);

  const H = (id) => (P.h[id] ||= {});
  const marca = (nombre, attrs = {}) => { const e = doc.createElementNS(NS, nombre); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const vistasDe = (id) => P.h[id]?.vistas || [], notasDe = (id) => P.h[id]?.notas || [];
  const geo = (hoja, b) => { const v = vistasDe(hoja).find((q) => q.id === b); return v ? dibujadas.get(b)?.r?.geo : salida.geo.get(`${info.get(hoja)?.de || hoja}|${b}`); };
  const nodoB = (hoja, b) => info.get(hoja)?.sec.querySelector(b ? `[data-b="${w.CSS.escape(b)}"]` : '.lam-capa');

  // ---------- leer una hoja recién dibujada ----------
  function iniciar(sec) {
    const svg = [...sec.children].find((e) => e.tagName.toLowerCase() === 'svg'), I = { sec, svg, de: sec.dataset.de || '', bloques: new Map(), els: new Map() };
    for (const g of svg.querySelectorAll('[data-b]')) {
      const b = g.dataset.b, fijo = g.dataset.fijo !== undefined, bb = g.getBBox();
      if (!fijo) { const f = marca('rect', { class: 'lam-fondo', x: bb.x, y: bb.y, width: bb.width, height: bb.height }); g.prepend(f); }
      I.bloques.set(b, { g, bb: { x: bb.x, y: bb.y, w: bb.width, h: bb.height }, fijo, nombre: g.dataset.n });
      const veces = {};
      for (const el of g.querySelectorAll('.lam-e, text')) {
        if (el.closest('.no-print, .lam-cota-t') || (el.tagName === 'text' && el.closest('.lam-e'))) continue;
        const t = el.tagName === 'text' ? el : el.querySelector('text'), tipo = el.dataset.e || 'texto', txt = t?.textContent || '';
        let clave = el.dataset.hoja;
        if (!clave) { const c = `${tipo[0]}:${txt}`; veces[c] = (veces[c] || 0) + 1; clave = `${c}:${veces[c] - 1}`; }
        const k = `${b}|${clave}`, o = { el, t, tipo, b, txt, tr: el.getAttribute('transform') || '', ttr: t?.getAttribute('transform') || '', tam: parseFloat(t?.style.fontSize) || parseFloat(w.getComputedStyle(t || el).fontSize) || 2.4, may: el.dataset.may !== undefined,
          refs: [...el.querySelectorAll('.lam-ref')].map((l) => [l, +l.getAttribute('x2'), +l.getAttribute('y2')]) };
        el.dataset.clave = k; (I.els.get(k) || I.els.set(k, []).get(k)).push(o);
      }
    }
    info.set(sec.dataset.h, I);
  }

  // ---------- pintar lo personalizado sobre la plantilla (se puede repetir: siempre parte de lo original) ----------
  function aplicar(id, h = P.h[id] || {}) {
    const I = info.get(id); if (!I) return;
    I.sec.classList.toggle('lam-fuera', !!h.oculta);
    const capa = I.svg.querySelector('.lam-capa');
    I.svg.querySelectorAll('.lam-nota, .lam-escala').forEach((e) => e.remove());
    const escalas = new Set(); let cambio = false;
    for (const [b, B] of I.bloques) {
      const q = h.b?.[b] || {}, s = +q.s || 1, { x, y } = B.bb, G = geo(id, b);
      if (q.x || q.y || s !== 1) B.g.setAttribute('transform', `translate(${r2(x + (+q.x || 0))} ${r2(y + (+q.y || 0))}) scale(${s}) translate(${r2(-x)} ${r2(-y)})`); else B.g.removeAttribute('transform');
      B.g.style.display = q.oculto ? 'none' : '';
      for (const c of ['cota', 'globo']) B.g.classList.toggle(`lam-sin-${c}`, !!q.sin?.includes(c));
      if (G && !G.iso && !q.oculto) { escalas.add(cm(10 / (G.k * s))); if (s !== 1) { cambio = true; B.g.append(rotuloEscala(B.bb, G, s)); } }
      if (q.oculto && G && !G.iso) cambio = true;
    }
    for (const [k, os] of I.els) for (const o of os) {
      const q = h.e?.[k] || {}, sb = salida.geo.has(`${I.de || id}|${o.b}`) ? +h.b?.[o.b]?.s || 1 : 1, f = (+q.s || 1) / sb; // al agrandar una vista, la letra mantiene su tamaño
      o.el.style.display = q.oculto ? 'none' : '';
      if (o.t) {
        const nuevo = q.txt != null ? (o.may ? q.txt.toUpperCase() : q.txt) : o.txt;
        if (o.t.textContent !== nuevo) o.t.textContent = nuevo;
        o.t.style.textDecoration = o.tipo === 'cota' && q.txt != null && q.txt !== o.txt ? 'underline' : ''; // medida escrita a mano: subrayada (no es la del modelo)
      }
      const dx = +q.x || 0, dy = +q.y || 0;
      if (o.tipo === 'cota') { // la línea se corre hacia un lado y el número, además, a lo largo
        const [px, py] = o.el.dataset.p.split(' ').map(Number), d = dx * px + dy * py, mueve = d ? `translate(${r2(d * px)} ${r2(d * py)})` : '';
        for (const [l, x2, y2] of o.refs) { l.setAttribute('x2', r2(x2 + d * px)); l.setAttribute('y2', r2(y2 + d * py)); }
        const lin = o.el.querySelector('.lam-lin'); if (mueve) lin.setAttribute('transform', mueve); else lin.removeAttribute('transform');
        o.t.setAttribute('transform', `translate(${r2(dx)} ${r2(dy)}) ${o.ttr}`.trim()); o.t.style.fontSize = `${r2(o.tam * f)}px`;
      } else if (o.tipo === 'globo') {
        const [cx, cy] = o.el.dataset.c.split(' ').map(Number);
        if (dx || dy || f !== 1) o.el.setAttribute('transform', `translate(${r2(cx + dx)} ${r2(cy + dy)}) scale(${r2(f)}) translate(${-cx} ${-cy})`); else o.el.removeAttribute('transform');
      } else {
        if (dx || dy) o.el.setAttribute('transform', `translate(${r2(dx)} ${r2(dy)}) ${o.tr}`.trim()); else if (o.tr) o.el.setAttribute('transform', o.tr); else o.el.removeAttribute('transform');
        if (f !== 1 || q.s) o.el.style.fontSize = `${r2(o.tam * f)}px`; else if (o.el.style.fontSize) o.el.style.fontSize = `${o.tam}px`;
      }
    }
    // vistas agregadas
    const quedan = new Set((h.vistas || []).map((v) => v.id));
    capa.querySelectorAll(':scope > [data-b]').forEach((g) => { if (!quedan.has(g.dataset.b)) { g.remove(); dibujadas.delete(g.dataset.b); } });
    for (const v of h.vistas || []) {
      const { x, y, s, ...spec } = v, firma = JSON.stringify(spec); let D = dibujadas.get(v.id), g = capa.querySelector(`:scope > [data-b="${w.CSS.escape(v.id)}"]`);
      if (!D || D.firma !== firma || D.de !== salida) { let r = null; try { r = salida.vista(spec); } catch (err) { console.error(err); } D = { firma, r, de: salida }; dibujadas.set(v.id, D); g?.remove(); g = null; }
      if (!g) {
        g = marca('g', { 'data-b': v.id, 'data-vista': '' });
        g.innerHTML = D.r ? D.r.svg : `<text x="0" y="3" style="font-size:2.6px" fill="${ROJO}">Esta vista ya no se puede dibujar (cambió el modelo)</text>`;
        capa.append(g);
        const bb = g.getBBox(); g.prepend(marca('rect', { class: 'lam-fondo', x: bb.x, y: bb.y, width: bb.width, height: bb.height }));
      }
      g.setAttribute('transform', `translate(${r2(+x || 0)} ${r2(+y || 0)}) scale(${+s || 1})`);
      if (D.r && !D.r.geo.iso) { escalas.add(cm(D.r.e / (+s || 1))); cambio = true; }
    }
    // escala del cajetín: la de todas las vistas, o «Indicada» si hay más de una
    const e = I.els.get('cajetin|escala')?.[0];
    if (e && cambio && escalas.size && h.e?.['cajetin|escala']?.txt == null) e.t.textContent = escalas.size === 1 ? `1:${[...escalas][0]}` : 'Indicada';
    for (const q of h.notas || []) { const g = nodoB(id, q.b); if (g) g.append(nota(q, geo(id, q.b), escalaDe(id, q.b, h))); }
    if (sel?.hoja === id) marcarSel();
  }
  const escalaDe = (id, b, h = P.h[id] || {}) => +(h.vistas?.find((v) => v.id === b) || h.b?.[b])?.s || 1;
  function rotuloEscala(bb, G, s) {
    const t = marca('text', { class: 'lam-escala', x: r2(bb.x + 1), y: r2(bb.y + bb.h + 3.4 / s), fill: '#757575' });
    t.style.fontSize = `${r2(2.2 / s)}px`; t.textContent = `Escala 1:${cm(10 / (G.k * s))}`; return t;
  }

  // ---------- notas ----------
  const aMm = (G, [x, y]) => (G ? [G.x0 + x * G.k, G.y0 + y * G.k] : [x, y]);
  const aDato = (G, [x, y]) => (G ? [r2((x - G.x0) / G.k), r2((y - G.y0) / G.k)] : [r2(x), r2(y)]);
  function nota(q, G, s) {
    const p = q.p.map((v) => aMm(G, v)), c = /^#[0-9a-f]{6}$/i.test(q.c) ? q.c : ROJO, lw = (+q.w || .35) / s, tam = (+q.s || 2.8) / s;
    const g = marca('g', { class: 'lam-nota', 'data-nota': q.id }), L = (a, b, an = lw, extra = {}) => g.append(marca('line', { x1: r2(a[0]), y1: r2(a[1]), x2: r2(b[0]), y2: r2(b[1]), stroke: c, 'stroke-width': an, 'stroke-linecap': 'round', ...extra }));
    const toque = (a, b) => L(a, b, 3 / s, { stroke: 'transparent' });
    const texto = (x, y, t, ancla = 'start', giro = 0) => String(t || '').split('\n').forEach((l, i, ls) => {
      const e = marca('text', { x: r2(x), y: r2(y + (i - (ancla === 'middle' ? ls.length - 1 : 0)) * tam * 1.3), fill: c, 'text-anchor': ancla, stroke: '#d8d5ce', 'stroke-width': .9 / s, 'paint-order': 'stroke', ...(giro ? { transform: `rotate(${giro} ${r2(x)} ${r2(y)})` } : {}) });
      e.style.fontSize = `${r2(tam)}px`; e.textContent = l || ' '; g.append(e);
    });
    const [a, b = a] = p;
    if (q.t === 'texto') texto(a[0], a[1], q.txt);
    else if (q.t === 'linea') { toque(a, b); L(a, b); }
    else if (q.t === 'rect' || q.t === 'circulo') {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), an = Math.abs(b[0] - a[0]), al = Math.abs(b[1] - a[1]);
      const at = q.t === 'rect' ? { x: r2(x), y: r2(y), width: r2(an), height: r2(al) } : { cx: r2(x + an / 2), cy: r2(y + al / 2), rx: r2(an / 2), ry: r2(al / 2) }, n = q.t === 'rect' ? 'rect' : 'ellipse';
      g.append(marca(n, { ...at, fill: 'none', stroke: 'transparent', 'stroke-width': 3 / s }), marca(n, { ...at, fill: 'none', stroke: c, 'stroke-width': lw }));
      if (q.txt) texto(x, y - 1.2 / s, q.txt);
    } else if (q.t === 'flecha') { // a = lo que señala, b = dónde va el texto
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = 2.2 / s;
      toque(a, b); L([a[0] + u[0] * k * .8, a[1] + u[1] * k * .8], b);
      g.append(marca('polygon', { points: [a, [a[0] + u[0] * k - u[1] * k * .35, a[1] + u[1] * k + u[0] * k * .35], [a[0] + u[0] * k + u[1] * k * .35, a[1] + u[1] * k - u[0] * k * .35]].map((v) => v.map(r2).join(',')).join(' '), fill: c }));
      const der = b[0] >= a[0]; texto(b[0] + (der ? 1 : -1) / s, b[1] + tam * .35, q.txt, der ? 'start' : 'end');
    } else if (q.t === 'cota') {
      const d = (+q.d || 0) / s, eje = q.eje || 'h', m = medidaCota(q.p[0], q.p[1], eje), T = q.txt || cm(m);
      const u = eje === 'h' ? [1, 0] : eje === 'v' ? [0, 1] : (() => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })(), nn = [-u[1], u[0]];
      const A = [a[0] + nn[0] * d, a[1] + nn[1] * d], lar = (b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1], B = [A[0] + u[0] * lar, A[1] + u[1] * lar];
      L(a, A, .1 / s); L(b, B, .1 / s); toque(A, B); L(A, B, .18 / s);
      for (const v of [A, B]) L([v[0] - .8 / s, v[1] + .8 / s], [v[0] + .8 / s, v[1] - .8 / s], .35 / s);
      let giro = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (giro > 89 || giro < -90) giro += giro > 0 ? -180 : 180;
      const rad = giro * Math.PI / 180, M = [(A[0] + B[0]) / 2 + Math.sin(rad) * .9 / s, (A[1] + B[1]) / 2 - Math.cos(rad) * .9 / s];
      texto(M[0], M[1], T, 'middle', giro);
      if (q.txt && q.txt !== cm(m)) g.lastChild.style.textDecoration = 'underline';
    }
    return g;
  }

  // ---------- hojas ----------
  function montar() {
    doc.querySelectorAll('section[data-propia]').forEach((e) => e.remove());
    const secs = [...doc.querySelectorAll('section[data-h]')];
    for (const s of secs) if (info.get(s.dataset.h)?.sec !== s) { s.classList.remove('lam-fuera'); iniciar(s); }
    const vivas = new Set(secs.map((s) => s.dataset.h));
    for (const k of [...info.keys()]) if (!vivas.has(k)) info.delete(k);
    base = salida.plantilla ||= secs.map((s) => s.dataset.h);
    for (const s of secs) if (!base.includes(s.dataset.h)) { // hoja de cubiertas nueva (se agregó un corte): va después de la anterior
      let a = s.previousElementSibling; while (a && !base.includes(a.dataset?.h)) a = a.previousElementSibling;
      base.splice(a ? base.indexOf(a.dataset.h) + 1 : 0, 0, s.dataset.h);
    }
    base = base.filter((k) => vivas.has(k));
    for (const p of P.propias) {
      if (soloCubiertas && !p.cub && !info.has(p.de)) continue; // a la marmolería no van las hojas internas del taller
      let s;
      if (p.de) {
        const o = info.get(p.de); if (!o) continue;
        aplicar(p.de, {}); s = o.sec.cloneNode(true); // copia de la plantilla, sin lo personalizado del original
        s.querySelectorAll('.no-print, .lam-fondo, .lam-util').forEach((e) => e.remove());
        s.querySelectorAll('.lam-cota-t, .lam-cota-lin').forEach((e) => e.classList.remove('lam-cota-t', 'lam-cota-lin'));
        s.removeAttribute('data-cub'); s.classList.remove('lam-fuera', 'lam-editando'); s.dataset.de = p.de;
      } else { const t = doc.createElement('template'); t.innerHTML = salida.blanca(p.id, 'Hoja nueva'); s = t.content.firstElementChild; }
      s.dataset.h = p.id; s.dataset.propia = '';
      doc.body.append(s); iniciar(s);
      const i = p.de ? base.indexOf(p.de) : -1; if (i >= 0) base.splice(i + 1, 0, p.id); else base.push(p.id);
    }
    for (const id of base) aplicar(id);
    ordenar();
  }
  const enOrden = () => ordenarHojas(base, P.orden);
  function ordenar() {
    const ids = enOrden(); let previo = null;
    for (const id of ids) { const s = info.get(id)?.sec; if (!s) continue; if (previo ? previo.nextElementSibling !== s : s.previousElementSibling?.tagName === 'SECTION') { if (previo) previo.after(s); else doc.querySelector('section').before(s); } previo = s; }
    const ven = ids.filter((id) => !P.h[id]?.oculta);
    ven.forEach((id, i) => { const t = info.get(id)?.sec.querySelector('[data-hoja="num"]'); if (t) t.textContent = `${i + 1} / ${ven.length}`; });
  }
  const nombreHoja = (id) => { const t = P.h[id]?.e?.['cajetin|titulo']?.txt; return t || info.get(id)?.sec.dataset.nombre || id; };

  // ---------- cambios: deshacer, rehacer y guardar ----------
  const foto = () => JSON.stringify(P);
  function cambiar(fn, todo = false) { const f = foto(); fn(); anotar(f); if (todo) montar(); else { const h = sel?.hoja || hojaActual(); aplicar(h); ordenar(); } pintarPanel(); }
  function anotar(f) { if (f === foto()) return; antes.push(f); if (antes.length > 80) antes.shift(); despues = []; agendar(); }
  function volver(de, a) {
    if (!de.length) return; a.push(foto());
    const v = JSON.parse(de.pop()); for (const k of Object.keys(P)) delete P[k]; Object.assign(P, v);
    montar(); if (sel && !existe(sel)) sel = null; marcarSel(); agendar(); pintarPanel();
  }
  const ponerEstado = (t) => { estado = t; const e = panel.querySelector('[data-estado]'); if (e) e.textContent = t; };
  function agendar() { ponerEstado('Cambios por guardar…'); clearTimeout(reloj); reloj = setTimeout(guardarYa, 2000); }
  async function guardarYa() {
    clearTimeout(reloj); reloj = 0; const q = limpiarLaminas(P), t = q ? JSON.stringify(q) : null;
    ponerEstado('Guardando…'); const ok = await guardar(t);
    if (!reloj) ponerEstado(ok === false ? 'No se pudo guardar. Toca «Guardar ahora» para reintentar.' : 'Guardado en el borrador ✓');
  }
  w.addEventListener('pagehide', () => { if (reloj) guardarYa(); });

  // ---------- elegir ----------
  function existe(q) {
    if (!info.has(q.hoja)) return false;
    if (q.tipo === 'nota') return notasDe(q.hoja).some((n) => n.id === q.id);
    return q.tipo === 'el' ? info.get(q.hoja).els.has(q.k) : info.get(q.hoja).bloques.has(q.b) || vistasDe(q.hoja).some((v) => v.id === q.b);
  }
  function elegir(q) { sel = q; marcarSel(); pintarPanel(); }
  const nodoSel = () => (!sel ? null : sel.tipo === 'nota' ? info.get(sel.hoja).svg.querySelector(`[data-nota="${w.CSS.escape(sel.id)}"]`) : sel.tipo === 'el' ? info.get(sel.hoja).els.get(sel.k)?.[0].el : nodoB(sel.hoja, sel.b));
  // matriz de un nodo a mm de su hoja
  const aHoja = (I, g, x, y) => { const p = new w.DOMPoint(x, y).matrixTransform(g.getScreenCTM()).matrixTransform(I.svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  function marcarSel() {
    doc.querySelectorAll('.lam-sel').forEach((e) => e.remove());
    const g = activo && nodoSel(); if (!g || g.style.display === 'none') return;
    const I = info.get(sel.hoja), B = sel.tipo === 'bloque' && I.bloques.get(sel.b), capa = marca('g', { class: 'lam-sel lam-util no-print' });
    const bb = B ? B.bb : (() => { const q = g.getBBox(); return { x: q.x, y: q.y, w: q.width, h: q.height }; })();
    // el texto girado tiene su transformación en él mismo: getScreenCTM de g ya la incluye
    const es = [[bb.x, bb.y], [bb.x + bb.w, bb.y], [bb.x + bb.w, bb.y + bb.h], [bb.x, bb.y + bb.h]].map(([x, y]) => aHoja(I, g, x, y));
    const xs = es.map((e) => e[0]), ys = es.map((e) => e[1]), x = Math.min(...xs) - .8, y = Math.min(...ys) - .8, x1 = Math.max(...xs) + .8, y1 = Math.max(...ys) + .8;
    capa.append(marca('rect', { class: 'lam-marco', x, y, width: x1 - x, height: y1 - y }));
    if (sel.tipo === 'bloque') capa.append(marca('rect', { class: 'lam-asa', 'data-asa': 's', x: x1 - 1.5, y: y1 - 1.5, width: 3, height: 3 }));
    if (sel.tipo === 'nota') { const q = notasDe(sel.hoja).find((n) => n.id === sel.id), G = geo(sel.hoja, q.b), gb = nodoB(sel.hoja, q.b); if (q.t !== 'texto') q.p.forEach((p, i) => { const [cx, cy] = aHoja(I, gb, ...aMm(G, p)); capa.append(marca('circle', { class: 'lam-asa punto', 'data-asa': i, cx, cy, r: 1.3 })); }); }
    I.svg.append(capa);
  }
  function poner(si) {
    activo = si; boton.setAttribute('aria-pressed', String(si)); boton.classList.toggle('lam-rojo', si); doc.body.classList.toggle('lam-per', si); panel.hidden = !si;
    usar(null); if (!si) sel = null; marcarSel(); pintarPanel();
  }
  function usar(h) { herr = h; pend = null; doc.querySelectorAll('.lam-previa').forEach((e) => e.remove()); doc.body.classList.toggle('lam-herr', !!h); pintarPanel(); }
  function hojaActual() {
    if (sel && info.has(sel.hoja)) return sel.hoja;
    const c = w.innerHeight / 2; let mejor = '', d = 1e9;
    for (const id of enOrden()) { const s = info.get(id)?.sec; if (!s || P.h[id]?.oculta) continue; const r = s.getBoundingClientRect(), q = r.top <= c && r.bottom >= c ? 0 : Math.min(Math.abs(r.top - c), Math.abs(r.bottom - c)); if (q < d) { d = q; mejor = id; } }
    return mejor;
  }
  const local = (g, e) => { const p = new w.DOMPoint(e.clientX, e.clientY).matrixTransform(g.getScreenCTM().inverse()); return [p.x, p.y]; };

  // Punto para acotar: se pega al vértice más cercano (2 mm de la hoja) o, si no hay, al canto más cercano de cada eje
  function iman(G, s, p, libre) {
    if (!G || libre) return { p };
    const r = 2 / (G.k * s), pts = G.puntos(); let m = null, d = r;
    for (const q of pts) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < d) { d = l; m = q; } }
    if (m) return { p: [...m], fijo: true };
    const o = [...p];
    for (const i of [0, 1]) { let b = r * .6; for (const q of pts) { const l = Math.abs(q[i] - p[i]); if (l < b) { b = l; o[i] = q[i]; } } }
    return { p: o };
  }
  function previa(hoja, b, q, im) {
    doc.querySelectorAll('.lam-previa').forEach((e) => e.remove());
    const g = nodoB(hoja, b); if (!g) return; const G = geo(hoja, b), s = escalaDe(hoja, b), c = marca('g', { class: 'lam-previa lam-util no-print', 'pointer-events': 'none' });
    if (q) c.append(nota(q, G, s));
    if (im) { const [cx, cy] = aMm(G, im.p); c.append(marca('circle', { class: 'lam-iman', cx, cy, r: (im.fijo ? 1.4 : .6) / s })); }
    g.append(c);
  }
  const ejeDe = (a, b) => (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 'h' : 'v');
  function clicHerr(e) {
    const sec = e.target.closest('section[data-h]'); if (!sec) return;
    const hoja = sec.dataset.h, b = pend ? pend.b : (e.target.closest('[data-b]:not([data-fijo])')?.dataset.b || ''), g = nodoB(hoja, b), G = geo(hoja, b), s = escalaDe(hoja, b);
    if (pend && pend.hoja !== hoja) return;
    if (herr === 'cota' && (!G || G.iso)) { ponerAviso(G ? 'La isométrica no está a escala: acota en el frente, la planta o un corte.' : 'Las cotas se ponen sobre una vista (frente, planta, corte).'); return; }
    const p0 = aDato(G, local(g, e)), p = herr === 'cota' ? iman(G, s, p0, e.altKey).p : p0;
    if (!pend && herr !== 'texto') { pend = { hoja, b, p }; return; }
    const q = { id: nuevoId('n'), b, t: herr, p: pend ? [pend.p, p] : [p], c: ROJO };
    if (pend && Math.hypot(p[0] - pend.p[0], p[1] - pend.p[1]) < .05) return;
    if (herr === 'texto' || herr === 'flecha') q.txt = 'Escribe aquí';
    if (herr === 'cota') { q.eje = ejeDe(...q.p); q.s = 2.4; q.d = q.eje === 'h' ? -6 : 6; }
    usar(null); sel = { hoja, tipo: 'nota', id: q.id };
    cambiar(() => { (H(hoja).notas ||= []).push(q); });
    marcarSel(); if (q.txt) panel.querySelector('[data-p="txt"]')?.select();
  }

  // ---------- arrastrar ----------
  const mio = (e) => activo && !e.target.closest('.lam-panel, .lam-barra, .lam-edit, .lam-corte-panel, dialog, .lam-mas, .lam-quitar, .lam-cota-t, .lam-cota-lin, section.lam-editando');
  doc.addEventListener('pointerdown', (e) => {
    if (!activo || e.button) return;
    if (herr) { if (!e.target.closest('.lam-panel, .lam-barra')) { e.preventDefault(); e.stopPropagation(); clicHerr(e); } return; }
    if (!mio(e)) { if (!e.target.closest('.lam-panel, .lam-barra')) { sel = null; marcarSel(); pintarPanel(); } return; }
    const asa = e.target.closest('[data-asa]'), sec = e.target.closest('section[data-h]');
    if (!sec) { elegir(null); return; }
    if (!asa) {
      const hoja = sec.dataset.h, n = e.target.closest('[data-nota]'), k = e.target.closest('[data-clave]'), b = e.target.closest('[data-b]');
      const q = n ? { hoja, tipo: 'nota', id: n.dataset.nota } : k ? { hoja, tipo: 'el', k: k.dataset.clave } : b && b.dataset.fijo === undefined ? { hoja, tipo: 'bloque', b: b.dataset.b } : null;
      elegir(q); if (!q) return;
      if (q.tipo === 'el' && q.k.startsWith('cajetin|')) return; // los textos del cajetín se editan, no se mueven
    }
    e.preventDefault(); doc.activeElement?.blur?.();
    const g = nodoSel(), padre = sel.tipo === 'bloque' ? info.get(sel.hoja).svg : sel.tipo === 'nota' ? g.parentNode : g.parentNode;
    arr = { asa: asa?.dataset.asa, f: foto(), padre, p0: local(padre, e), v0: clon(valor() || {}), movio: false, caja: cajaSel() };
    info.get(sel.hoja).svg.setPointerCapture?.(e.pointerId);
  }, true);
  // lo guardado de lo elegido (se crea al cambiarlo)
  function valor(crear = false) {
    const h = crear ? H(sel.hoja) : P.h[sel.hoja] || {};
    if (sel.tipo === 'nota') return h.notas?.find((n) => n.id === sel.id);
    if (sel.tipo === 'el') return crear ? ((h.e ||= {})[sel.k] ||= {}) : h.e?.[sel.k];
    return h.vistas?.find((v) => v.id === sel.b) || (crear ? ((h.b ||= {})[sel.b] ||= {}) : h.b?.[sel.b]);
  }
  function cajaSel() { const m = doc.querySelector('.lam-marco'); return m ? { x: +m.getAttribute('x') + .8, y: +m.getAttribute('y') + .8, w: m.width.baseVal.value - 1.6, h: m.height.baseVal.value - 1.6 } : null; }
  function alinear(dx, dy) { // los bordes de una vista se pegan a los de las otras de la hoja (1,5 mm)
    const I = info.get(sel.hoja), c = arr.caja, guias = []; if (!c) return { dx, dy, guias };
    const otras = [...I.svg.querySelectorAll('[data-b]:not([data-fijo])')].filter((g) => g.dataset.b !== sel.b && g.style.display !== 'none').map((g) => { const f = g.querySelector('.lam-fondo')?.getBoundingClientRect(); if (!f) return null; const M = I.svg.getScreenCTM().inverse(), a = new w.DOMPoint(f.left, f.top).matrixTransform(M), b = new w.DOMPoint(f.right, f.bottom).matrixTransform(M); return [[a.x, b.x], [a.y, b.y]]; }).filter(Boolean);
    const eje = (i, d, ini, lar) => { let m = 1.5, r = d, en = null; for (const o of otras) for (const t of o[i]) for (const u of [ini, ini + lar]) { const q = t - (u + d); if (Math.abs(q) < m) { m = Math.abs(q); r = d + q; en = t; } } if (en != null) guias.push([i, en]); return r; };
    return { dx: eje(0, dx, c.x, c.w), dy: eje(1, dy, c.y, c.h), guias };
  }
  doc.addEventListener('pointermove', (e) => {
    if (activo && herr) {
      const sec = e.target.closest?.('section[data-h]'); if (!sec) return;
      const hoja = pend?.hoja || sec.dataset.h, b = pend ? pend.b : (e.target.closest('[data-b]:not([data-fijo])')?.dataset.b || ''), G = geo(hoja, b), g = nodoB(hoja, b); if (!g) return;
      const im = herr === 'cota' ? iman(G, escalaDe(hoja, b), aDato(G, local(g, e)), e.altKey) : { p: aDato(G, local(g, e)) };
      previa(hoja, b, pend ? { id: 'previa', t: herr, p: [pend.p, im.p], c: ROJO, ...(herr === 'cota' ? { eje: ejeDe(pend.p, im.p), s: 2.4, d: ejeDe(pend.p, im.p) === 'h' ? -6 : 6 } : {}) } : null, herr === 'cota' && G && !G.iso ? im : null);
      return;
    }
    if (!arr) return;
    const p = local(arr.padre, e); let dx = p[0] - arr.p0[0], dy = p[1] - arr.p0[1];
    if (!arr.movio && Math.hypot(dx, dy) < .5) return;
    arr.movio = true; const v = valor(true), v0 = arr.v0, paso = (q) => (e.altKey ? r2(q) : Math.round(q * 2) / 2);
    doc.querySelectorAll('.lam-guia').forEach((q) => q.remove());
    if (sel.tipo === 'nota') {
      const G = geo(sel.hoja, v.b), k = G?.k || 1;
      if (arr.asa != null) { const n = aDato(G, p); v.p[+arr.asa] = v.t === 'cota' ? iman(G, escalaDe(sel.hoja, v.b), n, e.altKey).p : n; }
      else if (v.t === 'cota') { // se corre la línea; sus puntos no se mueven
        const s = escalaDe(sel.hoja, v.b), [a, b] = v.p, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nn = v.eje === 'h' ? [0, 1] : v.eje === 'v' ? [-1, 0] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        v.d = r2((+v0.d || 0) + (dx * nn[0] + dy * nn[1]) * s);
      } else v.p = v0.p.map(([x, y]) => [r2(x + dx / k), r2(y + dy / k)]);
    } else if (sel.tipo === 'el') { v.x = r2((+v0.x || 0) + dx); v.y = r2((+v0.y || 0) + dy); }
    else if (arr.asa === 's') {
      const c = arr.caja, f = Math.max(.15, Math.max((c.w + dx) / c.w, (c.h + dy) / c.h)), G = geo(sel.hoja, sel.b); let s = (+v0.s || 1) * f;
      if (G && !e.altKey) { const e0 = 10 / G.k; if (!G.iso) s = e0 / TODAS_ESCALAS.reduce((m, q) => (Math.abs(Math.log(q / (e0 / s))) < Math.abs(Math.log(m / (e0 / s))) ? q : m)); }
      v.s = Math.min(6, Math.max(.1, Math.round(s * 1e4) / 1e4));
    } else {
      const q = e.altKey ? { dx, dy, guias: [] } : alinear(dx, dy); v.x = q.guias.some((u) => !u[0]) ? r2((+v0.x || 0) + q.dx) : paso((+v0.x || 0) + dx); v.y = q.guias.some((u) => u[0]) ? r2((+v0.y || 0) + q.dy) : paso((+v0.y || 0) + dy);
      for (const [i, t] of q.guias) info.get(sel.hoja).svg.append(marca('line', { class: 'lam-guia lam-util', ...(i ? { x1: 7, x2: 290, y1: t, y2: t } : { x1: t, x2: t, y1: 7, y2: 186 }) }));
    }
    aplicar(sel.hoja);
  });
  const soltar = () => {
    if (!arr) return; const a = arr; arr = null; doc.querySelectorAll('.lam-guia').forEach((q) => q.remove());
    if (!a.movio) return;
    if (sel.tipo === 'bloque') { const v = vistasDe(sel.hoja).find((q) => q.id === sel.b); if (v) asentar(v); }
    anotar(a.f); aplicar(sel.hoja); pintarPanel();
  };
  // dónde cabe una vista nueva: el lugar de la hoja que menos tapa lo que ya hay
  function lugarLibre(hoja, v) {
    aplicar(hoja); const I = info.get(hoja), M = I.svg.getScreenCTM().inverse();
    const cajas = new Map([...I.svg.querySelectorAll('[data-b]:not([data-fijo])')].filter((g) => g.style.display !== 'none').map((g) => { const q = g.querySelector('.lam-fondo')?.getBoundingClientRect(); if (!q) return [g.dataset.b, null]; const a = new w.DOMPoint(q.left, q.top).matrixTransform(M), b = new w.DOMPoint(q.right, q.bottom).matrixTransform(M); return [g.dataset.b, [a.x, a.y, b.x, b.y]]; }));
    const mia = cajas.get(v.id); cajas.delete(v.id); if (!mia) return {};
    const an = mia[2] - mia[0], al = mia[3] - mia[1]; let mejor = { c: 1e9 };
    for (let y = 24; y + al <= 184; y += 4) for (let x = 11; x + an <= 287; x += 4) {
      let c = 0; for (const q of cajas.values()) if (q) c += Math.max(0, Math.min(x + an, q[2]) - Math.max(x, q[0])) * Math.max(0, Math.min(y + al, q[3]) - Math.max(y, q[1]));
      if (c < mejor.c) mejor = { c, x: Math.round(x + v.x - mia[0]), y: Math.round(y + v.y - mia[1]) };
    }
    return mejor.c < 1e9 ? { x: mejor.x, y: mejor.y } : {};
  }
  // una vista agregada se vuelve a dibujar a su tamaño nuevo (queda nítida y con la letra normal)
  function asentar(v) { const s = +v.s || 1; if (s !== 1) { v.e = Math.round((dibujadas.get(v.id)?.r?.e || 20) / s * 1e3) / 1e3; } delete v.s; }
  doc.addEventListener('pointerup', soltar); doc.addEventListener('pointercancel', soltar);
  doc.addEventListener('dblclick', (e) => { if (mio(e) && sel && sel.tipo !== 'bloque') panel.querySelector('[data-p="txt"]')?.select(); });
  function quitar() {
    if (!sel) return; const q = sel;
    if (q.tipo === 'nota') { sel = null; cambiar(() => { const h = H(q.hoja); h.notas = h.notas.filter((n) => n.id !== q.id); }); }
    else if (vistasDe(q.hoja).some((v) => v.id === q.b)) { sel = null; cambiar(() => { const h = H(q.hoja); h.vistas = h.vistas.filter((v) => v.id !== q.b); h.notas = (h.notas || []).filter((n) => n.b !== q.b); }); }
    else { cambiar(() => { valor(true).oculto = true; }); sel = null; }
    aplicar(q.hoja); marcarSel(); pintarPanel();
  }
  doc.addEventListener('keydown', (e) => {
    if (!activo || e.target.closest('input, textarea, select, dialog')) return;
    const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase();
    if (z === 'z' || z === 'y') { e.preventDefault(); if (z === 'y' || e.shiftKey) volver(despues, antes); else volver(antes, despues); return; }
    if (e.key === 'Escape') { if (herr) usar(null); else elegir(null); return; }
    if (!sel) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); quitar(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d && !e.target.closest('button') && !(sel.tipo === 'el' && sel.k.startsWith('cajetin|'))) {
      e.preventDefault(); const p = e.shiftKey ? 5 : 1;
      cambiar(() => { const v = valor(true), G = sel.tipo === 'nota' && geo(sel.hoja, v.b), k = (G?.k || 1) * (sel.tipo === 'nota' ? escalaDe(sel.hoja, v.b) : 1);
        if (sel.tipo === 'nota') { if (v.t === 'cota') v.d = (+v.d || 0) + (v.eje === 'v' ? -d[0] : d[1]) * p; else v.p = v.p.map(([x, y]) => [r2(x + d[0] * p / k), r2(y + d[1] * p / k)]); } else { v.x = r2((+v.x || 0) + d[0] * p); v.y = r2((+v.y || 0) + d[1] * p); } });
    }
  });

  // ---------- panel ----------
  const ponerAviso = (t) => { const e = panel.querySelector('[data-aviso]'); if (e) e.textContent = t; };
  const opt = (v, t, s) => `<option value="${esc(v)}"${String(v) === String(s) ? ' selected' : ''}>${esc(t)}</option>`;
  const campoVista = (v) => `
    <label>Qué se ve<select data-v="de">${opt('todo', 'Todo el proyecto', v.de)}<optgroup label="Muros">${salida.fuentes.muros.map((m) => opt(m.id, m.nombre, v.de)).join('')}</optgroup><optgroup label="Muebles">${salida.fuentes.muebles.map((m) => opt(m.id, m.nombre, v.de)).join('')}</optgroup></select></label>
    <label>Desde dónde<select data-v="tipo">${TIPOS_VISTA.map(([k, t]) => opt(k, t, v.tipo)).join('')}</select></label>
    ${DESDE[v.tipo] ? `<label>Corte a (cm ${DESDE[v.tipo]})<input type="number" step="0.5" min="0" data-v="pos" value="${esc(v.pos ?? '')}"></label>` : ''}
    ${v.tipo === 'iso' ? `<label>Esquina desde donde se mira<select data-v="esq">${['Delante, derecha', 'Delante, izquierda', 'Atrás, izquierda', 'Atrás, derecha'].map((t, i) => opt(i, t, +v.esq || 0)).join('')}</select></label>` : ''}
    <label class="op"><input type="checkbox" data-v="sin_frentes"${v.sin_frentes ? ' checked' : ''}> Sin puertas ni frentes</label>
    ${salida.fuentes.muebles.some((m) => m.id === v.de) ? `<label class="op"><input type="checkbox" data-v="cubierta"${v.cubierta !== false ? ' checked' : ''}> Con cubierta</label><label class="op"><input type="checkbox" data-v="abierto"${v.abierto ? ' checked' : ''}> Puertas y cajones abiertos</label>` : ''}
    <label>Título (vacío = automático)<input data-v="titulo" value="${esc(v.titulo || '')}"></label>`;
  function panelSel(hoja) {
    if (!sel) return '<p>Toca una vista, una tabla, una cota o un texto de la lámina. Arrástralo para moverlo; la esquina roja lo agranda.</p>';
    const v = valor() || {}, I = info.get(sel.hoja);
    if (sel.tipo === 'nota') {
      const G = geo(sel.hoja, v.b);
      return `<p><b>${esc(HERR.find(([k]) => k === v.t)?.[1] || 'Nota')}</b>${v.t === 'cota' ? ` · mide ${cm(medidaCota(v.p[0], v.p[1], v.eje))} cm en el modelo` : ''}</p>
        ${v.t === 'linea' ? '' : `<label>Texto${v.t === 'cota' ? ' (vacío = la medida)' : ''}<textarea rows="2" data-p="txt">${esc(v.txt || '')}</textarea></label>`}
        ${v.t === 'cota' ? `<label>Sentido<select data-p="eje">${opt('h', 'Horizontal', v.eje)}${opt('v', 'Vertical', v.eje)}${opt('l', 'Directa entre los 2 puntos', v.eje)}</select></label>` : ''}
        ${v.t === 'linea' ? '' : `<label>Tamaño de letra (mm)<input type="number" min="1" max="20" step="0.2" data-p="s" value="${+v.s || 2.8}"></label>`}
        ${['texto', 'cota'].includes(v.t) ? '' : `<label>Grosor de línea (mm)<input type="number" min="0.1" max="3" step="0.05" data-p="w" value="${+v.w || .35}"></label>`}
        <div class="fila">${COLORES.map(([c, n]) => `<button type="button" class="col" style="background:${c}" data-color="${c}" aria-label="${n}" title="${n}" aria-pressed="${(v.c || ROJO) === c}"></button>`).join('')}</div>
        ${G && !G.iso ? '<p>Va pegada a la vista: la sigue si la mueves o la agrandas.</p>' : ''}<div class="fila"><button type="button" data-do="quitar">Eliminar (Supr)</button></div>`;
    }
    if (sel.tipo === 'el') {
      const o = I.els.get(sel.k)[0], caj = o.b === 'cajetin', num = sel.k === 'cajetin|num', B = I.bloques.get(o.b);
      return `<p><b>${{ cota: 'Cota', globo: 'Número', texto: 'Texto' }[o.tipo]}</b>${caj ? ' del cajetín' : ` · ${esc(B.nombre)}`}</p>
        ${num ? '<p>El número de hoja se pone solo.</p>' : `<label>Texto<textarea rows="2" data-p="txt">${esc(v.txt ?? o.txt)}</textarea></label>`}
        ${o.tipo === 'cota' ? '<p>Si escribes otra medida sale subrayada: no es la del modelo. Si el modelo cambia, vuelve la medida real.</p>' : ''}
        ${caj ? '' : `<label>Tamaño (%)<input type="number" min="30" max="400" step="10" data-pct value="${Math.round((+v.s || 1) * 100)}"></label>`}
        <div class="fila">${caj ? '' : `<button type="button" data-do="quitar">Ocultar (Supr)</button><button type="button" data-do="padre">Elegir «${esc(B.nombre)}»</button>`}<button type="button" data-do="plantilla"${Object.keys(v).length ? '' : ' disabled'}>Volver a la plantilla</button></div>`;
    }
    const ex = vistasDe(sel.hoja).find((q) => q.id === sel.b), G = geo(sel.hoja, sel.b), e0 = G && 10 / G.k, e = G && Math.round(e0 / (+v.s || 1) * 1e3) / 1e3;
    const esc_ = G && !G.iso ? `<label>Escala<select data-escala>${[...new Set([...TODAS_ESCALAS, e])].sort((a, b) => a - b).map((q) => opt(q, `1:${cm(q)}`, e)).join('')}</select></label>` : `<label>Tamaño (%)<input type="number" min="10" max="600" step="10" data-pct value="${Math.round((+v.s || 1) * 100)}"></label>`;
    const ver = (k, t) => `<label class="op"><input type="checkbox" data-sin="${k}"${v.sin?.includes(k) ? '' : ' checked'}> ${t}</label>`;
    return `<p><b>${esc(ex ? dibujadas.get(ex.id)?.r?.nombre || 'Vista' : I.bloques.get(sel.b).nombre)}</b></p>${ex && !dibujadas.get(ex.id)?.r ? '<p>No hay nada que dibujar con esas opciones.</p>' : ''}${esc_}${ex ? campoVista(ex) : G ? ver('cota', 'Cotas') + ver('globo', 'Números') : ''}
      <div class="fila"><button type="button" data-do="quitar">${ex ? 'Eliminar' : 'Ocultar'} (Supr)</button>${ex ? '<button type="button" data-do="duplicar">Duplicar</button>' : `<button type="button" data-do="plantilla"${Object.keys(v).length ? '' : ' disabled'}>Volver a la plantilla</button>`}</div>`;
  }
  function pintarPanel() {
    if (!activo) return;
    const hoja = hojaActual(), h = P.h[hoja] || {}, I = info.get(hoja), ocultos = [], perdidos = [];
    ultima = hoja;
    for (const [b, q] of Object.entries(h.b || {})) if (q.oculto && I?.bloques.has(b)) ocultos.push([`b:${b}`, I.bloques.get(b).nombre]);
    for (const [k, q] of Object.entries(h.e || {})) if (!I?.els.has(k)) perdidos.push(k); else if (q.oculto) ocultos.push([`e:${k}`, `${{ cota: 'Cota', globo: 'Número', texto: 'Texto' }[I.els.get(k)[0].tipo]} ${I.els.get(k)[0].txt}`]);
    const ids = enOrden(), sube = panel.scrollTop;
    panel.innerHTML = `<div class="fila"><button type="button" data-do="deshacer"${antes.length ? '' : ' disabled'} title="Ctrl+Z">Deshacer</button><button type="button" data-do="rehacer"${despues.length ? '' : ' disabled'} title="Ctrl+Y">Rehacer</button><button type="button" data-do="guardar">Guardar ahora</button></div>
      <p role="status" data-estado>${esc(estado)}</p>
      <h3>Agregar</h3><div class="fila"><button type="button" class="rojo" data-do="vista">+ Vista</button>${HERR.map(([k, t]) => `<button type="button" data-herr="${k}" aria-pressed="${herr === k}">${t}</button>`).join('')}</div>
      <p role="status" data-aviso>${herr ? `${AYUDA[herr]} Esc cancela.` : ''}</p>
      <h3>Elegido</h3>${panelSel(hoja)}
      ${ocultos.length ? `<h3>Oculto en esta hoja</h3><div class="fila">${ocultos.map(([k, t]) => `<button type="button" data-ver="${esc(k)}">Mostrar ${esc(String(t).slice(0, 30))}</button>`).join('')}</div>` : ''}
      ${perdidos.length ? `<p>${perdidos.length} cambio${perdidos.length === 1 ? '' : 's'} a mano ya no ${perdidos.length === 1 ? 'calza' : 'calzan'}: el modelo cambió y se ve lo nuevo.</p><div class="fila"><button type="button" data-do="perdidos">Olvidarlos</button></div>` : ''}
      <h3>Hojas</h3><ol>${ids.map((id, i) => { const f = P.h[id]?.oculta, n = esc(nombreHoja(id)); return `<li class="${f ? 'fuera' : ''}"><button type="button" class="ir" data-ir="${esc(id)}" aria-pressed="${id === hoja}" title="${n}">${i + 1}. ${n}</button><button type="button" data-sube="${esc(id)}" aria-label="Subir ${n}"${i ? '' : ' disabled'}>↑</button><button type="button" data-baja="${esc(id)}" aria-label="Bajar ${n}"${i < ids.length - 1 ? '' : ' disabled'}>↓</button><button type="button" data-fuera="${esc(id)}">${f ? 'Poner' : 'Sacar'}</button></li>`; }).join('')}</ol>
      <div class="fila"><button type="button" data-do="blanca">+ Hoja en blanco</button><button type="button" data-do="copiar">Duplicar esta hoja</button>${P.propias.some((p) => p.id === hoja) ? '<button type="button" data-do="borrar-hoja">Eliminar esta hoja</button>' : ''}<button type="button" data-do="imprimir-una">Imprimir solo esta hoja</button></div>
      <h3>Plantilla</h3><p>La lámina como se genera sola. Volver a ella no borra el modelo y se puede deshacer.</p><div class="fila"><button type="button" data-do="hoja-plantilla">Esta hoja</button><button type="button" data-do="todo-plantilla">Todas las hojas</button></div>`;
    panel.scrollTop = sube;
  }
  let tScroll = 0;
  w.addEventListener('scroll', () => { if (!activo || arr) return; clearTimeout(tScroll); tScroll = setTimeout(() => { if (!panel.contains(doc.activeElement) && hojaActual() !== ultima) pintarPanel(); }, 150); });
  const irA = (id) => info.get(id)?.sec.scrollIntoView({ block: 'center' });
  function moverHoja(id, d) { cambiar(() => { const o = enOrden(), i = o.indexOf(id), j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; P.orden = unirOrden(P.orden, o); }); }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (D.herr) { usar(herr === D.herr ? null : D.herr); return; }
    if (D.color) { cambiar(() => { valor(true).c = D.color; }); return; }
    if (D.ir) { sel = null; marcarSel(); if (!P.h[D.ir]?.oculta) irA(D.ir); pintarPanel(); return; }
    if (D.sube) { moverHoja(D.sube, -1); return; }
    if (D.baja) { moverHoja(D.baja, 1); return; }
    if (D.fuera) { if (sel?.hoja === D.fuera) sel = null; cambiar(() => { const h = H(D.fuera); if (h.oculta) delete h.oculta; else h.oculta = true; }); aplicar(D.fuera); ordenar(); pintarPanel(); return; }
    const hoja = hojaActual();
    if (D.ver) { const [t, k] = [D.ver[0], D.ver.slice(2)]; cambiar(() => { delete P.h[hoja][t][k].oculto; }); return; }
    const nuevaHoja = (p, h) => { sel = null; cambiar(() => { P.propias.push(p); P.h[p.id] = h; }, true); irA(p.id); pintarPanel(); };
    ({
      deshacer: () => volver(antes, despues), rehacer: () => volver(despues, antes), guardar: guardarYa, quitar,
      padre: () => elegir({ hoja: sel.hoja, tipo: 'bloque', b: info.get(sel.hoja).els.get(sel.k)[0].b }),
      plantilla: () => { const q = sel; cambiar(() => { const h = H(q.hoja); if (q.tipo === 'el') delete h.e[q.k]; else delete h.b[q.b]; }); marcarSel(); },
      vista: () => {
        const mu = hoja.match(/^(?:mueble|piezas|detalle|pistones)-(.+?)(?:-\d+)?$/)?.[1], de = [`muro:${hoja.slice(5)}`, mu, hoja.slice(7)].find((q) => [...salida.fuentes.muros, ...salida.fuentes.muebles].some((f) => f.id === q)) || 'todo';
        const v = { id: nuevoId('v'), x: 100, y: 60, tipo: 'iso', de }; if (!hoja) return;
        usar(null); sel = { hoja, tipo: 'bloque', b: v.id }; cambiar(() => { (H(hoja).vistas ||= []).push(v); Object.assign(v, lugarLibre(hoja, v)); }); marcarSel();
      },
      duplicar: () => { const v = { ...valor(), id: nuevoId('v') }; v.x += 8; v.y += 8; sel = { ...sel, b: v.id }; cambiar(() => { H(sel.hoja).vistas.push(v); }); marcarSel(); },
      perdidos: () => cambiar(() => { for (const k of Object.keys(P.h[hoja].e)) if (!info.get(hoja).els.has(k)) delete P.h[hoja].e[k]; }),
      blanca: () => nuevaHoja({ id: nuevoId('hoja'), ...(soloCubiertas ? { cub: true } : {}) }, {}),
      copiar: () => { // copia de la plantilla con los mismos cambios; sus vistas agregadas llevan id propio
        const id = nuevoId('hoja'), o = P.propias.find((p) => p.id === hoja), h = clon(P.h[hoja] || {}), por = {};
        for (const v of h.vistas || []) v.id = por[v.id] = nuevoId('v');
        for (const n of h.notas || []) { n.id = nuevoId('n'); n.b = por[n.b] || n.b; }
        h.e = { ...(h.e || {}), 'cajetin|titulo': { txt: `${nombreHoja(hoja)} (copia)` } };
        nuevaHoja({ id, ...(o ? { ...o, id } : { de: hoja }) }, h);
      },
      'borrar-hoja': () => { sel = null; cambiar(() => { P.propias = P.propias.filter((p) => p.id !== hoja); P.orden = P.orden.filter((x) => x !== hoja); delete P.h[hoja]; info.delete(hoja); }, true); },
      'imprimir-una': () => { const s = info.get(hoja)?.sec; if (!s) return; doc.body.classList.add('lam-solo'); s.classList.add('lam-esta'); w.print(); doc.body.classList.remove('lam-solo'); s.classList.remove('lam-esta'); },
      'hoja-plantilla': () => { sel = null; cambiar(() => { delete P.h[hoja]; }, true); marcarSel(); },
      'todo-plantilla': () => { sel = null; cambiar(() => { const ven = new Set(info.keys()); P.orden = P.orden.filter((x) => !ven.has(x)); P.propias = P.propias.filter((p) => !ven.has(p.id)); for (const k of ven) { delete P.h[k]; } }, true); marcarSel(); },
    })[D.do]?.();
  });
  panel.addEventListener('change', (e) => {
    const t = e.target, D = t.dataset; if (!sel) return;
    cambiar(() => {
      const v = valor(true), ex = vistasDe(sel.hoja).find((q) => q.id === sel.b);
      if (D.v) { const x = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(0, +t.value || 0) : D.v === 'esq' ? +t.value : t.value; v[D.v] = x; if (D.v === 'tipo') { delete v.e; if (DESDE[x] && v.pos == null) v.pos = 30; } if (D.v === 'de') delete v.e; if (x === '' || (x === false && D.v !== 'cubierta')) delete v[D.v]; }
      else if (D.escala !== undefined) { if (ex) v.e = +t.value; else { const s = 10 / geo(sel.hoja, sel.b).k / +t.value; if (Math.abs(s - 1) < 1e-3) delete v.s; else v.s = Math.round(s * 1e4) / 1e4; } }
      else if (D.pct !== undefined) { const s = Math.min(6, Math.max(.1, (+t.value || 100) / 100)); if (s === 1) delete v.s; else v.s = s; if (ex) asentar(v); }
      else if (D.sin) { const s = new Set(v.sin || []); if (t.checked) s.delete(D.sin); else s.add(D.sin); if (s.size) v.sin = [...s]; else delete v.sin; }
      else if (D.p === 'txt') { if (sel.tipo === 'el') { if (t.value === info.get(sel.hoja).els.get(sel.k)[0].txt) delete v.txt; else v.txt = t.value; } else if (t.value) v.txt = t.value; else if (v.t === 'texto') v.txt = ' '; else delete v.txt; }
      else if (D.p === 'eje') v.eje = t.value;
      else if (D.p) v[D.p] = Math.min(20, Math.max(.1, +t.value || 1));
    });
    marcarSel();
  });
  // el texto se ve mientras se escribe
  panel.addEventListener('input', (e) => { if (e.target.dataset.p !== 'txt' || !sel) return; const g = nodoSel(), t = g?.tagName === 'text' ? g : g?.querySelector('text'); if (t && !e.target.value.includes('\n')) t.textContent = e.target.value; });

  montar();
  return { montar: () => { dibujadas.clear(); montar(); pintarPanel(); } };
}
