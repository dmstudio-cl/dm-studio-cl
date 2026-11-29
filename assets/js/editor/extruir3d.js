// Flechas de extrusión sobre el 3D (dueño, 2026-11-29, como en Shapr3D): cada una va sobre una cara de lo elegido. Se
// arrastra y la pieza crece o se achica por ese lado, o se toca y se escriben los cm. Se dibujan encima de la escena y
// siguen la cámara. Qué flechas hay y qué cambia cada una está en manejadores.js.
const SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IMAN = .5; // paso al arrastrar (cm); con Alt, 1 mm

// leer() → manejadores · aPantalla([x, y, z]) → [px, py] · mover(h, valor, antes) · soltar(h, antes) · foto() → estado
export function iniciarExtrusion({ st, lienzo, aPantalla, leer, foto, mover, soltar }) {
  const capa = document.createElement('div'); capa.className = 'ed-flechas'; lienzo.append(capa);
  let arrastre = null, escribiendo = false;
  const proyectar = (h) => { // posición en pantalla y cuántos px mide un cm a lo largo de la flecha
    const p = aPantalla(h.c), q = aPantalla(h.c.map((v, i) => v + h.n[i] * 10));
    const ref = Math.max(...[0, 1, 2].map((e) => { const r = aPantalla(h.c.map((v, i) => v + (i === e ? 10 : 0))); return Math.hypot(r[0] - p[0], r[1] - p[1]); }));
    const vx = (q[0] - p[0]) / 10, vy = (q[1] - p[1]) / 10, largo = Math.hypot(vx, vy) * 10;
    return { p, vx, vy, deFrente: largo < ref * .28 }; // apunta hacia la cámara: no se puede arrastrar con precisión
  };
  function pintar() {
    if (escribiendo) return;
    capa.textContent = '';
    const base = lienzo.getBoundingClientRect(), puestas = [], lista = leer(), cotas = lista.filter((h) => h.desde);
    if (cotas.length) { // línea de cota entre el borde del mueble y el canto de la pieza, con sus topes
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); capa.append(svg);
      const linea = (x1, y1, x2, y2) => { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); svg.append(l); };
      for (const h of cotas) {
        const p = aPantalla(h.desde), q = aPantalla(h.c), x1 = p[0] - base.left, y1 = p[1] - base.top, x2 = q[0] - base.left, y2 = q[1] - base.top, n = Math.hypot(x2 - x1, y2 - y1);
        if (n < 3) continue;
        const tx = -(y2 - y1) / n * 6, ty = (x2 - x1) / n * 6;
        linea(x1, y1, x2, y2); linea(x1 - tx, y1 - ty, x1 + tx, y1 + ty); linea(x2 - tx, y2 - ty, x2 + tx, y2 + ty);
      }
    }
    for (const h of lista) {
      const g = proyectar(h); if (g.deFrente && arrastre?.h.id !== h.id) continue;
      const n = Math.hypot(g.vx, g.vy) || 1, ux = g.vx / n, uy = g.vy / n;
      const fuera = h.soloFlecha ? 58 : 24; // en traseras y placas, más afuera: no tapa la cota de ese borde
      let x = g.p[0] - base.left + ux * fuera, y = g.p[1] - base.top + uy * fuera;
      for (let i = 0; i < 6 && puestas.some((o) => Math.hypot(o[0] - x, o[1] - y) < 34); i++) { x += ux * 30; y += uy * 30; } // que no se encimen
      puestas.push([x, y]);
      const b = document.createElement('button'); b.type = 'button'; b.title = `${h.titulo}: arrastra la flecha o tócala para escribir`;
      b.setAttribute('aria-label', b.title); b.style.left = `${x}px`; b.style.top = `${y}px`; b.dataset.id = h.id;
      b.innerHTML = `<i style="transform: rotate(${Math.atan2(uy, ux) * 180 / Math.PI}deg)">${SVG}</i>${h.soloFlecha ? '' : '<span></span>'}`;
      if (!h.soloFlecha) b.querySelector('span').textContent = h.texto;
      if (arrastre?.h.id === h.id) b.className = 'activa';
      b.addEventListener('pointerdown', (e) => { if (e.button === 0) empezar(e, h, b); });
      b.addEventListener('pointerup', (e) => e.stopPropagation());
      b.addEventListener('wheel', (e) => e.stopPropagation());
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); escribir(h, b); } });
      capa.append(b);
    }
  }
  function empezar(e, h, b) {
    e.stopPropagation(); e.preventDefault();
    const g = proyectar(h);
    arrastre = { h, b, x: e.clientX, y: e.clientY, vx: g.vx, vy: g.vy, antes: foto(), movido: false, ultimo: h.valor };
    // en captura: al soltar, el puntero está sobre la flecha redibujada, que no deja pasar el evento
    window.addEventListener('pointermove', alMover); window.addEventListener('pointerup', alSoltar, true); window.addEventListener('pointercancel', alSoltar, true);
  }
  function alMover(e) {
    const a = arrastre; if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.movido && Math.hypot(dx, dy) < 5) return;
    a.movido = true;
    const cm = (dx * a.vx + dy * a.vy) / (a.vx * a.vx + a.vy * a.vy || 1), paso = e.altKey ? .1 : IMAN;
    const v = Math.round((a.h.valor + a.h.signo * cm) / paso) * paso, valor = Math.round(v * 10) / 10;
    if (valor === a.ultimo) return;
    a.ultimo = valor; mover(a.h, valor, a.antes);
  }
  function alSoltar(e) {
    window.removeEventListener('pointermove', alMover); window.removeEventListener('pointerup', alSoltar, true); window.removeEventListener('pointercancel', alSoltar, true);
    const a = arrastre; arrastre = null; if (!a) return;
    if (a.movido) soltar(a.h, a.antes);
    else if (e.type === 'pointerup') escribir(a.h, capa.querySelector(`[data-id="${a.h.id}"]`) || a.b);
  }
  function escribir(h, b) {
    escribiendo = true;
    const i = document.createElement('input'); i.type = 'number'; i.step = '0.1'; i.value = h.valor; i.style.cssText = b.style.cssText; i.setAttribute('aria-label', h.titulo); i.title = h.titulo;
    let hecho = false;
    const fin = (ok) => {
      if (hecho) return; hecho = true; escribiendo = false;
      const v = parseFloat(String(i.value).replace(',', '.')); i.remove();
      if (ok && isFinite(v) && Math.abs(v - h.valor) > .01) { const antes = foto(); mover(h, v, antes); soltar(h, antes); } else pintar();
    };
    i.addEventListener('keydown', (k) => { k.stopPropagation(); if (k.key === 'Enter') fin(true); if (k.key === 'Escape') fin(false); });
    for (const ev of ['pointerdown', 'pointerup', 'wheel']) i.addEventListener(ev, (k) => k.stopPropagation());
    i.addEventListener('blur', () => fin(true));
    b.replaceWith(i); i.focus(); i.select();
  }
  st.onApply(pintar);
  return { pintar };
}
