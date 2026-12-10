// Insumos por mueble (dueño, 2026-12-10): cosas específicas de un mueble que no conviene mezclar con los materiales generales.
// Al elegir un mueble se ve su desglose de materiales y se pueden agregar elementos (nombre + precio + cantidad) que suman
// de inmediato al valor del mueble y al total. Se guardan en el borrador (m.insumos_extra) y solo los ve el estudio.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clp = (v) => `$${Math.round(+v || 0).toLocaleString('es-CL')}`;

export function iniciarInsumos({ caja, proyecto, foco, cotizacion, recotizar, guardar, desglose }) {
  let id = null;
  const abiertas = new Set(); // filas de materiales con su lista de piezas desplegada
  const mods = () => (proyecto.modulos || []).filter((m) => m && m.id && !m.artefacto);
  const nombre = (m) => m.nombre || m.id;

  async function pintar() {
    const lista = mods(); if (!lista.length) { caja.innerHTML = '<p class="small muted">Este proyecto no tiene muebles.</p>'; return; }
    if (!id || !lista.some((m) => m.id === id)) id = foco() && lista.some((m) => m.id === foco()) ? foco() : lista[0].id;
    const m = lista.find((x) => x.id === id), q = cotizacion()?.modulos?.find((x) => x.id === id || x.con?.includes(id));
    const extra = m.insumos_extra || [], sub = extra.reduce((s, x) => s + (+x.cantidad || 0) * (+x.precio || 0), 0);
    caja.innerHTML = `<label class="ed-campo">Mueble<select class="ed-input" data-ins="mueble">${lista.map((x) => `<option value="${esc(x.id)}"${x.id === id ? ' selected' : ''}>${esc(nombre(x))}</option>`).join('')}</select></label>
      <p class="small muted" style="margin:2px 0">Tocar un mueble en el modelo también lo elige aquí.</p>
      ${q ? `<div class="pfoco-cab"><b>Valor del mueble</b><span class="mono">${clp(q.precio)}</span></div>` : ''}
      <p class="eyebrow" style="margin:8px 0 2px">Materiales del mueble</p>
      <div id="ins-desglose" class="small"><span class="muted">Calculando…</span></div>
      <p class="eyebrow" style="margin:10px 0 2px">Insumos propios de este mueble</p>
      <p class="small muted" style="margin:0 0 4px">Precio por unidad. Entran como material del mueble (con luz y factor) y el cliente no los ve.</p>
      <div class="ins-lista">${extra.map((x, i) => `<div class="ins-fila" data-i="${i}">
        <span class="ins-item">${esc(x.item)}</span><span class="mono small">${+x.cantidad || 0} × ${clp(x.precio)}</span><b class="mono">${clp((+x.cantidad || 0) * (+x.precio || 0))}</b>
        <button type="button" class="btn-mini" data-ins="quitar" title="Quitar este elemento" aria-label="Quitar">×</button></div>`).join('') || '<p class="small muted">Todavía no agregas ninguno.</p>'}</div>
      ${extra.length ? `<div class="pfoco-cab"><span class="small muted">Suma de insumos propios</span><span class="mono">${clp(sub)}</span></div>` : ''}
      <form class="ins-nuevo" data-ins="nuevo"><input class="ed-input" name="item" placeholder="Elemento (ej. perfil de aluminio)" maxlength="60" required>
        <input class="ed-input" name="precio" type="number" min="0" step="1" placeholder="Precio c/u" required><input class="ed-input" name="cantidad" type="number" min="0" step="any" value="1" required>
        <button class="btn" type="submit" title="Agregar elemento">+ Agregar</button></form>`;
    desglose(id).then((filas) => { const c = caja.querySelector('#ins-desglose'); if (c) c.innerHTML = filas.length ? tabla(filas) : '<span class="muted">Sin piezas calculadas.</span>'; })
      .catch((e) => { const c = caja.querySelector('#ins-desglose'); if (c) c.textContent = `No se pudo leer el desglose: ${e.message}`; });
  }

  // Cada material con una flecha que despliega las piezas que se cuentan en él (dueño, 2026-12-10)
  const tabla = (filas) => `<table class="ins-tabla">${filas.map(([a, b, piezas]) => {
    const ab = abiertas.has(a), n = piezas?.length;
    return `<tr><td>${n ? `<button type="button" class="ins-abrir" data-ins="abrir" data-fila="${esc(a)}" aria-expanded="${ab}"><i aria-hidden="true">▸</i>${esc(a)}</button>` : `<span class="ins-sin">${esc(a)}</span>`}</td><td class="mono">${esc(b)}</td></tr>${
      n ? `<tr class="ins-piezas"${ab ? '' : ' hidden'}><td colspan="2"><ul>${piezas.map(([nombre, medida]) => `<li><span>${esc(nombre)}</span><span class="mono">${esc(medida)}</span></li>`).join('')}</ul></td></tr>` : ''}`;
  }).join('')}</table>`;

  function cambiar(fn) { // aplica en el modelo en pantalla, recotiza al instante y guarda en el borrador
    const m = mods().find((x) => x.id === id); if (!m) return;
    m.insumos_extra = fn([...(m.insumos_extra || [])]); if (!m.insumos_extra.length) delete m.insumos_extra;
    pintar(); recotizar(); guardar(m.id, m.insumos_extra || null, nombre(m));
  }
  caja.addEventListener('change', (e) => { if (e.target.dataset.ins === 'mueble') { id = e.target.value; pintar(); } });
  caja.addEventListener('click', (e) => {
    const ab = e.target.closest('[data-ins="abrir"]');
    if (ab) {
      const si = ab.getAttribute('aria-expanded') !== 'true', k = ab.dataset.fila;
      ab.setAttribute('aria-expanded', si); ab.closest('tr').nextElementSibling.hidden = !si;
      if (si) abiertas.add(k); else abiertas.delete(k);
      return;
    }
    if (e.target.dataset.ins !== 'quitar') return;
    const i = +e.target.closest('[data-i]').dataset.i; cambiar((l) => l.filter((_, k) => k !== i));
  });
  caja.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
    const item = String(v.item || '').trim().slice(0, 60), precio = Math.max(0, Math.round(+v.precio || 0)), cantidad = Math.max(0, +v.cantidad || 0);
    if (!item || !cantidad) return;
    cambiar((l) => [...l, { item, precio, cantidad }]);
  });
  document.addEventListener('dm-foco', () => { const f = foco(); if (f && f !== id && !caja.closest('[hidden]')) { id = f; pintar(); } });
  return { pintar, elegir: (x) => { id = x || id; } };
}
