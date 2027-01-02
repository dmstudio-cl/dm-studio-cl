// Estructura del estudio al estilo de Google Earth (dueño, 2026-12-15): una cabecera única con el estado de guardado y la
// publicación, un riel de modos a la izquierda, el visor al centro y un panel con el «Contenido del proyecto».
// No reescribe ninguna herramienta: solo ordena las que ya existen (el panel `#pestudio` marca cada sección con su modo en
// `data-modo`) y cambia lo que se ve según el modo elegido. El motor de cubicación, los cortes de Imperial y el precio no se tocan.
// Solo para el estudio (sesión de GitHub); en pantallas angostas queda el panel de siempre.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

// nombre del modo · etiqueta · ayuda corta (para su papá) · icono
export const MODOS = [
  ['proyecto', '3D', 'Aquí ves el proyecto como lo ve el cliente. Toca un mueble del árbol o del modelo para enfocarlo.', ic('<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>')],
  ['versiones', 'Versiones', 'Mueve la barra de abajo para ver cómo estaba el proyecto en cada cambio. Es solo para mirar: no cambia nada.', ic('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>')],
  ['cubiertas', 'Cubiertas', 'Cortes de la cubierta, uniones y cubiertas con pistones.', ic('<path d="M3 10h18v4H3z"/><path d="M6 14v5M18 14v5"/>')],
  ['luz', 'Luz', 'Por qué muro entra el sol y el tono de las luces de cada mueble. Se guarda en el borrador.', ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>')],
  ['panol', 'Pañol', 'Lo que falta para comprar y fabricar: precios, stock y tapacanto. Aquí están los cortes para Imperial y los planos.', ic('<path d="M4 8h16v12H4z"/><path d="M8 8V5h8v3M9 13h6"/>')],
  ['insumos', 'Insumos', 'Agrega a un mueble cosas propias: nombre, precio y cantidad.', ic('<path d="M5 7h14M5 12h14M5 17h9"/>')],
];
const ANGOSTO = '(max-width: 900px)';

const hace = (t) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 5 ? 'recién' : s < 60 ? `hace ${s} s` : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : `hace ${Math.round(s / 86400)} d`; };

/**
 * @param {{ papp: HTMLElement, side: HTMLElement, proyecto: object, enfocar: (id: string) => void, desenfocar: () => void, foco: () => (string|null) }} o
 */
