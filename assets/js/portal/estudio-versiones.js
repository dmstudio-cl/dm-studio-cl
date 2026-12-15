// Línea de versiones (dueño, 2026-12-15; idea: la barra de «Imágenes históricas» de Google Earth).
// Una barra en el visor del ESTUDIO: cada punto es un cambio del archivo del proyecto en el repo privado
// (versiones publicadas, borradores, luz). Al elegir uno, la MISMA escena 3D cambia al modelo de ese momento:
// no se dibuja nada doble (el editor ya llegó al 99 % de RAM) y no toca el Worker ni el cotizador. Solo lectura:
// no guarda nada y «Volver al actual» deja el modelo vivo como estaba. El precio de una versión antigua no se
// recalcula (el Worker cotiza solo lo que hay hoy en el repo).
import { tokenGitHub } from '../editor/proyecto.js';

const REPO = 'dmstudio-cl/proyectos-clientes';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CLAVES = ['modulos', 'objetos', 'colores', 'espacio', 'union_cubierta']; // lo que dibuja la escena
const fecha = (t) => new Date(t).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const tipoDe = (m) => (/versión \d+/.test(m) ? 'version' : /borrador|estudio/.test(m) ? 'borrador' : /luz/.test(m) ? 'luz' : 'cambio');
const NOMBRE = { version: 'Versión', borrador: 'Borrador', luz: 'Luz', cambio: 'Cambio' };

// Las claves que dibuja la escena, tal como estaban en un archivo de proyecto
export const clavesDe = (raw) => Object.fromEntries(CLAVES.filter((k) => raw && raw[k] !== undefined).map((k) => [k, raw[k]]));

// Qué cambió entre dos modelos, por mueble (id): nuevos, quitados y cambiados
export function cambiosEntre(antes, ahora) {
  const mapa = (l) => new Map((Array.isArray(l) ? l : []).filter((m) => m && m.id).map((m) => [m.id, m]));
  const a = mapa(antes?.modulos), b = mapa(ahora?.modulos), nombre = (m) => String(m?.nombre || m?.tipo || m?.id || 'Mueble');
  const nuevos = [], quitados = [], cambiados = [];
  for (const [id, m] of b) { if (!a.has(id)) nuevos.push(nombre(m)); else if (JSON.stringify(a.get(id)) !== JSON.stringify(m)) cambiados.push(nombre(m)); }
  for (const [id, m] of a) if (!b.has(id)) quitados.push(nombre(m));
  return { nuevos, quitados, cambiados, espacio: JSON.stringify(antes?.espacio || null) !== JSON.stringify(ahora?.espacio || null), objetos: JSON.stringify(antes?.objetos || null) !== JSON.stringify(ahora?.objetos || null) };
}
export const textoCambios = (c) => {
  const lista = (t, l) => (l.length ? `${t} ${l.slice(0, 4).join(', ')}${l.length > 4 ? ` y ${l.length - 4} más` : ''}` : '');
  const partes = [lista('nuevos:', c.nuevos), lista('cambiados:', c.cambiados), lista('quitados:', c.quitados), c.espacio ? 'muros o espacio distintos' : '', c.objetos ? 'electrodomésticos distintos' : ''].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'es el mismo modelo que el actual.';
};

/**
 * @param {{ proyecto: object, escena: HTMLElement, barra: HTMLElement, mostrar: (k: object) => void, restaurar: () => void, aviso?: (t: string) => void }} o
 */
