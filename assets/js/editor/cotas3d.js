// Cotas sobre una placa en el 3D (dueño, 2026-11-28): al tocar una trasera o una placa agregada se ven su ancho, su alto
// y la distancia que se le quitó por cada lado. Se toca un número y se escribe. Se dibujan encima de la escena y siguen
// la cámara. m.recortes[clave] = { izq, der, sup, inf, frente, atras } en cm (0 = medida completa).
import { BORDES_CARA } from './modelo.js';

const cm = (v) => `${Math.round(v * 10) / 10}`.replace('.', ',');
const FLECHA = { izq: '↔', der: '↔', sup: '↕', inf: '↕', frente: '⤢', atras: '⤢' };
export const NOMBRE_LADO_COTA = { izq: 'lado izquierdo', der: 'lado derecho', sup: 'arriba', inf: 'abajo', frente: 'adelante', atras: 'atrás' };
// Al escribir el ancho o el alto, se achica (o crece) desde este lado; el opuesto queda donde está
const LADO_LIBRE = (lados) => (lados.includes('der') ? 'der' : lados.includes('inf') ? 'inf' : 'frente');

// leer() → { m, k, ref } de la placa elegida (o null); escribir(m, k, lado, cm)
export function iniciarCotas3d({ st, lienzo, leer, escribir, secciones }) {
  const capa = document.createElement('div'); capa.className = 'ed-cotas3d'; lienzo.append(capa);
  let escribiendo = false;
  function pintar() {
    if (escribiendo) return;
    capa.textContent = '';
    const s = leer(); if (!s) { pintarSecciones(); return; }
    // la cara grande de la placa que mira a la cámara
    let cara = null, q = null, area = 0;
    for (const f of st.rig.querySelectorAll(`.c3-f[data-ref="${s.ref}"]`)) {
      const w = parseFloat(f.style.width) || 0, h = parseFloat(f.style.height) || 0;
      if (Math.min(w, h) < 1.9) continue; // cantos
      const p = st.quad(f), giro = (p[1].x - p[0].x) * (p[3].y - p[0].y) - (p[1].y - p[0].y) * (p[3].x - p[0].x);
      if (giro > 0 && w * h > area) { cara = f; q = p; area = w * h; }
    }
    if (!cara) return;
    const base = lienzo.getBoundingClientRect(), esc = st.el.getBoundingClientRect(), dx = esc.left - base.left, dy = esc.top - base.top;
    const bordes = BORDES_CARA[cara.dataset.cara], W = parseFloat(cara.style.width), H = parseFloat(cara.style.height);
    const medio = (a, b) => ({ x: (q[a].x + q[b].x) / 2, y: (q[a].y + q[b].y) / 2 });
    const centro = medio(0, 2), rec = s.m.recortes?.[s.k] || {};
    const poner = (p, texto, titulo, valor, lado, clase = '') => cota({ x: p.x + dx, y: p.y + dy }, texto, titulo, valor, (v) => escribir(s.m, s.k, lado, v, valor), clase);
    // distancia quitada por cada lado, justo afuera del borde
    [[0, 3, bordes[0]], [1, 2, bordes[1]], [0, 1, bordes[2]], [3, 2, bordes[3]]].forEach(([a, b, lado]) => {
      const p = medio(a, b), vx = p.x - centro.x, vy = p.y - centro.y, n = Math.hypot(vx, vy) || 1, v = +rec[lado] || 0;
      poner({ x: p.x + vx / n * 20, y: p.y + vy / n * 20 }, `${FLECHA[lado]} ${v < 0 ? '−' : ''}${cm(Math.abs(v))}`, `Espacio ${NOMBRE_LADO_COTA[lado]} (cm)`, v, lado, v ? 'con' : '');
    });
    // medida de la placa (ancho × alto), al centro
    const la = LADO_LIBRE(bordes.slice(0, 2)), lh = LADO_LIBRE(bordes.slice(2));
    poner({ x: centro.x, y: centro.y - 16 }, `ancho ${cm(W)}`, `Ancho de la placa (cm): cambia desde ${NOMBRE_LADO_COTA[la]}`, W, `ancho:${la}`, 'medida');
    poner({ x: centro.x, y: centro.y + 16 }, `alto ${cm(H)}`, `Alto de la placa (cm): cambia desde ${NOMBRE_LADO_COTA[lh]}`, H, `alto:${lh}`, 'medida');
  }
  // Un número sobre la escena: al tocarlo se escribe la medida
  function cota(p, texto, titulo, valor, aplicar, clase = '') {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.title = titulo; if (clase) b.className = clase;
    b.style.left = `${p.x}px`; b.style.top = `${p.y}px`;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation(); escribiendo = true;
      const i = document.createElement('input'); i.type = 'number'; i.step = '0.1'; i.value = Math.round(valor * 10) / 10; i.style.cssText = b.style.cssText; i.setAttribute('aria-label', titulo);
      let hecho = false;
      const fin = (ok) => { if (hecho) return; hecho = true; escribiendo = false; const v = parseFloat(i.value.replace(',', '.')); i.remove(); if (ok && isFinite(v) && Math.abs(v - valor) > .01) aplicar(v); else pintar(); }; // el editor valida el rango (la trasera de melamina admite negativo abajo)
      i.addEventListener('keydown', (k) => { k.stopPropagation(); if (k.key === 'Enter') fin(true); if (k.key === 'Escape') fin(false); });
      i.addEventListener('pointerdown', (k) => k.stopPropagation());
      i.addEventListener('blur', () => fin(true));
      b.replaceWith(i); i.focus(); i.select();
    });
    capa.append(b);
  }
  // Cotas de las secciones del mueble aislado (alto de cada fila y ancho de la columna), solo si se ve su frente
  function pintarSecciones() {
    const lista = secciones?.(); if (!lista) return;
    const base = lienzo.getBoundingClientRect(), esc = st.el.getBoundingClientRect(), dx = esc.left - base.left, dy = esc.top - base.top;
    const px = (q) => st.punto(q.x, q.y, q.z);
    for (const c of lista) {
      const [tl, tr, bl] = c.cara.map(px);
      if ((tr.x - tl.x) * (bl.y - tl.y) - (tr.y - tl.y) * (bl.x - tl.x) <= 0) continue; // de espaldas
      const p = px(c.en);
      cota({ x: p.x + dx, y: p.y + dy }, c.texto, c.titulo, c.valor, c.escribir, c.elegida ? 'medida' : '');
    }
  }
  st.onApply(pintar);
  return { pintar };
}
