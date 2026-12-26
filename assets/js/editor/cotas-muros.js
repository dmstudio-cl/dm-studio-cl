// Cotas de los muros por tramos (dueño, 2026-12-21): en el 3D, por fuera y a ras de piso, cuánto mide cada paño de muro
// entre puertas, ventanas y vanos (y el largo total más afuera), como en una axonométrica de arquitectura. Se toca un
// número y se escribe la medida. Se dibujan encima de la escena, siguen la cámara y la letra no cambia con el zoom.
import { muros, tramosMuro, ejeMuro, desfasesDe } from './modelo.js';

const NS = 'http://www.w3.org/2000/svg';
const cm = (v) => `${Math.round(v * 10) / 10}`.replace('.', ',');
const LEJOS = 30, TOTAL = 75; // cm desde la cara de afuera del muro: cadena de tramos y largo total
const LETRA = 6; // ancho de cada letra en pantalla (px), con la letra de 10 px de editor.css

// leer() → espacio a acotar, o null para no dibujar nada; escribir(muro, paño | null = largo total, cm)
export function iniciarCotasMuros({ st, lienzo, leer, escribir }) {
  const capa = document.createElementNS(NS, 'svg'); capa.setAttribute('class', 'ed-cotas-muros'); lienzo.append(capa);
  const el = (tag, attrs, texto) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (texto != null) n.textContent = texto; capa.append(n); return n; };
  let escribiendo = null; // campo abierto sobre una cota
  function editar(n, valor, i, j) {
    escribiendo?.remove();
    const inp = document.createElement('input'), r = n.getBoundingClientRect(), L = lienzo.getBoundingClientRect();
    inp.className = 'ed-cota-input'; inp.value = cm(valor); inp.setAttribute('aria-label', 'Medida en cm');
    inp.style.left = `${r.left - L.left + r.width / 2}px`; inp.style.top = `${r.top - L.top + r.height / 2}px`;
    let hecho = false;
    const fin = (ok) => { if (hecho) return; hecho = true; const v = parseFloat(inp.value.replace(',', '.')); inp.remove(); escribiendo = null; if (ok && isFinite(v) && Math.abs(v - valor) > .01) escribir(i, j, v); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fin(true); } if (e.key === 'Escape') fin(false); });
    inp.addEventListener('pointerdown', (e) => e.stopPropagation());
    inp.addEventListener('blur', () => fin(true));
    escribiendo = inp; lienzo.append(inp); inp.focus(); inp.select();
  }
  // Cada número va fijo sobre el medio de su cota, en letra chica. Si ahí no cabe (vista alejada) o se montaría con otro,
  // no se escribe: aparece al acercar. Primero el largo total y después los paños más largos.
  function rotular(etiquetas) {
    const puestos = []; // puntos a lo largo de cada número ya puesto
    for (const q of etiquetas.sort((a, b) => (b.clase === 'total') - (a.clase === 'total') || b.largo - a.largo)) {
      const enPantalla = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y);
      const texto = [q.texto, cm(q.largo)].find((x) => x.length * LETRA * .75 <= enPantalla); // sin espacio para el nombre, solo el número
      if (!texto) continue;
      let ang = Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x);
      if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      let nx = -Math.sin(ang), ny = Math.cos(ang); // perpendicular a la cota, hacia afuera del muro
      if (nx * (q.hacia.x - q.medio.x) + ny * (q.hacia.y - q.medio.y) < 0) { nx = -nx; ny = -ny; }
      const c = { x: q.medio.x + nx * 8, y: q.medio.y + ny * 8 }, ux = Math.cos(ang), uy = Math.sin(ang), mitad = texto.length * LETRA / 2, pts = [];
      for (let s = -mitad; s <= mitad; s += 5) pts.push({ x: c.x + ux * s, y: c.y + uy * s });
      if (pts.some((p) => puestos.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < 10))) continue;
      puestos.push(...pts);
      const t = el('text', { x: c.x, y: c.y, class: q.clase, 'text-anchor': 'middle', 'dominant-baseline': 'middle', transform: `rotate(${(ang * 180 / Math.PI).toFixed(1)} ${c.x} ${c.y})` }, texto);
      t.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); }); // no gira la vista ni elige el muro
      t.addEventListener('click', (e) => { e.stopPropagation(); editar(t, q.largo, q.muro, q.pano); });
    }
  }
  function pintar() {
    capa.textContent = '';
    const esp = leer(); if (!esp) return;
    const base = lienzo.getBoundingClientRect(), esc = st.el.getBoundingClientRect(), dx = esc.left - base.left, dy = esc.top - base.top, etiquetas = [];
    for (const w of muros(esp)) {
      if (w.oculto) continue; // muro eliminado: no hay qué medir
      const tramos = tramosMuro(w), L = w.largo;
      // punto a "d" cm del extremo izquierdo del muro (mirado desde adentro) y "f" cm hacia afuera de su cara interior
      const E = ejeMuro(w);
      const p = (d, f) => { const q = st.punto(E.O[0] + E.u[0] * d - w.n[0] * f, 0, E.O[1] + E.u[1] * d - w.n[1] * f); return { x: q.x + dx, y: q.y + dy }; };
      const cadena = (lista, f, clase) => {
        for (const [j, t] of lista.entries()) {
          const a = p(t.d0, f), b = p(t.d1, f), m = (t.d0 + t.d1) / 2;
          el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: clase });
          for (const d of [t.d0, t.d1]) { const i = p(d, w.espesor + 3), o = p(d, f + 6), c = p(d, f); el('line', { x1: i.x, y1: i.y, x2: o.x, y2: o.y, class: 'guia' }); el('circle', { cx: c.x, cy: c.y, r: 2.2 }); }
          etiquetas.push({ a, b, medio: p(m, f), hacia: p(m, f + 100), clase, largo: t.d1 - t.d0, muro: w.i, pano: clase === 'total' ? null : j,
            texto: `${cm(t.d1 - t.d0)}${t.vano ? ` ${t.vano}` : ''}` });
        }
      };
      // cota del retranque (dueño, 2026-12-25): del plano del muro (el del vecino) a su cara interior desfasada, a ras de piso
      for (const f of desfasesDe(w)) {
        const dm = f.desde + (f.hasta - f.desde) * .3, a = p(dm, 0), b = p(dm, f.cm);
        el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'desfase' }); el('circle', { cx: a.x, cy: a.y, r: 2.2 }); el('circle', { cx: b.x, cy: b.y, r: 2.2 });
        etiquetas.push({ a, b, medio: p(dm, f.cm / 2), hacia: p(dm, -100), clase: 'desfase', largo: f.cm, muro: w.i, pano: `f${f.k}`, texto: cm(f.cm) });
      }
      if (tramos.length > 1) cadena(tramos, w.espesor + LEJOS, 'tramo');
      cadena([{ d0: 0, d1: L }], w.espesor + (tramos.length > 1 ? TOTAL : LEJOS), 'total');
    }
    rotular(etiquetas);
  }
  st.onApply(pintar);
  return { pintar };
}