export function iniciarEstudioEarth({ papp, side, proyecto, enfocar, desenfocar, foco }) {
  if (!papp || !side || papp.classList.contains('est')) return;
  papp.classList.add('est');
  let modo = 'proyecto';

  // ----- cabecera única: proyecto, estado de guardado y publicación (como «Guardado en Drive» + Compartir de Earth)
  const hdr = document.querySelector('.site-header'), total = hdr?.querySelector('.hdr-total');
  const cab = document.createElement('div');
  cab.className = 'est-cab';
  cab.innerHTML = `<span class="est-titulo"></span><span class="est-guardado" role="status" aria-live="polite"></span>
    <button type="button" class="btn est-btn" data-est="previa" title="Abre el portal tal como lo ve el cliente, sin guardar ni enviar nada">Vista previa</button>
    <button type="button" class="btn btn-red est-btn" data-est="publicar" title="Publica el borrador para el cliente">Publicar…</button>`;
  if (hdr) hdr.insertBefore(cab, total || null);
  let ultimoGuardado = proyecto.borrador?.fecha ? Date.parse(proyecto.borrador.fecha) : 0, guardando = false, fallo = '';
  const pintarCab = () => {
    cab.querySelector('.est-titulo').textContent = `${proyecto.titulo || ''} · v${proyecto.version || 1}`;
    const g = cab.querySelector('.est-guardado');
    g.classList.toggle('err', !!fallo);
    const bp = cab.querySelector('[data-est=publicar], [data-est=editar]'); // aprobado: en vez de publicar, cambiar el estado
    if (bp.dataset.est !== (proyecto.congelado ? 'editar' : 'publicar')) { bp.dataset.est = proyecto.congelado ? 'editar' : 'publicar'; bp.textContent = proyecto.congelado ? 'Cambiar estado' : 'Publicar…'; bp.title = proyecto.congelado ? 'Proyecto aprobado y congelado: pásalo a «Cambios solicitados» para editarlo' : 'Publica el borrador para el cliente'; }
    g.textContent = fallo ? 'No se pudo guardar' : guardando ? 'Guardando…' : proyecto.congelado ? `🔒 Aprobado · versión ${proyecto.version || 1}` : proyecto.borrador ? `Borrador guardado ${ultimoGuardado ? hace(ultimoGuardado) : ''}`.trim() : `Publicado · versión ${proyecto.version || 1}`;
    g.title = fallo;
  };
  pintarCab(); setInterval(pintarCab, 15000);
  // el panel escribe su estado en #pe-msg: de ahí sale «Guardando…», «Guardado» o el error
  new MutationObserver(() => {
    const t = side.querySelector('#pe-msg')?.textContent || '';
    if (/^Guardando/.test(t)) { guardando = true; fallo = ''; } else if (/^Guardado/.test(t)) { guardando = false; fallo = ''; ultimoGuardado = Date.now(); } else if (/^No se pudo guardar/.test(t)) { guardando = false; fallo = t; }
    pintarCab();
  }).observe(side, { subtree: true, childList: true, characterData: true });
  // los botones de la cabecera hacen lo mismo que los del panel (que se vuelve a dibujar al publicar)
  cab.addEventListener('click', (e) => { const b = e.target.closest('[data-est]'); if (b) side.querySelector(`[data-pe="${b.dataset.est}"]`)?.click(); });

  // ----- riel de modos (a la izquierda del visor)
  const riel = document.createElement('nav');
  riel.className = 'est-riel'; riel.setAttribute('aria-label', 'Modos del estudio');
  riel.innerHTML = MODOS.map(([k, t, , i]) => `<button type="button" data-modo="${k}" aria-pressed="${k === modo}" title="${esc(t)}">${i}<span>${esc(t)}</span></button>`).join('');
  papp.prepend(riel);

  // ----- árbol «Contenido del proyecto» y ayuda del modo, arriba del panel
  const arbol = document.createElement('details');
  arbol.className = 'est-arbol'; arbol.open = true;
  const consejo = document.createElement('p');
  consejo.className = 'est-consejo small';
  const cabecera = side.querySelector('.pside-head');
  (cabecera || side.firstElementChild).after(consejo, arbol);
  const consejosVistos = () => { try { return JSON.parse(localStorage.getItem('dm-est-consejos') || '[]'); } catch { return []; } };
  const pintarConsejo = () => {
    const [, , ayuda] = MODOS.find((m) => m[0] === modo), visto = consejosVistos().includes(modo);
    consejo.hidden = visto; consejo.innerHTML = `<span>${esc(ayuda)}</span><button type="button" class="est-consejo-x" aria-label="Entendido, no mostrar de nuevo">Entendido</button>`;
  };
  consejo.addEventListener('click', (e) => { if (!e.target.closest('.est-consejo-x')) return; localStorage.setItem('dm-est-consejos', JSON.stringify([...new Set([...consejosVistos(), modo])])); consejo.hidden = true; });

  const pintarArbol = () => {
    const mods = (proyecto.modulos || []).filter((m) => m && !m.anexo), f = foco();
    const luces = mods.reduce((n, m) => n + (m.luces?.length || 0), 0), obj = (proyecto.objetos || []).length;
    arbol.innerHTML = `<summary>Contenido del proyecto</summary>
      <ul class="est-lista">${mods.map((m) => `<li><button type="button" data-mod="${esc(m.id)}" aria-pressed="${m.id === f}">${esc(m.nombre || m.tipo || m.id)}<small>${esc(m.tipo || '')}${m.luces?.length ? ` · ${m.luces.length} luz` : ''}</small></button></li>`).join('') || '<li class="muted">Sin muebles.</li>'}</ul>
      <p class="small muted est-resumen">${mods.length} mueble${mods.length === 1 ? '' : 's'} · ${luces} luz${luces === 1 ? '' : 'ces'} · ${obj} electrodoméstico${obj === 1 ? '' : 's'}</p>`;
  };
  arbol.addEventListener('click', (e) => { const b = e.target.closest('[data-mod]'); if (!b) return; if (foco() === b.dataset.mod) desenfocar(); else enfocar(b.dataset.mod); pintarArbol(); });
  document.addEventListener('dm-foco', pintarArbol); // al tocar un mueble en el modelo, el árbol lo marca
  pintarArbol();

  // ----- cambio de modo: ordena lo que se ve y avisa a las herramientas (la línea de versiones se abre y se cierra sola)
  function ir(nuevo) {
    modo = nuevo; papp.dataset.modo = nuevo;
    riel.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === nuevo)));
    const vista = nuevo === 'insumos' ? 'insumos' : 'productos';
    if (nuevo !== 'proyecto' || side.querySelector('.pvistas [aria-selected="true"]')?.dataset.vista === 'insumos') side.querySelector(`.pvistas [data-vista="${vista}"]`)?.click();
    pintarConsejo(); pintarArbol();
    document.dispatchEvent(new CustomEvent('dm-est-modo', { detail: nuevo }));
  }
  riel.addEventListener('click', (e) => { const b = e.target.closest('[data-modo]'); if (b) ir(b.dataset.modo); });
  // desde el celular (panel angosto) no hay riel: queda el panel de siempre, todo a la vista
  const mq = window.matchMedia(ANGOSTO), ajustar = () => papp.classList.toggle('est-activo', !mq.matches);
  mq.addEventListener?.('change', ajustar); ajustar();
  ir('proyecto');
}
