// Panel de estudio para ajustar la escala de las vetas en vivo (solo en localhost, en la demo del portal).
// Mueve los multiplicadores `uEsc` del pintor (pintor.js → window.DMVeta). El valor elegido se anota después en
// _data/materiales-procedurales.yml (tronco, anillo, escalaGrano); el cliente nunca ve estas perillas.
const CTRL = [
  ['x', 'Tamaño de los arcos (tronco)', 'Más grande = arcos de catedral más anchos'],
  ['y', 'Distancia entre arcos (anillo)', 'Más grande = arcos más separados a lo largo de la plancha'],
  ['z', 'Finura de las fibras (grano)', 'Más grande = fibras más finas y juntas'],
  ['w', 'Tamaño de nudos y manchas', 'También el de las motas de piedra'],
];
export function panelAjusteVeta(modulos = []) {
  if (location.hostname !== 'localhost' || !window.DMVeta) return;
  const V = window.DMVeta, GUARDA = 'dm-ajuste-veta';
  try { const g = JSON.parse(localStorage.getItem(GUARDA)); if (g) ['x', 'y', 'z', 'w'].forEach((k) => { if (+g[k] > 0) V.v[k] = +g[k]; }); } catch { /* sin guardado */ }
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;right:12px;bottom:70px;z-index:9999;width:270px;max-height:80vh;overflow:auto;background:rgba(11,11,13,.94);color:#ece7dd;font:12px/1.35 Inter,system-ui,sans-serif;border:1px solid #3a3a3e;border-radius:10px;padding:10px 12px';
  const mu = modulos.find((m) => m.muestrario)?.muestrario;
  el.innerHTML = `<b style="font-size:13px">Escala de las vetas</b> <button type="button" data-c style="float:right;background:none;border:0;color:#ece7dd;cursor:pointer">–</button>
    <div data-cuerpo>${CTRL.map(([k, t, ayuda]) => `<label style="display:block;margin:8px 0 0" title="${ayuda}">${t}: <b data-v="${k}"></b><input data-k="${k}" type="range" min="0.2" max="3" step="0.05" style="width:100%"></label>`).join('')}
    <button type="button" data-m style="margin:10px 6px 0 0;background:#333;color:#ece7dd;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">Medir rendimiento</button><div data-out style="margin-top:6px;white-space:pre-wrap;font:11px monospace"></div><button type="button" data-r style="margin-top:10px;background:#5a0101;color:#ece7dd;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">Volver a 1,0</button>
    <p style="margin:8px 0 0;opacity:.7">1,0 = medida de las fotos de la plancha (2,50 × 1,83 m). Lo que te guste, dímelo y lo dejo fijo en el archivo de materiales.</p>
    ${mu ? `<details style="margin-top:8px"><summary style="cursor:pointer">Qué melamina es cada puerta</summary><div style="display:grid;grid-template-columns:repeat(${mu.length},1fr);gap:2px;margin-top:6px;font-size:9px">${mu.map((c) => `<div>${c.map((id) => `<div style="border-bottom:1px solid #333;padding:1px 0">${id}</div>`).join('')}</div>`).join('')}</div><p style="opacity:.7;margin:4px 0 0">Columnas de izquierda a derecha, filas de arriba abajo.</p></details>` : ''}</div>`;
  const pintar = () => { el.querySelectorAll('[data-k]').forEach((i) => { i.value = V.v[i.dataset.k]; el.querySelector(`[data-v="${i.dataset.k}"]`).textContent = (+V.v[i.dataset.k]).toFixed(2).replace('.', ','); }); };
  el.addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; V.v[k] = +e.target.value; localStorage.setItem(GUARDA, JSON.stringify({ x: V.v.x, y: V.v.y, z: V.v.z, w: V.v.w })); pintar(); V.aplicar(); });
  el.querySelector('[data-r]').addEventListener('click', () => { V.v.set(1, 1, 1, 1); localStorage.removeItem(GUARDA); pintar(); V.aplicar(); });
  el.querySelector('[data-m]').addEventListener('click', async () => { // gira la cámara con arrastres simulados y mide lo que tarda la gráfica en cada cuadro, a 100, 75 y 50 % de resolución
    const out = el.querySelector('[data-out]'), cv = document.querySelector('canvas'), gl = cv?.getContext('webgl2');
    if (!gl) { out.textContent = 'Sin WebGL2'; return; }
    const gpu = gl.getExtension('WEBGL_debug_renderer_info'), med = (v) => { const s = [...v].sort((p, q) => p - q); return s[s.length >> 1].toFixed(1) + ' (p95 ' + s[Math.floor(s.length * .95)].toFixed(1) + ')'; };
    let txt = `GPU: ${gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : '?'}
`;
    for (const res of [1, 0.75, 0.5]) {
      out.textContent = txt + `Midiendo a ${res * 100} %…`; window.DMVeta.res = res; window.DMVeta.redim(); await new Promise((r) => setTimeout(r, 600));
      const base = cv.parentElement, r = cv.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, px = new Uint8Array(4), gt = [], dt = [];
      const ev = (tp, dx) => base.dispatchEvent(new PointerEvent(tp, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: tp === 'pointerup' ? 0 : 1, clientX: x + dx, clientY: y, isPrimary: true }));
      ev('pointerdown', 0); let k = 0, ult = performance.now(); const t0 = ult;
      await new Promise((ok) => { const f = () => { ev('pointermove', Math.sin(k / 20) * 120); k++; requestAnimationFrame(() => { const a = performance.now(); dt.push(a - ult); ult = a; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gt.push(performance.now() - a); if (k < 90 && a - t0 < 10000) f(); else ok(); }); }; f(); });
      ev('pointerup', 0); dt.shift();
      txt += `${res * 100} % (${cv.width}x${cv.height}): gráfica ${med(gt)} ms · cuadro ${med(dt)} ms
`;
    }
    window.DMVeta.res = window.DMVeta.resBase; window.DMVeta.redim(); out.textContent = txt;
  });
  el.querySelector('[data-c]').addEventListener('click', (e) => { const c = el.querySelector('[data-cuerpo]'); c.hidden = !c.hidden; e.target.textContent = c.hidden ? '+' : '–'; });
  document.body.append(el); pintar(); V.aplicar();
}
