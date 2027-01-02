import { despiece } from './despiece.js';
import { opcionesRepisas, repisasEditables } from './repisas.js';
import { optimizarDespiece, piezasQueNoCaben, UTIL } from './optimizador.js';
import { estaCongelado, TEXTO_CONGELADO, reabrir, recongelar } from './congelado.js';
import { gastosQueFaltan } from './insumos.js';
import { aMelamina, sinColoresViejos } from './colores.js';
import { tiposPosibles, tieneVecinos, cambiarTipoConVecinos, aplicarEsquinerosCliente } from './vecinos.js';
import { tapasFijas, SOLUCIONES } from './esquinero.js';
// Proyectos de clientes en el editor: abrir desde el repo privado, ver y responder comentarios,
// y "Publicar versión" (commit en el repo + registro en el chat + aviso al cliente).
//
// Acceso: usa tu sesión de GitHub de Decap (localStorage "decap-cms-user", la misma de
// /admin/proyectos/). El Worker la verifica para los comentarios; GitHub, para leer y guardar.
// No se guarda ningún token nuevo.

const REPO = 'dmstudio-cl/proyectos-clientes';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);

export const tokenGitHub = () => { try { return JSON.parse(localStorage.getItem('decap-cms-user') || 'null')?.token || null; } catch { return null; } };

// ----- GitHub (repo privado) -----
async function gh(path, opts = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    cache: 'no-store', ...opts,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${tokenGitHub()}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) },
  });
  if (res.status === 401) throw new Error('Tu sesión de GitHub expiró. Vuelve a entrar en «Proyectos de clientes».');
  if (res.status === 409) throw new Error('El proyecto cambió mientras lo guardabas. Vuelve a intentarlo.');
  if (!res.ok) throw new Error(`GitHub respondió ${res.status}: ${(await res.json().catch(() => ({}))).message || ''}`);
  return res.json();
}
const b64dec = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const b64enc = (s) => { let bin = ''; new TextEncoder().encode(s).forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin); };

// ----- proyecto nuevo (mismo archivo que crea Decap en /admin/proyectos/) -----
// Nombre del archivo como el «slug» de Decap: año + título en minúsculas, sin tildes y con guiones
const slugTitulo = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
// Clave de acceso del cliente: DM-XXXX-XXXX sin O/0 ni I/1 (igual que el botón «Generar» de Decap)
function nuevaClave() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint32Array(8));
  const s = [...r].map((n) => abc[n % abc.length]).join('');
  return `DM-${s.slice(0, 4)}-${s.slice(4)}`;
}
async function existeProyecto(id) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/proyectos/${encodeURIComponent(id)}.json?ref=main`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${tokenGitHub()}` } });
  if (res.status === 404) return false;
  if (res.status === 401) throw new Error('Tu sesión de GitHub expiró. Vuelve a entrar.');
  return true;
}
// Crea el proyecto en Borrador (el cliente aún no puede entrar). Devuelve { id, raw }.
export async function crearProyecto({ titulo, nombre, email, telefono, comuna }) {
  const base = `${new Date().getFullYear()}-${slugTitulo(titulo) || 'proyecto'}`;
  let id = base;
  for (let i = 2; await existeProyecto(id); i++) id = `${base}-${i}`; // nunca pisa un proyecto existente
  const cliente = { nombre, ...(email ? { email } : {}), ...(telefono ? { telefono: telefono.replace(/[^\d+]/g, '') } : {}), ...(comuna ? { comuna } : {}) };
  const raw = { titulo, access_key: nuevaClave(), estado: 'borrador', version: 1, cliente, tipo: 'melamina', modulos: [] };
  await gh(`contents/proyectos/${encodeURIComponent(id)}.json`, {
    method: 'PUT',
    body: JSON.stringify({ message: `Proyecto: crear «proyectos/${id}.json»`, content: b64enc(JSON.stringify(raw, null, 2) + '\n'), branch: 'main' }),
  });
  return { id, raw };
}

