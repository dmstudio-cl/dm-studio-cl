// Cubo de vistas sobre el dibujo (dueño, 2026-12-10): un cubo que gira con la cámara. Tocar una cara lleva a esa vista
// (Frente y arriba = los planos a escala Frente y Planta; los lados y atrás = el 3D mirando desde ahí) y arrastrarlo
// gira el 3D. Debajo van los botones de siempre (data-vista y «Solo mueble»), para quien prefiere leer.
const CARAS = [['frente', 'Frente'], ['atras', 'Atrás'], ['der', 'Der.'], ['izq', 'Izq.'], ['arriba', 'Planta'], ['abajo', 'Abajo']];
const PLANO = { frente: 'frente', arriba: 'planta', abajo: 'inferior' };
const GIRO = { atras: 180, der: -90, izq: 90 };

export function crearCubo(caja, { st, vista, setVista }) {
  const cubo = document.createElement('div');
  cubo.className = 'ed-cubo'; cubo.setAttribute('role', 'group'); cubo.setAttribute('aria-label', 'Cubo de vistas');
  cubo.innerHTML = `<div class="ed-cubo-caja">${CARAS.map(([c, n]) => `<button type="button" data-cara="${c}" title="${PLANO[c] ? `Vista ${n}` : `Mirar el 3D desde ${n === 'Atrás' ? 'atrás' : n === 'Der.' ? 'la derecha' : 'la izquierda'}`}">${n}</button>`).join('')}</div>`;
  caja.prepend(cubo);
  const dado = cubo.firstElementChild;
  const pintar = () => { const [x, y] = st.angles; dado.style.transform = `translateZ(-32px) rotateX(${x}deg) rotateY(${y}deg)`; };
  st.onApply(pintar); pintar();

  const ir = (cara) => {
    if (PLANO[cara]) { setVista(PLANO[cara]); return; }
    if (vista() !== '3d') setVista('3d');
    const [, ry] = st.angles, d = ((((GIRO[cara] - ry) % 360) + 540) % 360) - 180; // por el camino corto
    st.view(-12, ry + d);
  };
  let toque = null;
  cubo.addEventListener('pointerdown', (e) => {
    const [x, y] = st.angles;
    toque = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y, cara: e.target.closest('[data-cara]')?.dataset.cara, giro: false };
    cubo.setPointerCapture(e.pointerId);
  });
  cubo.addEventListener('pointermove', (e) => {
    if (!toque || e.pointerId !== toque.id) return;
    const dx = e.clientX - toque.px, dy = e.clientY - toque.py;
    if (!toque.giro) {
      if (Math.hypot(dx, dy) < 5) return;
      toque.giro = true;
      if (vista() !== '3d') { setVista('3d'); [toque.x, toque.y] = [-30, -34]; }
    }
    st.view(Math.max(-70, Math.min(8, toque.x - dy * .5)), toque.y + dx * .9);
  });
  const soltar = (e) => {
    if (!toque || e.pointerId !== toque.id) return;
    const t = toque; toque = null;
    if (e.type === 'pointerup' && !t.giro && t.cara) ir(t.cara);
  };
  cubo.addEventListener('pointerup', soltar);
  cubo.addEventListener('pointercancel', soltar);
  cubo.addEventListener('click', (e) => { const c = e.target.closest('[data-cara]'); if (c && !e.detail) ir(c.dataset.cara); }); // teclado
  return cubo;
}