export function iniciarVersiones({ proyecto, escena, barra, mostrar, restaurar, aviso = () => {} }) {
  if (!tokenGitHub() || !escena || !barra || !proyecto?.id) return;
  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = 'ptool'; boton.dataset.tool = 'versiones'; boton.setAttribute('aria-pressed', 'false');
  boton.title = 'Ver cómo estaba el proyecto en una publicación o cambio anterior (solo lectura)'; boton.textContent = 'Versiones';
  barra.append(boton);
  const caja = document.createElement('div');
  caja.className = 'lv'; caja.hidden = true; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Línea de versiones');
  caja.innerHTML = `<div class="lv-fila"><span class="lv-t">Versiones</span>
      <button type="button" class="lv-flecha" data-lv="prev" aria-label="Cambio anterior">‹</button><span class="lv-fecha" data-lv-fecha>Ahora</span><button type="button" class="lv-flecha" data-lv="next" aria-label="Cambio siguiente">›</button>
      <div class="lv-pista" data-lv-pista><span class="lv-cargando">Cargando…</span></div>
      <button type="button" class="lv-ahora" data-lv="ahora" hidden>Volver al actual</button><button type="button" class="lv-x" data-lv="cerrar" aria-label="Cerrar la línea de versiones">✕</button></div>
    <p class="lv-cambios small" data-lv-cambios role="status" aria-live="polite"></p>`;
  escena.append(caja);
  const q = (s) => caja.querySelector(s);
  let commits = null, pos = -1, ocupado = false; // pos: índice en `commits` (0 = el más antiguo); -1 = el modelo vivo
  const cache = new Map();
  const cab = (raw) => ({ Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: `Bearer ${tokenGitHub()}` });
  const ruta = `proyectos/${proyecto.id}.json`;
  const urlRuta = ruta.split('/').map(encodeURIComponent).join('/');

  async function cargarLista() {
    if (commits) return;
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?path=${urlRuta}&per_page=40`, { cache: 'no-store', headers: cab(false) });
    if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
    commits = (await res.json()).reverse().map((c) => ({ sha: c.sha, fecha: c.commit.author.date, msg: String(c.commit.message).split('\n')[0].replace(/^Proyecto: /, ''), tipo: tipoDe(String(c.commit.message)) }));
    q('[data-lv-pista]').innerHTML = commits.map((c, i) => `<button type="button" class="lv-punto lv-${c.tipo}" data-i="${i}" title="${esc(`${NOMBRE[c.tipo]} · ${fecha(c.fecha)} · ${c.msg.slice(0, 90)}`)}" aria-label="${esc(`${NOMBRE[c.tipo]} del ${fecha(c.fecha)}`)}"></button>`).join('') || '<span class="lv-cargando">Sin cambios registrados.</span>';
  }
  async function leer(i) { // el archivo del proyecto tal como estaba en ese cambio (solo lo que dibuja la escena)
    const c = commits[i]; if (cache.has(c.sha)) return cache.get(c.sha);
    const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${urlRuta}?ref=${c.sha}`, { headers: cab(true) });
    if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
    const raw = JSON.parse(await res.text()), b = raw.borrador && typeof raw.borrador === 'object' ? raw.borrador : null;
    const k = clavesDe(b ? { ...raw, ...Object.fromEntries(CLAVES.filter((x) => b[x] !== undefined).map((x) => [x, b[x]])) } : raw); // un borrador se ve con sus cambios encima
    cache.set(c.sha, k); return k;
  }
  const vivo = () => clavesDe(proyecto);
  function marcar() {
    caja.querySelectorAll('.lv-punto').forEach((b) => b.classList.toggle('actual', +b.dataset.i === pos));
    q('[data-lv="ahora"]').hidden = pos < 0;
    caja.classList.toggle('lv-viendo', pos >= 0);
    q('[data-lv-fecha]').textContent = pos < 0 ? 'Ahora' : `${NOMBRE[commits[pos].tipo]} · ${fecha(commits[pos].fecha)}`;
  }
  async function ir(i) {
    if (ocupado) return; ocupado = true;
    try {
      await cargarLista();
      if (i < 0 || !commits.length) { pos = -1; restaurar(); q('[data-lv-cambios]').textContent = ''; marcar(); return; }
      pos = Math.min(commits.length - 1, i);
      const k = await leer(pos); mostrar(k); marcar();
      q('[data-lv-cambios]').textContent = `Solo lectura, sin precio. Respecto de lo actual: ${textoCambios(cambiosEntre(k, vivo()))}`;
    } catch (e) { aviso(`No se pudo leer esa versión: ${e.message}`); } finally { ocupado = false; }
  }
  // flechas: saltan al siguiente cambio que se vea distinto (guardados de solo luz o borrador pueden dejar el mismo modelo)
  async function paso(d) {
    try { await cargarLista(); } catch (e) { aviso(e.message); return; }
    if (!commits.length) return;
    let i = pos < 0 ? (d < 0 ? commits.length : -1) : pos;
    const base = JSON.stringify(pos < 0 ? vivo() : await leer(pos));
    for (let n = 0; n < 8; n++) {
      i += d;
      if (i < 0) return;
      if (i >= commits.length) { if (pos >= 0) await ir(-1); return; }
      if (JSON.stringify(await leer(i).catch(() => null)) !== base) return ir(i);
    }
    return ir(i);
  }
  const abrir = (si) => {
    caja.hidden = !si; boton.setAttribute('aria-pressed', String(si));
    if (si) cargarLista().catch((e) => { q('[data-lv-pista]').innerHTML = `<span class="lv-cargando">${esc(e.message)}</span>`; });
    else if (pos >= 0) ir(-1);
  };
  boton.addEventListener('click', () => abrir(caja.hidden));
  // El riel del estudio (estudio-earth.js) abre la barra al entrar al modo «Versiones» y la cierra al salir
  document.addEventListener('dm-est-modo', (e) => { const si = e.detail === 'versiones'; if (si === caja.hidden) abrir(si); });
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i], [data-lv]'); if (!b) return;
    if (b.dataset.i != null) ir(+b.dataset.i);
    else if (b.dataset.lv === 'prev') paso(-1); else if (b.dataset.lv === 'next') paso(1);
    else if (b.dataset.lv === 'ahora') ir(-1); else if (b.dataset.lv === 'cerrar') abrir(false);
  });
  document.addEventListener('keydown', (e) => {
    if (caja.hidden || e.target.closest?.('input, textarea, select, dialog')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); paso(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); paso(1); } else if (e.key === 'Escape' && pos >= 0) ir(-1);
  });
}
