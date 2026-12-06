// Panel deslizable del portal en el celular (dueño, 2026-12-06): el modelo ocupa la pantalla y las opciones
// van en una hoja que se sube con el dedo. Tres posiciones: baja (solo total y aprobar), media y alta.
// En escritorio (más de 900 px) no hace nada: el panel sigue a la derecha como siempre.
const MQ = window.matchMedia('(max-width: 900px)');

export function iniciarPanelMovil() {
  const app = document.getElementById('papp'), side = app?.querySelector('.papp-side'), grip = document.getElementById('psheetgrip');
  if (!app || !side || !grip) return;
  let estado = 'baja', arrastre = null; // parte abajo: se ve el modelo completo; las opciones suben con el dedo

  // alturas de cada posición, en px del contenedor
  const alturas = () => {
    const H = app.clientHeight, pie = side.querySelector('.pactions')?.offsetHeight || 80;
    const baja = Math.round(grip.offsetHeight + pie + 4);
    return { baja, medio: Math.max(baja + 60, Math.round(H * 0.56)), alto: Math.max(baja + 120, H - 64) };
  };
  const poner = (px, vivo) => {
    app.style.setProperty('--sheet', `${px}px`);
    if (!vivo) { // el visor se ajusta solo al soltar, para no recalcular el 3D mientras se arrastra
      const a = alturas();
      app.style.setProperty('--stage-b', `${Math.min(px, a.medio)}px`);
    }
  };
  const ir = (nombre) => {
    estado = nombre; side.dataset.hoja = nombre;
    poner(alturas()[nombre], false);
    grip.setAttribute('aria-expanded', String(nombre !== 'baja'));
    grip.setAttribute('aria-label', nombre === 'baja' ? 'Subir el panel' : nombre === 'medio' ? 'Subir más el panel' : 'Bajar el panel');
  };
  const aplicar = () => {
    if (!MQ.matches) { app.style.removeProperty('--sheet'); app.style.removeProperty('--stage-b'); delete side.dataset.hoja; return; }
    ir(estado);
  };

  grip.addEventListener('pointerdown', (e) => {
    if (!MQ.matches) return;
    grip.setPointerCapture(e.pointerId);
    arrastre = { y: e.clientY, h: side.getBoundingClientRect().height, t: Date.now(), mov: false };
    side.classList.add('arrastrando');
  });
  grip.addEventListener('pointermove', (e) => {
    if (!arrastre) return;
    const dy = arrastre.y - e.clientY; if (Math.abs(dy) > 4) arrastre.mov = true;
    const a = alturas();
    poner(Math.min(a.alto, Math.max(a.baja, arrastre.h + dy)), true);
  });
  const soltar = (e) => {
    if (!arrastre) return;
    const { mov, h } = arrastre; arrastre = null; side.classList.remove('arrastrando');
    const a = alturas();
    if (!mov) { ir(estado === 'baja' ? 'medio' : estado === 'medio' ? 'alto' : 'baja'); return; } // un toque: recorre baja → media → alta → baja
    const actual = side.getBoundingClientRect().height, sube = actual > h;
    // se queda en la posición más cercana; con un arrastre corto sigue la dirección del dedo
    const orden = ['baja', 'medio', 'alto'];
    let mejor = orden.reduce((m, k) => Math.abs(a[k] - actual) < Math.abs(a[m] - actual) ? k : m, 'baja');
    if (mejor === estado && Math.abs(actual - h) > 24) mejor = orden[Math.min(2, Math.max(0, orden.indexOf(estado) + (sube ? 1 : -1)))];
    ir(mejor);
  };
  grip.addEventListener('pointerup', soltar);
  grip.addEventListener('pointercancel', soltar);
  grip.addEventListener('keydown', (e) => { // teclado: flechas arriba y abajo
    const orden = ['baja', 'medio', 'alto'], i = orden.indexOf(estado);
    if (e.key === 'ArrowUp') { e.preventDefault(); ir(orden[Math.min(2, i + 1)]); }
    if (e.key === 'ArrowDown') { e.preventDefault(); ir(orden[Math.max(0, i - 1)]); }
  });

  // al elegir una pestaña o tocar un mueble, el panel sube a la mitad si estaba abajo
  window.addEventListener('panel-medio', () => { if (MQ.matches && estado === 'baja') ir('medio'); });
  MQ.addEventListener('change', aplicar);
  window.addEventListener('resize', () => { if (MQ.matches && !arrastre) ir(estado); });
  const medir = new ResizeObserver(() => { if (MQ.matches && !arrastre) poner(alturas()[estado], false); });
  medir.observe(side.querySelector('.pactions') || side); medir.observe(app); // cambia el pie o la cabecera: se recalculan las alturas
  aplicar();
}
