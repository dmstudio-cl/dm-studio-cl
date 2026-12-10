// Ancho del panel derecho en la vista del estudio (dueño, 2026-12-10): se arrastra su borde izquierdo, como en el editor.
// Doble clic vuelve al ancho de partida; con el borde enfocado, las flechas lo cambian. En celular manda la hoja de abajo.
const CLAVE = 'dm-estudio-panel', PARTIDA = 380, MIN = 340;

export function iniciarAnchoPanel(papp) {
  const lado = papp?.querySelector('.papp-side'); if (!lado || papp.querySelector('#panchogrip')) return;
  const maximo = () => Math.max(MIN, Math.min(900, Math.round(innerWidth * .65)));
  let ancho = PARTIDA; try { ancho = +localStorage.getItem(CLAVE) || PARTIDA; } catch {}
  const grip = document.createElement('div');
  grip.id = 'panchogrip'; grip.className = 'pancho-grip'; grip.tabIndex = 0;
  grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'vertical'); grip.setAttribute('aria-label', 'Ancho del panel');
  grip.title = 'Arrastra para agrandar o achicar el panel · doble clic: ancho normal';
  lado.before(grip);
  const poner = (v, guardar = true) => {
    ancho = Math.round(Math.max(MIN, Math.min(maximo(), v)));
    papp.style.setProperty('--panel-w', `${ancho}px`);
    grip.setAttribute('aria-valuenow', ancho); grip.setAttribute('aria-valuemin', MIN); grip.setAttribute('aria-valuemax', maximo());
    if (guardar) { try { localStorage.setItem(CLAVE, ancho); } catch {} }
  };
  poner(ancho, false);
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('arrastrando');
    const mover = (ev) => poner(papp.getBoundingClientRect().right - ev.clientX);
    const soltar = () => { grip.classList.remove('arrastrando'); grip.removeEventListener('pointermove', mover); };
    grip.addEventListener('pointermove', mover);
    grip.addEventListener('lostpointercapture', soltar, { once: true });
  });
  grip.addEventListener('dblclick', () => poner(PARTIDA));
  grip.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); poner(ancho + (e.key === 'ArrowLeft' ? 40 : -40));
  });
  addEventListener('resize', () => poner(ancho, false)); // ventana más chica: el panel no se come el modelo
}