export async function leerProyecto(id) {
  const f = await gh(`contents/proyectos/${encodeURIComponent(id)}.json?ref=main`);
  const raw = JSON.parse(b64dec(f.content));
  leidos.set(f.sha, { version: raw.version, estado: raw.estado, reabierta: raw.reabierta });
  return { raw, sha: f.sha };
}
const leidos = new Map(); // estado con que se leyó cada archivo: al guardar sobre él se revisa si estaba congelado
// Aprobación del cliente en esa versión (Worker). Con un Worker anterior, que no tiene esta ruta, manda solo el estado.
async function leerAprobacion(id, version) {
  try { return (await api('aprobacion', { p: id, params: { v: +version || 1 } })).aprobacion; }
  catch (e) { if (/Ruta no encontrada/.test(e.message)) return null; throw e; }
}
// El proyecto como hay que mostrarlo: congelado, el archivo exacto que se aprobó, sin borrador; si no, el de hoy con su borrador.
export async function leerModelo(id) {
  const { raw, sha } = await leerProyecto(id), ap = await leerAprobacion(id, raw.version), congelado = estaCongelado(raw, ap);
  if (!congelado) return { raw, sha, ap, congelado };
  let foto = raw;
  if (ap?.blob && ap.blob !== sha) foto = { ...JSON.parse(b64dec((await gh(`git/blobs/${ap.blob}`)).content)), titulo: raw.titulo, estado: raw.estado, cliente: raw.cliente, access_key: raw.access_key };
  const { borrador, ...r } = foto;
  return { raw: r, sha, ap, congelado };
}
// Cambia el estado: 'editar' vuelve a abrir un proyecto aprobado; 'congelar' lo deja otra vez como se aprobó.
export async function cambiarEstado(id, que) {
  const { raw, sha } = await leerProyecto(id);
  await escribirProyecto(id, que === 'editar' ? reabrir(raw) : recongelar(raw), sha, `Proyecto: «${id}» ${que === 'editar' ? 'pasa a «Cambios solicitados» para editarlo' : 'vuelve a «Aprobado»'}`, { soloEstado: true });
  await api('sincronizar', { method: 'POST', p: id, body: {} }).catch(() => {}); // el Worker vuelve a leer el repositorio
}
// Configuración de precios del repo privado (SKU de Imperial de cada plancha, tapacanto…). null si no hay sesión.
export async function leerPrecios() {
  if (!tokenGitHub()) return null;
  const f = await gh('contents/config/precios.json?ref=main');
  return JSON.parse(b64dec(f.content));
}
// Lo mismo con su sha, para cambiar un ajuste general desde el estudio (ej. las soluciones de esquina que ve el cliente)
export async function leerPreciosSha() {
  const f = await gh('contents/config/precios.json?ref=main');
  return { cfg: JSON.parse(b64dec(f.content)), sha: f.sha };
}
export async function escribirPrecios(cfg, sha, mensaje) {
  const r = await gh('contents/config/precios.json', {
    method: 'PUT',
    body: JSON.stringify({ message: mensaje, content: b64enc(JSON.stringify(cfg, null, 2) + '\n'), sha, branch: 'main' }),
  });
  return { sha: r.content.sha, commit: r.commit.sha.slice(0, 7) };
}
// Borrador del editor (dueño, 2026-12-09): el editor ya no publica; «Pasar al estudio» guarda lo suyo en `borrador` dentro del
// mismo archivo. El cliente no lo ve: lo ve el estudio (Worker) y desde ahí se publica. Un valor null = esa clave se quita.
export const CLAVES_BORRADOR = ['modulos', 'tapacanto', 'colores', 'union_cubierta', 'cubierta_fusiones', 'cubierta_cotas', 'cubierta_cortes', 'cubiertas_cotizar_estudio', 'personas_cocina', 'recorrido', 'objetos', 'despiece', 'espacio', 'opciones', 'costos', 'gastos_fijos'];
export function conBorrador(raw) {
  const { borrador, ...r } = raw || {};
  for (const k of CLAVES_BORRADOR) { if (!borrador || !(k in borrador)) continue; if (borrador[k] === null) delete r[k]; else r[k] = borrador[k]; }
  return r;
}
// Un proyecto con borrador puede pesar más de 500 KB: ahí se guarda sin sangría (la mitad), que el Worker lee más rápido.
const textoProyecto = (raw) => { const t = JSON.stringify(raw, null, 2); return (t.length > 400e3 ? JSON.stringify(raw) : t) + '\n'; };
export async function escribirProyecto(id, raw, sha, mensaje, { soloEstado = false } = {}) {
  if (!soloEstado) { // nada se guarda sobre una propuesta congelada, venga de donde venga
    const antes = leidos.get(sha) || raw, ap = await leerAprobacion(id, antes.version);
    if (estaCongelado(antes, ap)) throw new Error(TEXTO_CONGELADO);
  }
  const r = await gh(`contents/proyectos/${encodeURIComponent(id)}.json`, {
    method: 'PUT',
    body: JSON.stringify({ message: mensaje, content: b64enc(textoProyecto(raw)), sha, branch: 'main' }),
  });
  leidos.set(r.content.sha, { version: raw.version, estado: raw.estado, reabierta: raw.reabierta });
  return { sha: r.content.sha, commit: r.commit.sha.slice(0, 7) };
}

