// Cargador del portal (dueño, 2026-12-06): apenas el cliente pone su clave se muestra el logo de DM Studio llenándose de rojo
// y, por detrás, se carga el proyecto y se arma el modelo 3D. Sirve igual en PC y celular.
// Uso: mostrar() al empezar · avanzar(pct) en cada hito · terminar() cuando el modelo está listo · cancelar() si algo falla.
const MIN_VISIBLE = 1100; // ms: aunque todo cargue rápido, el logo se alcanza a ver completo
let el = null, t0 = 0, meta = 0, visto = 0, raf = 0, fin = false;

function pintar(p) {
  const d = `${p.toFixed(2)} 100`;
  el.querySelector('.cgp-relleno')?.setAttribute('stroke-dasharray', d);
  el.querySelector('.cgp-pct').textContent = `${String(Math.round(p)).padStart(3, '0')}%`;
}

function cuadro() {
  // si no llega un hito nuevo, la meta sube despacio hasta 92 % para que no parezca detenido
  if (!fin && meta < 92) meta = Math.min(92, meta + 0.06);
  const tope = fin ? 100 : Math.max(0, (performance.now() - t0) / MIN_VISIBLE * 100); // no corre más rápido que el tiempo mínimo
  const obj = Math.min(meta, tope, 100);
  visto += (obj - visto) * 0.12;
  if (obj - visto < 0.05) visto = obj;
  pintar(visto);
  if (fin && visto >= 100) { cerrar(); return; }
  raf = requestAnimationFrame(cuadro);
}

function cerrar() {
  cancelAnimationFrame(raf);
  const nodo = el; el = null;
  nodo.classList.add('sale');
  document.documentElement.classList.remove('cgp-activo');
  setTimeout(() => { nodo.hidden = true; nodo.classList.remove('sale'); }, 600);
}

export function mostrar() {
  if (el) return;                                  // ya está a la vista (entrada automática + envío del formulario)
  const nodo = document.getElementById('cgp'); if (!nodo) return;
  el = nodo; t0 = performance.now(); meta = 6; visto = 0; fin = false;
  el.classList.remove('sale'); el.hidden = false;
  document.documentElement.classList.add('cgp-activo');
  pintar(0);
  raf = requestAnimationFrame(cuadro);
}
export function avanzar(p) { if (el && p > meta) meta = Math.min(p, 99); }
export function terminar() {
  if (!el) return;
  fin = true; meta = 100;
  // respaldo: si el navegador frena las animaciones (pestaña en segundo plano, equipo lento), igual se cierra
  const falta = Math.max(0, MIN_VISIBLE - (performance.now() - t0));
  setTimeout(() => { if (el && fin) { pintar(100); cerrar(); } }, falta + 1500);
}
export function cancelar() { if (!el) return; cancelAnimationFrame(raf); el.classList.remove('sale'); el.hidden = true; document.documentElement.classList.remove('cgp-activo'); el = null; }
