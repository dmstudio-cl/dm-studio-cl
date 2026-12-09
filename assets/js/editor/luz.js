// Sección «Luz y sombra» del panel izquierdo: la lámina de cada proyecto (dueño, 2026-12-08). Lo que se mueve aquí se
// guarda en modelo.espacio.lamina y viaja al publicar; sin tocarlo, el proyecto usa los valores de partida.
import { LAMINA, PARTIDA, PERILLAS, usarLamina } from '../css3d/lamina.js';

export function iniciarLuz({ modelo, cambiar, muros, ponerMuroLuz }) {
  const caja = document.getElementById('luz');
  if (!caja) return () => {};
  caja.innerHTML = `<label class="ed-campo ancho2">La luz entra por<select class="ed-input" data-muro></select></label>
    ${PERILLAS.map(([k, nombre, ayuda, min, max, paso]) => `<label class="ed-perilla"><span><b>${nombre}</b><output data-v="${k}"></output></span><small>${ayuda}</small>
      <input data-lam="${k}" ${min === undefined ? 'type="color"' : `type="range" min="${min}" max="${max}" step="${paso}"`}></label>`).join('')}
    <button type="button" data-partida>Volver a la luz de partida</button>`;
  const sel = caja.querySelector('[data-muro]');
  const valor = (el) => (el.type === 'color' ? el.value : +el.value);
  // solo se guarda lo distinto de la partida; queda {} (y no se borra) para que al publicar reemplace lo anterior
  const propios = () => Object.fromEntries(PERILLAS.map(([k]) => [k, LAMINA[k]]).filter(([k, v]) => v !== PARTIDA[k]));

  caja.addEventListener('input', (e) => { // en vivo, mientras se arrastra
    const k = e.target.dataset.lam; if (!k) return;
    usarLamina({ ...propios(), [k]: valor(e.target) });
    caja.querySelector(`[data-v="${k}"]`).textContent = e.target.type === 'color' ? '' : LAMINA[k];
  });
  caja.addEventListener('change', (e) => { // al soltar queda en el proyecto (y se puede deshacer)
    e.stopPropagation();
    if (e.target === sel) { const i = sel.value === '' ? null : +sel.value; cambiar((d) => { if (d.espacio) ponerMuroLuz(d.espacio, i); }); return; }
    if (!e.target.dataset.lam) return;
    const v = propios();
    cambiar((d) => { (d.espacio ||= {}).lamina = v; });
  });
  caja.querySelector('[data-partida]').addEventListener('click', () => cambiar((d) => { if (d.espacio?.lamina) d.espacio.lamina = {}; }));

  return function pintar() { // al dibujar: la sección muestra lo que tiene el proyecto abierto
    const ws = modelo().espacio ? muros().filter((w) => !w.oculto) : [];
    sel.replaceChildren(new Option('Luz de partida (sin muro)', ''), ...ws.map((w) => new Option(w.etiqueta || `Muro ${w.i + 1}`, w.i)));
    sel.value = ws.find((w) => w.sol)?.i ?? '';
    for (const el of caja.querySelectorAll('[data-lam]')) {
      el.value = LAMINA[el.dataset.lam];
      caja.querySelector(`[data-v="${el.dataset.lam}"]`).textContent = el.type === 'color' ? '' : LAMINA[el.dataset.lam];
    }
  };
}