// ----- Worker (comentarios) -----
export async function api(path, { method = 'GET', body, p, params = {} } = {}) {
  const base = (window.DM.worker || '').replace(/\/$/, '');
  if (!base) throw new Error('Falta la URL del Worker en Ajustes del sitio.');
  const u = new URL(`${base}/api/portal/${path}`);
  if (p) u.searchParams.set('p', p);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const res = await fetch(u, { method, headers: { 'Content-Type': 'application/json', 'X-DM-Owner': tokenGitHub() }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Error ${res.status}`);
  return res.json();
}

// ----- avisos -----
const portalUrl = () => new URL(`${window.DM.base}/proyectos/`, location.origin).href;
// Clave única del proyecto para los avisos (dueño, 2026-12-05): el cliente entra con ella
const lineaClave = (i) => i?.raw?.access_key ? `\n\nTu clave de acceso: ${i.raw.access_key}` : '';
export function linkWhatsApp(cliente, texto) {
  let n = String(cliente?.telefono || '').replace(/\D/g, '');
  if (!n) return null;
  if (n.length === 9 && n.startsWith('9')) n = '56' + n; // celular chileno sin código de país
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}
// Contacto del cliente: lo que dejó en «Mis datos» del portal (D1) tiene prioridad sobre lo de Decap.
function contactoDe(info) {
  const c = info?.raw?.cliente || {}, p = info?.perfil || {};
  return {
    nombre: p.nombre || c.nombre || '', email: p.email || c.email || '', telefono: p.telefono || c.telefono || '',
    comuna: p.comuna || c.comuna || '', direccion: p.direccion || '',
    avisos_correo: p.avisos_correo !== false, avisos_whatsapp: p.avisos_whatsapp !== false, completo: !!info?.perfil,
  };
}
export const textoAviso = { 'sin-permiso': 'El cliente pidió no recibir avisos por correo.', enviado: 'Correo enviado al cliente.', 'sin-correo': 'El proyecto no tiene email del cliente: no se envió correo.', 'sin-configurar': 'El correo automático aún no está configurado en el Worker.', error: 'No se pudo enviar el correo (revisa el Apps Script).' };

// Un mueble como se guarda en el repo: sus colores y sus cantos viajan como texto
const enRaw = ({ materiales, cantos, ...m }) => ({ ...m, ...(materiales && Object.keys(materiales).length ? { materiales: JSON.stringify(materiales) } : {}), ...(cantos && Object.keys(cantos).length ? { cantos: JSON.stringify(cantos) } : {}) });
// Convierte el proyecto del repo al modelo del editor (y viceversa al publicar).
// Los materiales por pieza viajan como texto JSON (así Decap los conserva, igual que «plantilla»)
const leerJSON = (v) => { if (!v) return undefined; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return undefined; } };
export function aModelo(raw, uid) {
  return {
    nombre: raw.titulo || 'Proyecto',
    frente: aMelamina(raw.opciones?.melamina_inicial || ''),
    union_cubierta: raw.union_cubierta === '45' ? '45' : '90', // unión del rincón de la cubierta (esquinero)
    ...(raw.opciones?.cubierta_inicial ? { cubierta_inicial: String(raw.opciones.cubierta_inicial) } : {}), // cubierta con la que parte el portal
    ...(leerJSON(raw.cubierta_cortes) && typeof leerJSON(raw.cubierta_cortes) === 'object' && !Array.isArray(leerJSON(raw.cubierta_cortes)) ? { cubierta_cortes: leerJSON(raw.cubierta_cortes) } : {}), // cortes de cubierta movidos o agregados por el dueño
    ...(leerJSON(raw.cubierta_cotas) && typeof leerJSON(raw.cubierta_cotas) === 'object' && !Array.isArray(leerJSON(raw.cubierta_cotas)) ? { cubierta_cotas: leerJSON(raw.cubierta_cotas) } : {}), // dónde va la medida de cada cota de la lámina de cubiertas
    ...(Array.isArray(leerJSON(raw.cubierta_fusiones)) && leerJSON(raw.cubierta_fusiones).length ? { cubierta_fusiones: leerJSON(raw.cubierta_fusiones).map(String) } : {}), // cortes de cubierta unidos en el estudio
    ...(+raw.personas_cocina === 2 ? { personas_cocina: 2 } : {}), // revisión de la cocina: cambia el pasillo mínimo
    ...(leerJSON(raw.tapacanto) ? { tapacanto: { ...leerJSON(raw.tapacanto) } } : {}), // espesor general del tapacanto
    ...(leerJSON(raw.recorrido) ? { recorrido: { ...leerJSON(raw.recorrido) } } : {}), // paso y aperturas: medidas y puestos
    espacio: raw.espacio ? JSON.parse(JSON.stringify(raw.espacio)) : null,
    colores: raw.colores ? { ...raw.colores } : {},
    objetos: Array.isArray(raw.objetos) ? raw.objetos.map((o) => ({ ...o })) : [],
    modulos: (raw.modulos || []).map((m) => ({
      ...m, id: m.id || uid(), materiales: sinColoresViejos(leerJSON(m.materiales)), ...(m.cantos ? { cantos: leerJSON(m.cantos) } : {}), tiradores: (m.tiradores || []).map((t) => ({ ...t, id: t.id || uid('t') })),
      zocalo_retiro: m.zocalo_retiro ?? 5, x: +m.x || 0, elevacion: +m.elevacion || 0, z: +m.z || 0, rotacion: +m.rotacion || 0,
    })),
  };
}

// ----- elección del cliente en su portal (2026-11-22) -----
// El cliente manda en los materiales que el portal le deja elegir: al abrir el proyecto, el editor pasa al modelo su
// melamina (si la eligió él) y sus colores por pieza; tirador, cubierta, borde y muebles a cotizar se muestran encima
// (capa «Elección del cliente»). Lo último que se cambia manda: lo que publicas queda como base y el cliente puede volver a
// cambiarlo. Si el cliente cambia algo con el editor abierto, aparece un aviso para aplicarlo.
export const firmaMat = (s) => JSON.stringify({ m: s?.melamina_propia ? s.melamina || '' : '', x: s?.materiales || {}, e: s?.esquineros || {}, u: s?.union_cubierta || '' });
export { aplicarEsquinerosCliente };
// Lo que el modelo ya incluye de la elección del cliente (dueño, 2026-12-10): lo que el editor aplicó al pasar al estudio.
// Eso no se vuelve a poner encima, o taparía lo que se borró o cambió después. Un borrador sin la marca (anterior) la incluye toda.
export function incorporada(borrador, firma) {
  const f = borrador?.sel_firma ?? (borrador && 'objetos' in borrador ? firma : null); // 'objetos': borrador hecho por el editor
  try { return f ? JSON.parse(f) : null; } catch { return null; }
}
// La elección sin lo ya incluido: queda solo lo que el cliente cambió después (lo último manda).
export function soloNuevo(s, antes) {
  if (!s || !antes) return s;
  const distinto = (o, ref) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ref?.[k] !== v));
  return {
    ...s,
    melamina_propia: !!s.melamina_propia && s.melamina !== antes.m,
    materiales: distinto(s.materiales, antes.x),
    esquineros: distinto(s.esquineros, antes.e),
    union_cubierta: s.union_cubierta && s.union_cubierta !== antes.u ? s.union_cubierta : undefined,
  };
}
// Pasa al modelo la melamina y los colores por pieza del cliente. Devuelve qué cambió: { melamina, piezas }.
export function aplicarCliente(mod, s) {
  const out = { melamina: '', piezas: 0, union: '' };
  if (!s) return out;
  if ((s.union_cubierta === '45' || s.union_cubierta === '90') && s.union_cubierta !== (mod.union_cubierta || '90')) { mod.union_cubierta = s.union_cubierta; out.union = s.union_cubierta; }
  const mel = aMelamina(s.melamina);
  if (s.melamina_propia && mel && mel !== mod.frente) { mod.frente = mel; out.melamina = mel; }
  for (const [k, pedido] of Object.entries(s.materiales || {})) {
    const v = aMelamina(pedido);
    const i = k.indexOf('|'), m = (mod.modulos || []).find((x) => x.id === k.slice(0, i));
    if (!m || i < 1) continue;
    const pieza = k.slice(i + 1);
    if ((m.materiales || {})[pieza] === v) continue;
    m.materiales = { ...(m.materiales || {}), [pieza]: v };
    out.piezas++;
  }
  return out;
}
const nombreMel = (id) => (window.MELAMINAS || []).find((x) => x.id === id)?.nombre || id;
export const textoCambios = (c) => [c.melamina && `melamina ${nombreMel(c.melamina)}`, c.piezas && `${c.piezas} color${c.piezas > 1 ? 'es' : ''} por pieza`, c.union && `unión del rincón en ${c.union}°`].filter(Boolean).join(' y ');
let bordesSitio = null;
// Lo que eligió el cliente (Worker, como estudio) y los catálogos para dibujarlo
async function leerCliente(id) {
  const d = await api('proyecto', { p: id });
  if (!bordesSitio) bordesSitio = await fetch(`${window.DM.base}/assets/data/bordes.json`).then((r) => r.json()).catch(() => []);
  const sel = d.seleccion || null;
  return { sel, tiradores: d.opciones?.tiradores || [], cubiertas: d.opciones?.cubiertas || [], bordes: Array.isArray(bordesSitio) ? bordesSitio : [], aprobacion: d.aprobacion || null, congelado: !!d.congelado, cotizar: d.aprobacion?.cubiertas_cotizar || sel?.cubiertas_cotizar || [], firma: firmaMat(sel) };
}

export function variantesEsquineros(modelo) {
  // Esquineros (dueño, 2026-11-25/26): el cliente elige el tipo en el portal. Sin vecinos, entre los que calzan con
  // sus medidas; agrupado con basales, entre todos los que se pueden armar reacomodando la cocina. Por cada tipo se
  // manda la esquina completa: los muebles que cambian (esquinero y vecinos, como quedan), los que desaparecen
  // (absorbidos) y su despiece. El Worker cotiza el elegido y el precio de cada esquina; el portal la dibuja.
  const variantes = {}, esquinas = {};
  const grupoIds = (M, e) => M.modulos.filter((x) => x.id === e.id || (e.grupo && x.grupo === e.grupo && !x.artefacto && x.tipo !== 'esquinero')).map((x) => x.id);
  for (const m of modelo.modulos.filter((x) => x.tipo === 'esquinero')) {
    const base = grupoIds(modelo, m); esquinas[m.id] = base;
    for (const sol of tiposPosibles(modelo, m)) {
      if (sol === m.solucion) continue;
      const c = JSON.parse(JSON.stringify(modelo)), ce = c.modulos.find((x) => x.id === m.id);
      if (tieneVecinos(c, ce)) cambiarTipoConVecinos(c, ce, sol); else ce.solucion = sol; // sin vecinos: mismas medidas (solo los tipos que calzan)
      const ids = grupoIds(c, ce), todos = new Set([...ids, ...base]), dv = despiece(c), deEsta = (o) => todos.has(o.m);
      (variantes[m.id] ||= {})[sol] = { ids, quitados: base.filter((id) => !ids.includes(id)), modulos: c.modulos.filter((x) => ids.includes(x.id)).map(enRaw),
        repisas_op: opcionesRepisas(c, despiece, ids), piezas: dv.piezas.filter(deEsta), por_modulo: Object.fromEntries(ids.map((id) => [id, dv.por_modulo?.[id] || {}])),
        esquinero: (dv.esquineros || []).find((o) => o.m === m.id) || null, cajones: (dv.cajones || []).filter(deEsta), cubiertas: (dv.cubiertas || []).filter((o) => (o.partes || [o]).some((x) => todos.has(x.m))) };
    }
  }
  return { variantes, esquinas };
}

// Piezas más grandes que la plancha: las del modelo y las que aparecerían con otro tipo de esquina que el cliente puede elegir
export function piezasGrandes(modelo) {
  const out = piezasQueNoCaben(despiece(modelo).piezas), vistas = new Set(out.map((p) => `${p.m}|${p.nombre}|${p.largo}|${p.corto}`));
  for (const tipos of Object.values(variantesEsquineros(modelo).variantes)) for (const [sol, v] of Object.entries(tipos)) for (const p of piezasQueNoCaben(v.piezas)) {
    const k = `${p.m}|${p.nombre}|${p.largo}|${p.corto}`; if (vistas.has(k)) continue;
    vistas.add(k); out.push({ ...p, si: SOLUCIONES[sol]?.nombre || sol });
  }
  return out;
}

/**
 * Conecta la interfaz de proyectos con el editor.
 * ed: { modelo(): modelo actual, abrir(modelo, info), aviso(texto), elegir(id de mueble), pines(lista), enfocarPin(pin) }
 */
export function iniciarProyectos(ed) {
  let info = null;      // { id, sha, raw }
  let mensajes = [];
  let sondeo = 0;
  const btnProy = $('#btn-proyecto'), btnPub = $('#btn-publicar');
  const dlgP = $('#dlg-proyectos'), dlgV = $('#dlg-publicar');

  function pintarBarra() {
    btnProy.textContent = info ? `${info.raw.titulo} · v${info.raw.version || 1}${info.congelado ? ' · aprobado 🔒' : info.borrador ? ' · borrador' : ''}` : 'Modelo local ▾';
    btnPub.textContent = info?.congelado ? 'Aprobado: cambiar estado' : 'Pasar al estudio';
    btnProy.title = info ? `${info.raw.cliente?.nombre || ''} · ${info.raw.estado || ''}` : 'Abrir un proyecto de cliente';
    btnPub.hidden = !info;
    $('#tab-btn-coment').hidden = !info;
    // la dirección y el botón «Estudio» siguen al proyecto abierto, para ir y volver sin buscarlo de nuevo
    const url = new URL(location.href);
    if (info) url.searchParams.set('p', info.id); else url.searchParams.delete('p');
    history.replaceState(null, '', url);
    const ir = $('#ir-estudio'); if (ir) ir.href = `${window.DM.base}/proyectos/#estudio${info ? `/${encodeURIComponent(info.id)}` : ''}`;
  }

  // --- elegir proyecto
  btnProy.addEventListener('click', async () => {
    const cuerpo = $('.ed-dlg-cuerpo', dlgP);
    if (!dlgP.open) dlgP.showModal();
    if (!tokenGitHub()) {
      cuerpo.innerHTML = `<p>Para abrir proyectos de clientes, primero entra en <a href="${window.DM.base}/admin/proyectos/">Proyectos de clientes</a> con tu cuenta de GitHub y vuelve aquí.</p>`;
      return;
    }
    cuerpo.innerHTML = '<p class="ed-ayuda">Cargando proyectos…</p>';
    try {
      const { proyectos } = await api('admin/proyectos');
      cuerpo.innerHTML = `<p class="ed-nuevo-fila"><button class="ed-primario" data-nuevo>+ Nuevo proyecto</button></p>
        <div class="ed-lista">${proyectos.map((p) => `
        <button data-id="${esc(p.id)}"><b>${esc(p.titulo)}</b><small>${esc(p.cliente)} · ${esc(p.estado)} · v${p.version}</small>${p.pendientes ? `<i>${p.pendientes}</i>` : ''}</button>`).join('') || '<p class="ed-ayuda">No hay proyectos. Créalos en «Proyectos de clientes».</p>'}</div>
        ${info ? '<p><button data-local>Volver al modelo local</button></p>' : ''}`;
    } catch (e) { cuerpo.innerHTML = `<p class="ed-error">${esc(e.message)}</p>`; }
  });
  // --- proyecto nuevo: datos básicos obligatorios (lo demás se completa en Decap o en el editor)
  function formNuevo() {
    $('.ed-dlg-cuerpo', dlgP).innerHTML = `<form class="ed-nuevo" id="form-nuevo">
      <p class="sub">Proyecto nuevo</p>
      <div class="ed-campos">
        <label class="ed-campo ancho2">Título del proyecto *<input name="titulo" required maxlength="80" placeholder="Ej: Cocina departamento Ñuñoa"></label>
        <label class="ed-campo ancho2">Nombre del cliente *<input name="nombre" required maxlength="80"></label>
        <label class="ed-campo ancho2">Email del cliente<input name="email" type="email" maxlength="120" placeholder="Recibe los avisos de cada versión"></label>
        <label class="ed-campo">WhatsApp<input name="telefono" inputmode="tel" maxlength="20" placeholder="56912345678"></label>
        <label class="ed-campo">Comuna<input name="comuna" maxlength="60"></label>
      </div>
      <p class="ed-ayuda">Se crea en <b>Borrador</b> (el cliente aún no puede entrar) con su clave de acceso, y se abre aquí para dibujar el mueble. Cuando lo publiques como propuesta, el cliente podrá entrar. Lo demás (vigencia, opciones, costos) se edita en «Proyectos de clientes».</p>
      <div class="ed-botones"><button type="button" data-volver>Volver</button><button type="submit" class="ed-primario">Crear y abrir</button></div>
      <p class="ed-error" id="nuevo-msg" aria-live="polite"></p>
    </form>`;
    $('#form-nuevo input', dlgP).focus();
  }
  dlgP.addEventListener('submit', async (e) => {
    if (e.target.id !== 'form-nuevo') return;
    e.preventDefault();
    const f = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, String(v).trim()]));
    if (!f.titulo || !f.nombre) return;
    const b = e.submitter; b.disabled = true; b.textContent = 'Creando…';
    try {
      const { id, raw } = await crearProyecto(f);
      await abrir(id);
      dlgP.close();
      ed.aviso(`Proyecto «${raw.titulo}» creado en Borrador. Clave de acceso del cliente: ${raw.access_key}. Dibuja el mueble y publica la primera versión.`);
    } catch (err) { $('#nuevo-msg', dlgP).textContent = err.message; b.disabled = false; b.textContent = 'Crear y abrir'; }
  });
  dlgP.addEventListener('click', async (e) => {
    if (e.target.closest('[data-cerrar]')) return dlgP.close();
    if (e.target.closest('[data-nuevo]')) return formNuevo();
    if (e.target.closest('[data-volver]')) return btnProy.click();
    if (e.target.closest('[data-local]')) { info = null; mensajes = []; clearInterval(sondeo); ed.abrir(null, null); pintarBarra(); pintarComentarios(); pintarContacto(); return dlgP.close(); }
    const b = e.target.closest('[data-id]'); if (!b) return;
    b.disabled = true;
    try { await abrir(b.dataset.id); dlgP.close(); } catch (err) { ed.aviso(err.message); b.disabled = false; }
  });

  async function abrir(id) {
    const { raw, sha, congelado } = await leerModelo(id);
    info = { id, sha, raw: conBorrador(raw), borrador: raw.borrador || null, perfil: null, congelado }; // raw = lo que ve el editor (con su borrador)
    try { info.perfil = (await api('perfil', { p: id })).perfil; } catch { /* sin perfil */ }
    try { info.cliente = await leerCliente(id); info.cliente.visto = info.cliente.base = info.cliente.firma; } catch { info.cliente = null; } // lo que eligió en su portal
    pintarContacto();
    ed.abrir(info.raw, info);
    pintarBarra();
    await cargarComentarios();
    clearInterval(sondeo);
    sondeo = setInterval(() => { if (!document.hidden) { cargarComentarios().catch(() => {}); revisarCliente(); } }, 30000);
  }
  // ¿El cliente cambió algo en su portal? (true si hay materiales nuevos por aplicar: el editor muestra el aviso)
  async function revisarCliente() {
    if (!info) return false;
    let cli; try { cli = await leerCliente(info.id); } catch { return false; }
    if (info.congelado) return false; // aprobado: no hay nada que aplicar
    if (cli.congelado) { // lo aprobó con el editor abierto
      await abrir(info.id);
      if (info.congelado) ed.aviso('El cliente acaba de aprobar la propuesta: quedó congelada. Lo que no alcanzaste a pasar al estudio sigue guardado en este navegador.');
      return info.congelado;
    }
    const hay = ed.clienteNuevo(cli);
    pintarContacto();
    return hay;
  }

  // --- ficha de contacto del cliente (arriba de los comentarios)
  function pintarContacto() {
    const el = $('#coment-cliente'); if (!el) return;
    if (!info) { el.innerHTML = ''; return; }
    const c = contactoDe(info);
    const fila = (k, v) => (v ? `<div><span>${k}</span><b>${esc(v)}</b></div>` : '');
    el.innerHTML = `<p class="sub">Cliente</p>
      ${fila('Nombre', c.nombre)}${fila('Correo', c.email)}${fila('WhatsApp', c.telefono)}${fila('Comuna', c.comuna)}${fila('Dirección', c.direccion)}
      <p class="ed-ayuda">${c.completo ? `Avisos por correo: ${c.avisos_correo ? 'sí' : 'no'} · WhatsApp: ${c.avisos_whatsapp ? 'sí' : 'no'}` : 'El cliente aún no completa «Mis datos» en el portal.'}</p>
      ${eleccionCliente()}`;
  }
  // Resumen de lo que eligió el cliente en su portal
  function eleccionCliente() {
    const cli = info?.cliente, s = cli?.sel;
    if (!s) return '<p class="sub">Elección del cliente</p><p class="ed-ayuda">El cliente aún no elige nada en su portal.</p>';
    const fila = (k, v) => (v ? `<div><span>${k}</span><b>${esc(v)}</b></div>` : '');
    const mods = (info.raw.modulos || []).filter((m) => !m.artefacto); // info.raw ya trae el borrador
    const elegidos = Array.isArray(s.modulos) && s.modulos.length ? mods.filter((m) => s.modulos.includes(m.id)) : mods;
    const piezas = Object.keys(s.materiales || {}).length, ap = cli.aprobacion;
    return `<p class="sub">Elección del cliente</p>
      ${fila('Melamina', `${nombreMel(s.melamina)}${s.melamina_propia ? '' : ' (la tuya)'}`)}${fila('Colores por pieza', piezas ? `${piezas}` : '')}
      ${fila('Tirador', cli.tiradores.find((t) => t.id === s.tirador)?.nombre || s.tirador)}${fila('Cubierta', cli.cubiertas.find((c) => c.id === s.cubierta)?.nombre || s.cubierta)}
      ${fila('Cubiertas a cotizar', (cli.cotizar || []).map((id) => cli.cubiertas.find((c) => c.id === id)?.nombre || id).join(', '))}
      ${fila('Borde', cli.bordes.find((b) => b.id === s.borde)?.nombre || s.borde)}${fila('Cotiza', elegidos.length < mods.length ? `${elegidos.length} de ${mods.length} muebles` : 'todos los muebles')}
      ${fila('Repisas', Object.entries(s.repisas || {}).map(([k, n]) => { const o = mods.find((m) => m.id === k.split('|')[0]), x = repisasEditables(o).find((r) => r.key === k);
        return o ? `${o.nombre} · ${x?.nombre || 'sección'}: ${n}` : ''; }).filter(Boolean).join(' / '))}
      ${ap ? fila('Aprobó', `${new Date(ap.fecha).toLocaleDateString('es-CL')} · $${Math.round(ap.total).toLocaleString('es-CL')}`) : ''}
      <p class="ed-ayuda">Se ve en el modelo con la capa «Elección del cliente». Su melamina y sus colores por pieza ya están en el modelo: lo que publiques queda como base y el cliente puede volver a cambiarlo.</p>`;
  }

  // --- comentarios
  async function cargarComentarios() {
    if (!info) return;
    const r = await api('mensajes', { p: info.id });
    mensajes = r.mensajes || [];
    pintarComentarios();
  }
  const nPin = (m) => mensajes.filter((x) => x.tipo === 'pin').indexOf(m) + 1;
  function pintarComentarios() {
    const lista = $('#coment-lista');
    ed.pines(mensajes.filter((m) => m.tipo === 'pin' && m.pin && !m.resuelto).map((m) => ({ ...m.pin, n: nPin(m), id: m.id })));
    // pendientes: mensajes del cliente después de la última respuesta del estudio
    const ult = mensajes.reduce((a, m) => (m.autor === 'estudio' ? m.creado : a), 0);
    const pend = mensajes.filter((m) => m.autor === 'cliente' && m.creado > ult && m.tipo !== 'aprobacion').length;
    $('#n-coment').textContent = pend || '';
    if (!info) { lista.innerHTML = ''; return; }
    const fecha = (t) => new Date(t).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const etiqueta = (m) => ({ pin: `📍 ${nPin(m)}`, cambios: 'Cambios solicitados', version: 'Versión publicada', aprobacion: '✓ Aprobado' }[m.tipo] || '');
    lista.innerHTML = mensajes.map((m) => `
      <li class="ed-msg ${m.autor === 'estudio' ? 'yo' : ''} t-${m.tipo}${m.resuelto ? ' resuelto' : ''}" data-id="${m.id}">
        <div class="cab"><b>${m.autor === 'estudio' ? 'DM Studio' : esc(contactoDe(info).nombre || 'Cliente')}</b><span>${fecha(m.creado)}</span></div>
        ${etiqueta(m) ? `<span class="etq">${etiqueta(m)}</span>` : ''}
        <p>${esc(m.texto)}</p>
        <div class="acc">
          ${m.tipo === 'pin' && m.pin ? '<button data-ver>Ver en el modelo</button>' : ''}
          ${m.tipo === 'pin' && !m.resuelto ? '<button data-resolver>Marcar resuelto</button>' : ''}
          ${m.autor === 'cliente' ? '<button data-citar>Responder</button>' : ''}
          <button data-borrar class="peligro" title="Eliminar este mensaje (también desaparece del portal del cliente)">Eliminar</button>
        </div>
      </li>`).join('') || '<li class="ed-ayuda">Sin comentarios todavía.</li>';
    lista.scrollTop = lista.scrollHeight;
  }
  $('#coment-lista').addEventListener('click', async (e) => {
    const li = e.target.closest('[data-id]'); if (!li) return;
    const m = mensajes.find((x) => x.id === +li.dataset.id);
    if (e.target.closest('[data-ver]')) ed.enfocarPin({ ...m.pin, n: nPin(m) });
    if (e.target.closest('[data-citar]')) {
      const ta = $('#coment-texto');
      ta.value = `${m.tipo === 'pin' ? `Sobre el 📍 ${nPin(m)}: ` : ''}${ta.value}`;
      ta.focus();
    }
    if (e.target.closest('[data-borrar]')) {
      const quien = m.autor === 'estudio' ? 'tuyo' : 'del cliente';
      const extra = m.tipo === 'aprobacion' ? '\n\nOjo: es el registro de la aprobación (la aprobación en sí no se deshace).' : '';
      if (!confirm(`¿Eliminar este mensaje ${quien}?\n\n«${m.texto.slice(0, 120)}»\n\nTambién desaparece del portal del cliente y no se puede recuperar.${extra}`)) return;
      try { await api('mensajes', { method: 'DELETE', p: info.id, params: { id: m.id } }); await cargarComentarios(); } catch (err) { ed.aviso(err.message); }
      return;
    }
    if (e.target.closest('[data-resolver]')) {
      try { await api('mensajes', { method: 'PATCH', p: info.id, body: { id: m.id } }); await cargarComentarios(); } catch (err) { ed.aviso(err.message); }
    }
  });
  $('#coment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ta = $('#coment-texto'), texto = ta.value.trim(); if (!texto || !info) return;
    const avisar = $('#coment-avisar').checked;
    const btn = e.submitter; btn.disabled = true;
    try {
      const r = await api('mensajes', { method: 'POST', p: info.id, body: { texto, tipo: 'chat', avisar } });
      ta.value = '';
      await cargarComentarios();
      resultado($('#coment-resultado'), r.aviso, `Hola ${contactoDe(info).nombre.split(' ')[0]}, te respondí en tu proyecto «${info.raw.titulo}»: ${texto}\n\nRevísalo aquí: ${portalUrl()}${lineaClave(info)}`);
    } catch (err) { $('#coment-resultado').innerHTML = `<p class="ed-error">${esc(err.message)}</p>`; }
    btn.disabled = false;
  });

  // Muestra el resultado del aviso por correo y, si hay número, el botón de WhatsApp (un toque).
  function resultado(el, aviso, textoWa) {
    const c = contactoDe(info);
    const wa = c.avisos_whatsapp ? linkWhatsApp(c, textoWa) : null;
    el.innerHTML = `${aviso ? `<p class="ed-ayuda">${esc(textoAviso[aviso] || '')}</p>` : '<p class="ed-ayuda">Guardado sin aviso por correo.</p>'}
      ${wa ? `<a class="ed-wa" href="${wa}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : '<p class="ed-ayuda">Sin número de WhatsApp en el proyecto.</p>'}`;
  }

  // --- pasar al estudio (dueño, 2026-12-09): el editor deja su trabajo como borrador; en el portal del estudio se
  // ve renderizado (luz, movimientos, materiales), se ajusta la luz y recién ahí se publica al cliente.
  btnPub.addEventListener('click', async () => {
    if (!info) return;
    if (info.congelado) return pedirEstado();
    // advertencias de módulo sin confirmar (dueño, 2026-12-07): así no se publica ni se actualiza el modelo
    const pend = ed.modelo().modulos.flatMap((m) => tapasFijas(m).filter((t) => !t.ok).map((t) => ({ ...t, id: m.id, nombre: m.nombre })));
    if (pend.length) {
      $('.ed-dlg-cuerpo', dlgV).innerHTML = `
        <div class="ed-form">
          <p class="ed-ayuda ed-error"><b>No se puede publicar todavía.</b> Confirma estas advertencias en el panel de cada mueble:</p>
          ${pend.map((p) => `<p class="ed-ayuda">«${esc(p.nombre)}»: tapa fija de ${String(p.ancho).replace('.', ',')} cm junto a la hoja del lado ${p.n}.</p>`).join('')}
          <div class="ed-botones"><button type="button" class="ed-primario" data-cerrar>Ir al mueble</button></div>
        </div>`;
      dlgV.showModal();
      ed.elegir(pend[0].id);
      return;
    }
    // si el cliente cambió materiales recién, primero se decide si aplicarlos (si no, se perderían)
    if (await revisarCliente()) { ed.aviso('El cliente cambió materiales en su portal recién: revisa el aviso de abajo antes de pasar al estudio.'); return; }
    if (info.congelado) return;
    grandes = piezasGrandes(ed.modelo());
    if (grandes.length) avisoGrandes(1); else formPasar();
  });
  // Piezas que no caben en la plancha (dueño, 2027-01-02): no pasa al estudio hasta corregirlas o confirmarlo 2 veces.
  let grandes = [];
  const cmT = (v) => (Math.round(v) / 10).toFixed(1).replace('.0', '').replace('.', ',');
  function avisoGrandes(paso) {
    const n = grandes.length, una = n === 1;
    $('.ed-dlg-cuerpo', dlgV).innerHTML = `
      <div class="ed-form" data-grandes="${paso}">
        <p class="ed-error"><b>${paso === 1 ? `${una ? 'Una pieza no cabe' : `${n} piezas no caben`} en la plancha.` : '¿Seguro? Confírmalo otra vez.'}</b></p>
        <p class="ed-ayuda">${paso === 1 ? `La plancha de melamina deja cortar hasta ${cmT(UTIL.base)} × ${cmT(UTIL.altura)} cm. Divide el mueble o cambia su medida.` : `Imperial no puede cortar ${una ? 'esta pieza' : 'estas piezas'} y el precio cuenta una plancha entera por cada una.`}</p>
        <ul class="ed-ayuda">${grandes.slice(0, 12).map((p) => `<li><b>${esc(p.mueble || 'Mueble')}</b> · ${esc(p.nombre)}: ${cmT(p.largo)} × ${cmT(p.corto)} cm${p.si ? ` (si el cliente elige la esquina «${esc(p.si)}»)` : ''}</li>`).join('')}${n > 12 ? `<li>y ${n - 12} más</li>` : ''}</ul>
        <div class="ed-botones"><button type="button" class="ed-primario" data-corregir>Ir a corregir</button>${paso === 1 ? '<button type="button" data-igual>Pasar igual…</button>' : `<button type="button" class="peligro" data-igual2>Sí, pasar con ${una ? 'esa pieza' : 'esas piezas'}</button>`}</div>
      </div>`;
    if (!dlgV.open) dlgV.showModal();
    $('[data-corregir]', dlgV).focus();
  }
  // Propuesta aprobada: se edita de nuevo solo cambiando el estado del proyecto
  function pedirEstado() {
    const v = +info.raw.version || 1;
    $('.ed-dlg-cuerpo', dlgV).innerHTML = `
      <div class="ed-form">
        <p class="ed-ayuda"><b>«${esc(info.raw.titulo)}» está aprobado y congelado.</b> Sus muebles, piezas y precios no cambian.</p>
        <p class="ed-ayuda">Para editarlo, pásalo a «Cambios solicitados». El cliente sigue viendo lo que aprobó hasta que publiques la versión ${v + 1}, y tendrá que aprobarla de nuevo.</p>
        <div class="ed-botones"><button type="button" class="ed-primario" data-cerrar>Dejarlo congelado</button><button type="button" data-reabrir>Pasar a «Cambios solicitados»</button></div>
        <p class="ed-error" data-estado-msg aria-live="polite"></p>
      </div>`;
    dlgV.showModal();
  }
  dlgV.addEventListener('click', async (e) => {
    if (e.target.closest('[data-corregir]')) { dlgV.close(); ed.elegir(grandes[0].m); return; }
    if (e.target.closest('[data-igual]')) return avisoGrandes(2);
    if (e.target.closest('[data-igual2]')) return formPasar();
    const b = e.target.closest('[data-reabrir]'); if (!b) return;
    b.disabled = true; b.textContent = 'Cambiando…';
    try { await cambiarEstado(info.id, 'editar'); dlgV.close(); await abrir(info.id); ed.aviso('El proyecto está en «Cambios solicitados»: ya puedes editarlo.'); }
    catch (err) { $('[data-estado-msg]', dlgV).textContent = err.message; b.disabled = false; b.textContent = 'Reintentar'; }
  });
  function formPasar() {
    $('.ed-dlg-cuerpo', dlgV).innerHTML = `
      <form id="form-version" class="ed-form">
        <p class="ed-ayuda">Se guarda el modelo como <b>borrador</b> de <b>${esc(info.raw.titulo)}</b>. <b>El cliente no lo ve todavía</b>: lo revisas en el portal del estudio (luz, movimientos, materiales) y desde ahí lo publicas.</p>
        <label class="ed-campo"><span>Nota para ti (opcional, el cliente no la ve)</span><textarea id="v-msg" rows="2" placeholder="Ej: Esquinero con la puerta giratoria; falta revisar la luz."></textarea></label>
        <div class="ed-botones"><button type="submit" class="ed-primario" id="v-enviar">Pasar al estudio</button><button type="button" data-cerrar>Cancelar</button></div>
        <div id="v-resultado"></div>
      </form>`;
    if (!dlgV.open) dlgV.showModal();
    $('#v-msg').focus();
  }
  dlgV.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) dlgV.close(); });
  dlgV.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nota = $('#v-msg').value.trim();
    const btn = e.submitter; btn.disabled = true; btn.textContent = 'Guardando…';
    const out = $('#v-resultado');
    try {
      // 1) Se lee lo último del repo (por si se editó en Decap o en el estudio) y se arma el borrador sobre eso.
      const modelo = ed.modelo();
      const { raw: repo, sha } = await leerProyecto(info.id);
      const raw = conBorrador(repo); // copia de trabajo: lo publicado más el borrador anterior
      raw.modulos = modelo.modulos.map(enRaw);
      if (modelo.tapacanto) raw.tapacanto = JSON.stringify(modelo.tapacanto); else delete raw.tapacanto;
      raw.colores = modelo.colores || {};
      raw.union_cubierta = modelo.union_cubierta === '45' ? '45' : '90'; // unión del rincón de la cubierta del esquinero
      if (modelo.cubierta_cortes && (Object.keys(modelo.cubierta_cortes.mover || {}).length || (modelo.cubierta_cortes.extra || []).length || Object.keys(modelo.cubierta_cortes.recortes || {}).length || (modelo.cubierta_cortes.lineas || []).length)) raw.cubierta_cortes = JSON.stringify(modelo.cubierta_cortes); else delete raw.cubierta_cortes;
      if (modelo.cubierta_cotas && Object.keys(modelo.cubierta_cotas).length) raw.cubierta_cotas = JSON.stringify(modelo.cubierta_cotas); else delete raw.cubierta_cotas; // medidas corridas en la lámina
      if (modelo.cubierta_fusiones?.length) raw.cubierta_fusiones = JSON.stringify(modelo.cubierta_fusiones); else delete raw.cubierta_fusiones; // cortes de cubierta unidos en el estudio
      if (+modelo.personas_cocina === 2) raw.personas_cocina = 2; else delete raw.personas_cocina; // revisión de la cocina
      if (modelo.recorrido) raw.recorrido = JSON.stringify(modelo.recorrido); else delete raw.recorrido; // paso y aperturas
      raw.objetos = modelo.objetos || [];
      raw.despiece = despiece(modelo); // cantidades de materiales y herrajes: el Worker las cotiza
      // gastos fijos de cada proyecto (dueño, 2026-11-30): la primera vez que se publica se agregan a «Costos internos»
      // los que falten; después se cambian o borran en Proyectos de clientes y no vuelven solos
      let gastosNuevos = [];
      if (!raw.gastos_fijos) {
        const cfg = await leerPrecios().catch(() => null);
        if (cfg?.gastos_proyecto?.length) {
          gastosNuevos = gastosQueFaltan(raw.costos, cfg.gastos_proyecto);
          raw.costos = [...(raw.costos || []), ...gastosNuevos];
          raw.gastos_fijos = true;
        }
      }
      const notaGastos = gastosNuevos.length ? `<p class="ed-ayuda">Se agregaron a «Costos internos» los gastos fijos que faltaban: ${gastosNuevos.map((g) => esc(g.item)).join(', ')}.</p>` : '';
      // planchas enteras por melamina (optimizador); «frente» queda sin resolver (la elige el cliente) y con veta fija
      raw.despiece.planchas = optimizarDespiece(raw.despiece).map((g) => ({ material: g.material, espesor: g.espesor, planchas: g.planchas, m2: Math.round(g.m2Piezas * 100) / 100 }));
      // melaminas que se pueden girar en la plancha (unicolor): el Worker re-optimiza las planchas de los muebles elegidos
      raw.despiece.libres = (window.MELAMINAS || []).filter((x) => /unicolor/i.test(x.linea || '')).map((x) => x.id);
      const { variantes, esquinas } = variantesEsquineros(modelo);
      raw.despiece.repisas_op = opcionesRepisas(modelo, despiece); // repisas que el cliente puede sumar en el portal
      if (Object.keys(variantes).length) { raw.despiece.variantes_esquinero = variantes; raw.despiece.esquinas = esquinas; }
      // espacio: muros y etiquetas del editor; se conservan los datos que solo viven en Decap (fotos, etc.)
      if (modelo.espacio) raw.espacio = { ...(raw.espacio || {}), ...modelo.espacio };
      raw.opciones = { ...(raw.opciones || {}), melamina_inicial: modelo.frente || raw.opciones?.melamina_inicial };
      if (modelo.cubierta_inicial) raw.opciones.cubierta_inicial = modelo.cubierta_inicial; else delete raw.opciones.cubierta_inicial;
      const borrador = Object.fromEntries(CLAVES_BORRADOR.map((k) => [k, raw[k] ?? null]));
      const selFirma = info.cliente?.firma || info.borrador?.sel_firma; // la elección del cliente que este modelo ya incluye
      repo.borrador = { ...borrador, ...(selFirma ? { sel_firma: selFirma } : {}), ...(nota ? { nota } : {}), fecha: new Date().toISOString() };
      const { sha: nuevo, commit } = await escribirProyecto(info.id, repo, sha, `Proyecto: «${info.id}» pasado al estudio${grandes.length ? ` · ${grandes.length} piezas más grandes que la plancha, confirmadas` : ''}${nota ? ` · ${nota}` : ''}`.slice(0, 200));
      info = { ...info, raw: conBorrador(repo), borrador: repo.borrador, sha: nuevo };
      ed.abrir(info.raw, info, { conservarVista: true });
      pintarBarra();
      btn.textContent = 'Pasado al estudio';
      out.innerHTML = `<p class="ed-ok">Borrador guardado (commit ${commit}). El cliente no lo ve. Ábrelo en el portal del estudio para revisarlo y publicarlo.</p>${notaGastos}
        <a class="ed-primario" href="${window.DM.base}/proyectos/#estudio/${encodeURIComponent(info.id)}" target="_blank" rel="noopener">Abrir en el estudio</a>`;
    } catch (err) {
      out.innerHTML = `<p class="ed-error">${esc(err.message)}</p>`;
      btn.disabled = false; btn.textContent = 'Reintentar';
    }
  });

  const pedido = new URLSearchParams(location.search).get('p'); // «Editor» desde el estudio: abre ese proyecto
  pintarBarra();
  if (pedido && tokenGitHub()) setTimeout(() => abrir(pedido).catch((e) => ed.aviso(e.message)), 0);
  return { get info() { return info; }, abrir };
}
