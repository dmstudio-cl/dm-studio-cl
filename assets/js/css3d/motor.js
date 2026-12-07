// Elige quién dibuja el 3D del portal y del editor (dueño, 2026-12-07): Three.js si el equipo tiene aceleración
// gráfica; si no, el CSS 3D de siempre. En la dirección, «?motor=css» o «?motor=three» fuerza uno (para comparar).

import { createStage } from './engine.js';

function puedeThree() {
  try {
    const pedido = new URLSearchParams(location.search).get('motor');
    if (pedido === 'css') return false;
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: pedido !== 'three' });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

let pintor = null;
if (puedeThree()) {
  try { pintor = (await import('./pintor.js')).pintar; } catch (e) { console.warn('3D: se usa el motor CSS', e); }
}

export function crearEscenario(el, opciones) {
  const st = createStage(el, opciones);
  try { pintor?.(st); } catch (e) { console.warn('3D: se usa el motor CSS', e); el.classList.remove('c3-pintado'); }
  return st;
}
