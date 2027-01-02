// Aplicación del portal de clientes (después de entrar con la clave, en modo demo o como estudio).
import { clp } from '../cart.js';
import { iniciarPanelMovil } from './panel-movil.js'; // panel deslizable en el celular
import { createScene } from './escena-css.js'; // CSS 3D: sin WebGL ni Three.js
import { iconoBorde } from '../editor/modelo.js';
import { esCholguanZocalo } from '../editor/zocalo.js';
import { frenteDe, nombreFila } from '../editor/secciones.js';
import { SOLUCIONES } from '../editor/esquinero.js';
import { repisasEditables } from '../editor/repisas.js';
import { evaluarCocina } from '../editor/reglas-cocina.js';
import { BLANCA, RETIRADAS, fondoCub } from '../editor/colores.js';
import { melaminasDelPortal } from './catalogo.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fecha = (t) => new Date(t).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

// Alto real de la cabecera (.site-header) en la variable --hdr-h; el portal (.papp) ocupa el resto de la pantalla
function ajustarCabecera() {
  const h = document.querySelector('.site-header'); if (!h) return;
  const poner = () => document.documentElement.style.setProperty('--hdr-h', `${h.offsetHeight}px`);
  poner(); new ResizeObserver(poner).observe(h);
}

export async function startApp(api, cargador = {}) {
  const avanza = cargador.avanzar || (() => {}); // hitos del cargador del portal (logo que se llena)
  document.querySelector('[data-portal]').hidden = true;
  $('#papp').hidden = false;
  ajustarCabecera(); // la altura de la cabecera (.site-header) cambia con el anticipo: el portal se mide contra ella
  iniciarPanelMovil();
  document.body.classList.add('in-app');

  const isOwner = api.mode === 'owner';
  const [proyecto, catalogo, bordes, despacho] = await Promise.all([
    api.proyecto(),
    fetch(`${window.DM.base}/assets/data/melaminas.json`).then((r) => r.json()).catch(() => []),
    fetch(`${window.DM.base}/assets/data/bordes.json`).then((r) => r.json()).catch(() => []),
    fetch(`${window.DM.base}/assets/data/despacho.json`).then((r) => r.json()).catch(() => null),
  ]);
  avanza(55);
  (proyecto.modulos || []).forEach((m, i) => { if (!m.id) m.id = `m${i}`; }); // el ejemplo no trae ids: se usa el mismo que arma el dibujo
  // comunas con despacho: lista cerrada en «Mis datos» (así el nombre siempre calza con la tabla de despacho)
  const OTRA = 'Otra (fuera de Santiago)';
  const comunasDesp = [...(despacho?.comunas || [])].map((c) => c.nombre).sort((a, b) => a.localeCompare(b, 'es'));
  $('#pf-comuna').insertAdjacentHTML('beforeend', comunasDesp.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('') + `<option value="${OTRA}">${OTRA} · despacho a coordinar</option>`);
  // una comuna guardada antes (escrita a mano) se lleva a la de la lista, o a «Otra»
  const normCom = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const comunaDeLista = (v) => (!String(v || '').trim() ? '' : comunasDesp.find((n) => normCom(n) === normCom(v)) || OTRA);

  // ----- opciones disponibles
  const permitidas = proyecto.opciones?.melaminas?.length ? new Set(proyecto.opciones.melaminas) : null;
  // Con la lista de links (Worker): una melamina por nombre y las sin link o sin stock apagadas (ver catalogo.js).
  // Con un Worker anterior no llega esa lista: sin plancha en la configuración de precios no se muestra.
  const conLink = Array.isArray(proyecto.opciones?.con_link) ? new Set(proyecto.opciones.con_link) : null;
  const conPlancha = proyecto.opciones?.con_plancha?.length ? new Set(proyecto.opciones.con_plancha) : null;
  const usada = new Set([proyecto.opciones?.melamina_inicial, proyecto.seleccion?.melamina, ...Object.values(proyecto.seleccion?.materiales || {})]);
  // las blancas retiradas solo aparecen si un proyecto publicado antes todavía las usa como general
  const candidatas = catalogo.filter((m) => (!permitidas || permitidas.has(m.id)) && (conLink || !conPlancha || conPlancha.has(m.id) || usada.has(m.id)) && (!RETIRADAS.has(m.id) || usada.has(m.id)));
  const sinStock = new Set(proyecto.opciones?.sin_stock || []); // sin stock en Imperial ni Homecenter
  const { melaminas, bloqueadas } = conLink ? melaminasDelPortal(candidatas, { conLink, sinStock, usadas: usada }) : { melaminas: candidatas, bloqueadas: sinStock };
  const tiradores = proyecto.opciones?.tiradores || [];
  const cubiertas = proyecto.opciones?.cubiertas || [];
  const byId = (list, id) => list.find((x) => x.id === id);

  // En el estudio con borrador del editor (dueño, 2026-12-10): la elección del cliente que el editor ya incorporó no se
  // pone encima, o taparía lo que se borró o cambió ahí. Lo que el cliente cambie después sí manda.
  let yaIncluido = null, soloNuevo = (s) => s;
  if (isOwner && proyecto.borrador) {
    try {
      const E = await import('../editor/proyecto.js');
      const { raw } = await E.leerProyecto(proyecto.id);
      yaIncluido = E.incorporada(raw.borrador, E.firmaMat(proyecto.seleccion));
      soloNuevo = E.soloNuevo;
    } catch (e) { console.warn('Borrador del editor', e); }
  }
  const armarSel = (proyecto) => { // la elección del cliente según el proyecto (el estudio la vuelve a armar cuando el cliente cambia algo)
    const s = proyecto.borrador ? soloNuevo(proyecto.seleccion, yaIncluido) : proyecto.seleccion; // al publicar o descartar el borrador vuelve todo
    return {
    // la melamina sigue a la del editor (melamina_inicial) salvo que el cliente haya elegido otra después de la
    // última publicación (melamina_propia); mover un mueble o elegir la cubierta no la fija
    melamina: (s?.melamina_propia && s.melamina) || proyecto.opciones?.melamina_inicial || proyecto.seleccion?.melamina || melaminas.find((m) => m.tipo === 'madera' && !bloqueadas.has(m.id))?.id || melaminas.find((m) => !bloqueadas.has(m.id))?.id || '',
    ...(s?.melamina_propia ? { melamina_propia: true } : {}),
    tirador: proyecto.seleccion?.tirador || tiradores[0]?.id || '',
    // la cubierta sigue a la del editor (cubierta_inicial) salvo que el cliente haya elegido otra después de la última publicación
    cubierta: (proyecto.seleccion?.cubierta_propia && proyecto.seleccion.cubierta) || cubiertas.find((c) => c.id === proyecto.opciones?.cubierta_inicial && !c.no_disponible)?.id || proyecto.seleccion?.cubierta || (cubiertas.find((c) => !c.no_disponible) || cubiertas[0])?.id || '',
    ...(proyecto.seleccion?.cubierta_propia ? { cubierta_propia: true } : {}),
    borde: proyecto.seleccion?.borde || bordes[0]?.id || '',
    materiales: { ...(s?.materiales || {}) }, // color propio por pieza: { "idMódulo|pieza": idMelamina }
    // muebles que el cliente quiere cotizar (vacío = todos); si ya aprobó, los aprobados
    modulos: [...(proyecto.aprobacion?.modulos || proyecto.seleccion?.modulos || [])],
    esquineros: { ...(s?.esquineros || {}) }, // tipo de esquina elegido en cada esquinero
    repisas: { ...(proyecto.seleccion?.repisas || {}) }, // repisas por sección: { 'idMueble|col|fila': cantidad }
    cubiertas_mueble: { ...(proyecto.seleccion?.cubiertas_mueble || {}) }, // cubierta elegida solo para un mueble: { idMódulo: idCubierta }
    ...(s?.union_cubierta ? { union_cubierta: s.union_cubierta } : {}), // unión del rincón de la cubierta
    cubiertas_cotizar: [...(proyecto.seleccion?.cubiertas_cotizar || [])].slice(0, 3), // hasta 3 colores guardados para cotizar la cubierta
    };
  };
  const sel = armarSel(proyecto);
  // modulos: los muebles elegidos para cotizar (vacío = todos); los demás no se dibujan
  const resolved = () => ({ melamina: byId(melaminas, sel.melamina), tirador: byId(tiradores, sel.tirador), cubierta: byId(cubiertas, sel.cubierta), cubiertas, cubierta_propia: !!sel.cubierta_propia, cubiertas_mueble: sel.cubiertas_mueble, borde: byId(bordes, sel.borde), materiales: sel.materiales, modulos: sel.modulos });
  const aprobado = () => !!proyecto.aprobacion || !!proyecto.congelado;

  // ----- cabecera
  const estados = { propuesta: 'Propuesta', cambios: 'Cambios solicitados', aprobado: 'Aprobado', fabricacion: 'En fabricación', entregado: 'Entregado' };
  $('#ptitle').textContent = proyecto.titulo;
  const paintMeta = () => { $('#pmeta').textContent = `${isOwner ? 'Vista del estudio · ' : ''}Propuesta v${proyecto.version || 1} · ${estados[proyecto.estado] || ''}`; };
  paintMeta();
  $('#pclient').textContent = proyecto.cliente?.nombre || '';
  if (proyecto.vigencia) $('#pvalid').textContent = `Precio válido hasta el ${new Date(proyecto.vigencia + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  $('#pdemo').hidden = api.mode !== 'demo';
  $('#pcond').textContent = proyecto.condiciones || '';
  $('#papcond').textContent = proyecto.condiciones || '';

  // ----- escena
  const scene = createScene($('#pcanvas'));
  // pieza del modelo bajo el puntero (la busca la escena, pinte quien pinte)
  const bajo = (x, y) => scene.bajo(x, y);
  scene.setProject(proyecto, resolved(), catalogo);
  document.querySelector('[data-tool="solo"]')?.setAttribute('aria-pressed', String(scene.soloMuebles));
  $('#ploading').remove();
  avanza(80);
  // Estudio (dueño, 2026-12-09): borrador del editor, luz y sombra y publicación; solo con la sesión del estudio
  if (isOwner) import('./panel-ancho.js').then((m) => m.iniciarAnchoPanel($('#papp'))); // el estudio agranda o achica el panel
  // Línea de versiones (dueño, 2026-12-15): la misma escena cambia al modelo de un cambio anterior; solo lectura, sin precio
  if (isOwner && api.mode === 'owner') import('./estudio-versiones.js').then((m) => m.iniciarVersiones({ proyecto, escena: document.querySelector('.papp-stage'), barra: document.querySelector('.ptools'),
    mostrar: (k) => scene.setProject({ ...proyecto, ...k }, resolved(), catalogo), restaurar: () => scene.setProject(proyecto, resolved(), catalogo), aviso: (t) => status(t, true) })).catch(() => {});
  // Estudio al estilo de Google Earth (dueño, 2026-12-15): cabecera única, riel de modos y árbol «Contenido del proyecto»
  if (isOwner && api.mode === 'owner') import('./estudio-earth.js').then((m) => m.iniciarEstudioEarth({ papp: $('#papp'), side: document.querySelector('.papp-side'), proyecto,
    enfocar: (mid) => { scene.enfocar(mid); mostrarFoco(); }, desenfocar: () => { scene.desenfocar(); mostrarFoco(); }, foco: () => scene.foco })).catch((e) => console.warn('Estudio Earth', e));
  if (isOwner) import('./estudio-panel.js').then((m) => m.iniciarPanelEstudio({ api, proyecto, refrescar: () => scene.setProject(proyecto, resolved(), catalogo), caja: $('#pestudio'), cotizacion: () => lastQuote,
    piezas: () => sel.materiales,
    insumosCaja: $('#pinsumos'), foco: () => scene.foco, recotizar: () => schedule(),
    suave: () => scene.update(resolved()), // repinta sin mover la cámara (luces)
    materiales: { melaminas: melaminas.filter((m) => !bloqueadas.has(m.id)), cubiertas: cubiertas.filter((c) => !c.no_disponible), actual: () => ({ melamina: proyecto.opciones?.melamina_inicial || sel.melamina }),
      // melamina o cubierta con la que parte el cliente (si él ya eligió otra, la suya manda)
      aplicar: (que, id) => { proyecto.opciones = { ...(proyecto.opciones || {}), [que === 'melamina' ? 'melamina_inicial' : 'cubierta_inicial']: id };
        if (que === 'melamina' && !sel.melamina_propia && id) sel.melamina = id; if (que === 'cubierta' && !sel.cubierta_propia && id) sel.cubierta = id;
        scene.update(resolved()); schedule(); } } })).catch((e) => console.warn('Panel del estudio', e));

  // ----- listas de opciones
  const tipos = [['*', 'Todas'], ['madera', 'Maderas'], ['unicolor', 'Unicolor'], ['fantasia', 'Fantasía']]
    .filter(([t]) => t === '*' || melaminas.some((m) => m.tipo === t));
  $('#melfilters').innerHTML = tipos.map(([t, n], i) => `<button type="button" data-f="${t}" aria-pressed="${i === 0}">${n}</button>`).join('');
  $('#melfilters').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#melfilters').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#mellist').querySelectorAll('[data-t]').forEach((x) => { x.hidden = b.dataset.f !== '*' && x.dataset.t !== b.dataset.f; });
  });
  $('#mellist').innerHTML = melaminas.length ? melaminas.map((m) => `
    <button type="button" class="sw2${bloqueadas.has(m.id) ? ' bloqueada' : ''}" data-id="${esc(m.id)}" data-t="${esc(m.tipo)}" aria-pressed="false"${bloqueadas.has(m.id) ? ' aria-disabled="true"' : ''} title="${esc(m.nombre)}${m.textura && !m.nombre.endsWith(m.textura) ? ' · ' + esc(m.textura) : ''}${bloqueadas.has(m.id) ? ' · sin stock por ahora' : ''}">
      <i style="${m.tipo === 'unicolor' ? `background:${esc(m.hex)}` : `background:${esc(m.hex)} url('${esc(m.imagen)}') center/cover`}"></i>
      <span>${esc(m.nombre)}</span>
    </button>`).join('') : '<p class="small muted">Catálogo de melaminas en preparación.</p>';
  const optRow = (o, kind) => `
    <button type="button" class="opt" data-id="${esc(o.id)}" data-kind="${kind}" aria-pressed="false">
      <i style="background:${esc(o.color || '#333')}">${o.forma === 'sin' ? '∅' : ''}</i><span>${esc(o.nombre)}</span>
    </button>`;
  $('#tirlist').innerHTML = tiradores.map((t) => optRow(t, 'tirador')).join('');
  // Cubiertas: material, resistencia al calor y a manchas y sus características; las que el diseño no permite
  // (vuelo o lavaplatos bajo cubierta, según las reglas del material) se ven pero no se pueden elegir
  const NIVEL = { baja: 'baja', media: 'media', alta: 'alta' };
  // con más de 100 colores (laminados Arredondo) se filtra por material y por texto (nombre, código o terminación)
  const cubAbiertos = new Set(); // materiales de cubierta desplegados (se recuerdan al repintar)
  let cubQ = '', cubMatF = '', cubMueble = null; // cubMueble: mueble cuya cubierta se tocó en el modelo (el color elegido vale solo para él)
  const cubActiva = () => { const m = cubMueble && (proyecto.modulos || []).find((x) => x.id === cubMueble); return m ? sel.cubiertas_mueble?.[cubMueble] || (!sel.cubierta_propia && m.cubierta_mat) || sel.cubierta : sel.cubierta; };
  // Cubiertas solo de catálogo (dueño, 2026-12-05): el color se elige para ver el modelo; no cambia el valor
  $('#cublist')?.insertAdjacentHTML('beforebegin', '<div class="cub-cotizar" id="cub-cotizar"></div>');
  if (proyecto.cubiertas_solo_catalogo) $('#cublist')?.insertAdjacentHTML('beforebegin', '<p class="small cub-aviso-cat"><b>Solo para presentación.</b> El color de la cubierta no cambia el valor de tu propuesta, que corresponde al trabajo de los muebles. Cuando elijas tu color, cotizamos la cubierta aparte con los planos.</p>');
  // Título corto por tipo y empresa (dueño, 2026-12-05): «Granitos-Brescia», «Postformado-Arredondo»; primero se ordena por empresa
  const quitaTil = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const tipoCub = (n) => { const t = quitaTil(n); return /silestone/.test(t) ? 'Silestone' : /granito/.test(t) ? 'Granitos' : /cuarzo/.test(t) ? 'Cuarzos' : /marmol/.test(t) ? 'Mármoles' : /sinterizad/.test(t) ? 'Sinterizados' : /postformad/.test(t) ? 'Postformado' : /compacto|fenolic/.test(t) ? 'HPL compacto' : /madera|alistonado/.test(t) ? 'Maderas' : /solid surface|superficie/.test(t) ? 'Solid surface' : String(n || 'Otras'); };
  const empCub = (c) => String(c.fabricante || '').replace(/^cubiertas\s+/i, '').trim();
  const tituloCub = (c) => [tipoCub(c.material), empCub(c)].filter(Boolean).join('-');
  const ordenCub = (a, b) => { const x = empCub(byMat(a)), y = empCub(byMat(b)); return (!x - !y) || x.localeCompare(y, 'es') || tipoCub(a).localeCompare(tipoCub(b), 'es'); };
  const byMat = (m) => cubiertas.find((c) => c.material === m) || {};
  const gruposCub = (lista) => [...new Set(lista.map((c) => c.material || ''))].sort(ordenCub);
  const matsCub = gruposCub(cubiertas.filter((c) => c.material));
  if (matsCub.length > 1 || cubiertas.length > 12) {
    $('#cublist').insertAdjacentHTML('beforebegin', `<div class="cub-filtros"><input type="search" id="cub-buscar" placeholder="Buscar color, código o terminación…" aria-label="Buscar color de cubierta">
      <select id="cub-mat" aria-label="Material de la cubierta"><option value="">Todos los materiales</option>${matsCub.map((x) => `<option value="${esc(x)}">${esc(tituloCub(byMat(x)))}</option>`).join('')}</select><small class="muted" id="cub-cuenta"></small></div>`);
    $('#cub-buscar').addEventListener('input', (e) => { cubQ = e.target.value.trim().toLowerCase(); pintarCubiertas(); });
    $('#cub-mat').addEventListener('change', (e) => { cubMatF = e.target.value; pintarCubiertas(); });
  }
  const marcarCub = () => { document.querySelectorAll('#cublist [data-id]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === cubActiva()))); const c = byId(cubiertas, cubActiva()), box = $('#cub-detalle'); if (box) box.innerHTML = c ? `<b>${esc(c.nombre)}</b>${[c.codigo, c.terminacion, c.formato].filter(Boolean).length ? ` · ${esc([c.codigo, c.terminacion, c.formato].filter(Boolean).join(' · '))}` : ''}${c.descripcion ? `<br>${esc(c.descripcion)}` : ''}${(c.avisos || []).map((a) => `<br><span class="cub-aviso">${esc(a)}</span>`).join('')}` : ''; };
  $('#cublist').addEventListener('toggle', (e) => { const g = e.target?.dataset?.g; if (g !== undefined) e.target.open ? cubAbiertos.add(g) : cubAbiertos.delete(g); }, true);
  function pintarCubiertas() {
    const lista = cubiertas.filter((c) => (!cubMatF || c.material === cubMatF) && (!cubQ || `${c.nombre} ${c.codigo || ''} ${c.terminacion || ''}`.toLowerCase().includes(cubQ)));
    if ($('#cub-cuenta')) $('#cub-cuenta').textContent = `${lista.length} de ${cubiertas.length} colores`;
    // como las melaminas: cada color en una esfera; al comienzo de cada material, lo que comparten sus colores
    const grupos = gruposCub(lista);
    $('#cublist').innerHTML = grupos.map((g) => {
      const cs = lista.filter((c) => (c.material || '') === g), r = cs[0];
      const nivel = [r.calor && `Calor: ${NIVEL[r.calor] || r.calor}`, r.manchas && `Manchas: ${NIVEL[r.manchas] || r.manchas}`].filter(Boolean).join(' · ');
      const abre = cubAbiertos.has(g) || cubQ || cubMatF || cs.some((c) => c.id === cubActiva()) ? ' open' : ''; // submenú: cerrado salvo el que tiene la cubierta elegida o lo buscado
      return `<details class="cub-grupo" data-g="${esc(g)}"${abre}><summary class="cub-grupo-tit"><span>${esc(g ? tituloCub(r) : 'Otras')}</span><small>${cs.length} colores</small></summary>
        ${nivel ? `<p class="small cub-grupo-info">${esc(nivel)}</p>` : ''}${r.caracteristicas ? `<p class="small muted cub-grupo-info">${esc(r.caracteristicas)}</p>` : ''}
        <div class="swgrid">${cs.map((c) => { const det = [c.codigo, c.terminacion, c.formato, c.descripcion].filter(Boolean).join(' · '), no = c.no_disponible;
          return `<button type="button" class="sw2${no ? ' bloqueada no-sirve' : ''}" data-id="${esc(c.id)}" aria-pressed="false"${no ? ' aria-disabled="true"' : ''} title="${esc(c.nombre)}${det ? ' · ' + esc(det) : ''}${no ? ' · ' + esc(no) : ''}">
            <i style="background:${esc(fondoCub(c, 'cover'))}"></i><span>${esc(c.nombre)}</span></button>`; }).join('')}</div></details>`;
    }).join('') || '<p class="small muted">Ningún color coincide.</p>';
    marcarCub();
    pintarCubMuebles();
  }
  // Cubierta de cada mueble (dueño, 2026-12-03): una fila por mueble con cubierta y un menú con los materiales que se pueden elegir
  const cubDe = (m) => sel.cubiertas_mueble?.[m.id] || (!sel.cubierta_propia && m.cubierta_mat) || sel.cubierta;
  function pintarCubMuebles() {
    const box = $('#cubmuebles'); if (!box) return;
    const quiere = sel.modulos.length ? new Set(sel.modulos) : null;
    const ms = (proyecto.modulos || []).filter((m, i) => m.cubierta && !m.artefacto && (!quiere || quiere.has(m.id || `m${i}`)));
    if (!ms.length || !cubiertas.length) { box.innerHTML = ''; return; }
    const fijo = aprobado() && !isOwner;
    const grupos = gruposCub(cubiertas);
    const ops = (actual) => grupos.map((g) => `<optgroup label="${esc(g ? tituloCub(byMat(g)) : 'Otras')}">${cubiertas.filter((c) => (c.material || '') === g).map((c) => `<option value="${esc(c.id)}"${c.id === actual ? ' selected' : ''}${c.no_disponible && c.id !== actual ? ' disabled' : ''}>${esc(c.nombre)}${c.no_disponible && c.id !== actual ? ' (no sirve para este diseño)' : ''}</option>`).join('')}</optgroup>`).join('');
    const nom = (id) => { const c = byId(cubiertas, id); return c ? tituloCub(c) : ''; };
    box.innerHTML = `<h2 class="eyebrow">Cubierta de cada mueble</h2>
      <p class="small muted">Elige el material de cada cubierta; cada una se cotiza con el suyo.</p>
      <div class="cub-muebles">${ms.map((m) => { const id = cubDe(m); return `<label class="cub-mueble"><span><b>${esc(m.nombre || 'Mueble')}</b><small class="muted">${esc(nom(id))}</small></span>
        <select data-cub-mueble="${esc(m.id)}"${fijo ? ' disabled' : ''} aria-label="Cubierta de ${esc(m.nombre || 'mueble')}">${ops(id)}</select></label>`; }).join('')}</div>`;
  }
  // Cubiertas a cotizar (dueño, 2026-12-10): cada color que el cliente elige queda guardado aquí (hasta 3) para
  // probarlos de nuevo con un toque; la «×» de la esquina (al pasar el mouse) lo quita
  const MAX_COTIZAR = 3;
  // aprobada la propuesta, mandan las que quedaron en la aprobación
  const favoritas = () => (proyecto.aprobacion?.cubiertas_cotizar || sel.cubiertas_cotizar || []).filter((id) => byId(cubiertas, id));
  const soloVer = () => isOwner && api.mode !== 'demo'; // en el estudio se ven y se prueban; las elige el cliente
  function pintarCotizar() {
    const box = $('#cub-cotizar'); if (!box) return;
    box.hidden = !cubiertas.length;
    const favs = favoritas(), fijo = soloVer() || (aprobado() && !isOwner);
    box.innerHTML = `<h2 class="eyebrow">Cubiertas a cotizar</h2>
      <p class="small muted">${soloVer() ? (favs.length ? 'Las que quiere cotizar el cliente. Tócalas para probarlas en el modelo.' : 'El cliente aún no guarda colores de cubierta.') : `Los colores que elijas quedan aquí (hasta ${MAX_COTIZAR}). Tócalos para compararlos en el modelo.`}</p>
      <div class="cub-favs">${favs.map((id) => { const c = byId(cubiertas, id); return `<span class="cub-fav">
        <button type="button" class="sw2" data-fav="${esc(id)}" aria-pressed="${id === cubActiva()}" title="${esc(c.nombre)}"><i style="background:${esc(fondoCub(c, 'cover'))}"></i><span>${esc(c.nombre)}</span></button>
        ${fijo ? '' : `<button type="button" class="cub-quitar" data-quitar="${esc(id)}" aria-label="Quitar ${esc(c.nombre)} de las cubiertas a cotizar" title="Quitar">×</button>`}</span>`; }).join('')}${'<span class="cub-fav vacia" aria-hidden="true"><i></i></span>'.repeat(Math.max(0, MAX_COTIZAR - favs.length))}</div>`;
  }
  function guardarFavorita(id) {
    const favs = favoritas();
    if (soloVer() || aprobado() || !byId(cubiertas, id) || favs.includes(id)) return;
    if (favs.length >= MAX_COTIZAR) { status(`Ya tienes ${MAX_COTIZAR} cubiertas para cotizar: quita una para guardar esta.`); return; }
    sel.cubiertas_cotizar = [...favs, id]; pintarCotizar();
  }
  let cubArrastrada = false; // tras arrastrar una esfera no se cuenta también como clic
  $('#cub-cotizar')?.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quitar]'), b = e.target.closest('[data-fav]'); if (!q && !b) return;
    if (q) {
      if (aprobado() && !isOwner) return;
      sel.cubiertas_cotizar = favoritas().filter((id) => id !== q.dataset.quitar); pintarCotizar(); schedule(); return;
    }
    const c = byId(cubiertas, b.dataset.fav);
    if (c?.no_disponible) { status(`${c.no_disponible} Elige otra o escríbenos.`); return; }
    if (b.dataset.fav !== cubActiva()) choose('cubierta', b.dataset.fav);
  });
  $('#cublist').addEventListener('click', (e) => {
    const b = e.target.closest('.sw2[data-id]'); if (!b) return;
    if (cubArrastrada) { cubArrastrada = false; return; }
    if (b.getAttribute('aria-disabled') === 'true') { status(`${byId(cubiertas, b.dataset.id)?.no_disponible || 'Esta opción no está disponible.'} Elige otra o escríbenos.`); return; }
    choose('cubierta', b.dataset.id);
  });
  // Arrastrar una esfera de cubierta y soltarla sobre la cubierta de un mueble: cambia solo la de ese mueble (dueño, 2026-12-03)
  $('#cublist').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.sw2[data-id]'); if (!b || e.button > 0 || b.getAttribute('aria-disabled') === 'true') return;
    const id = b.dataset.id, x0 = e.clientX, y0 = e.clientY; let fantasma = null; cubArrastrada = false;
    const mover = (ev) => {
      if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
        if (ev.pointerType !== 'mouse' && Math.abs(ev.clientY - y0) > Math.abs(ev.clientX - x0)) return; // en táctil, deslizar vertical es desplazar la lista
        fantasma = document.createElement('i'); fantasma.className = 'pfantasma'; fantasma.style.cssText = b.querySelector('i').getAttribute('style'); document.body.append(fantasma); cubArrastrada = true;
      }
      if (fantasma) { fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px'; }
    };
    const soltar = (ev) => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
      if (!fantasma) return;
      fantasma.remove(); setTimeout(() => { cubArrastrada = false; }, 0);
      if (aprobado() && !isOwner) { status('La propuesta ya fue aprobada. Para cambios, escríbenos en la conversación.'); return; }
      const ref = (bajo(ev.clientX, ev.clientY).ref || '').split('|'), mid = ref[1] === 'cubierta' ? ref[0] : null;
      const m = mid && (proyecto.modulos || []).find((x) => x.id === mid && x.cubierta && !x.artefacto);
      if (!m) { status('Suelta la cubierta sobre la cubierta de un mueble.'); return; }
      sel.cubiertas_mueble = { ...sel.cubiertas_mueble, [mid]: id }; cubMueble = mid; guardarFavorita(id);
      pintarAlcanceCub(); paintSelection(); scene.update(resolved()); schedule();
      status(`Cubierta ${byId(cubiertas, id)?.nombre || ''} en «${m.nombre || 'el mueble'}».`);
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
  });
  $('#cubmuebles')?.addEventListener('change', (e) => {
    const s = e.target.closest('select[data-cub-mueble]'); if (!s) return;
    if (aprobado() && !isOwner) { status('La propuesta ya fue aprobada. Para cambios, escríbenos en la conversación.'); pintarCubMuebles(); return; }
    const mid = s.dataset.cubMueble, m = (proyecto.modulos || []).find((x) => x.id === mid), nueva = { ...sel.cubiertas_mueble };
    if (s.value === sel.cubierta && !(m?.cubierta_mat && !sel.cubierta_propia)) delete nueva[mid]; else nueva[mid] = s.value; // igual a la general = sin elección propia
    sel.cubiertas_mueble = nueva; guardarFavorita(s.value); paintSelection(); scene.update(resolved()); schedule();
  });
  pintarAlcanceCub();
  // Bordes de cubierta: foto si la hay; si no, el ícono del perfil
  $('#bordelist').innerHTML = bordes.map((b) => `
    <button type="button" class="opt opt-borde" data-id="${esc(b.id)}" data-kind="borde" aria-pressed="false">
      ${b.imagen ? `<img src="${esc(b.imagen)}" alt="" loading="lazy">` : `<i class="borde-ico">${iconoBorde(b.perfil)}</i>`}<span>${esc(b.nombre)}</span>
    </button>`).join('');
  $('#bordetit').hidden = !bordes.length;
  $('#preclist').innerHTML = (proyecto.recomendados || []).map((r) => `
    <a class="opt" href="${esc(r.url)}" target="_blank" rel="noopener"><i class="mono">${esc((r.tipo || '').slice(0, 3))}</i><span>${esc(r.nombre)}${r.medida ? ` · ${esc(r.medida)}` : ''} ↗</span></a>`).join('') || '<p class="small muted">Sin recomendaciones.</p>';
  pintarMedidas();

  function paintSelection() {
    document.querySelectorAll('#mellist [data-id]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === sel.melamina)));
    document.querySelectorAll('.opt[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === sel[b.dataset.kind])));
    marcarCub(); pintarCubMuebles(); pintarCotizar();
    const r = resolved();
    $('#psel').innerHTML = [
      r.melamina && `Melamina: <b>${esc(r.melamina.nombre)}</b>`,
      r.tirador && `Tirador: <b>${esc(r.tirador.nombre)}</b>`,
      r.cubierta && `Cubierta: <b>${esc(r.cubierta.nombre)}</b>`,
      r.borde && `Borde: <b>${esc(r.borde.nombre)}</b>`,
      Object.keys(sel.materiales).length && `<b>${Object.keys(sel.materiales).length}</b> pieza${Object.keys(sel.materiales).length > 1 ? 's' : ''} con color propio`,
    ].filter(Boolean).join(' · ');
    pintarPiezas();
  }

  // ----- color por pieza (como el visor de materiales del estudio): tocar una pieza y luego un color,
  // o arrastrar un color sobre la pieza. Tocar un color sin pieza elegida cambia todo el mueble.
  let piezaSel = null; // "idMódulo|pieza"
  const modNombre = (id) => (proyecto.modulos || []).find((m, i) => (m.id || `m${i}`) === id)?.nombre || 'el mueble';
  const LADOS = { izq: 'Costado izquierdo', der: 'Costado derecho', piso: 'Base', techo: 'Techo', fondo: 'Fondo' };
  function nombrePieza(ref) {
    const [mid, ...r] = ref.split('|'), [k, a, b, c, i] = r;
    let n = r.join('|');
    if (k === 'cuerpo') n = LADOS[a] || 'Cuerpo';
    else if (k === 'zocalo') n = 'Zócalo';
    else if (k === 'f') {
      const tipo = frenteDe((proyecto.modulos || []).find((m, j) => (m.id || `m${j}`) === mid), +a, +b)?.tipo;
      const nom = { puerta: 'Puerta', puerta_doble: 'Puertas', cajon: 'Cajón', panel: 'Panel', abierto: 'Sección abierta' }[tipo] || 'Frente';
      n = c === 'rep' ? `Repisa ${+i + 1}` : c === 'div' ? 'Divisiones de la sección' : `${nom} (columna ${+a + 1}, ${nombreFila(+b)})`;
    }
    return `${n} · ${modNombre(mid)}`;
  }
  // Piezas que el cliente puede pintar: frentes, cuerpo, repisas, divisiones y zócalo (no tiradores, cubierta ni artefactos)
  const refPintable = (ref) => /^[^|]+\|(f\|\d+\|\d+(\|rep\|\d+|\|div)?|cuerpo\|(izq|der|piso|techo|fondo)|zocalo(\|(frente|frenteb|izq|der|atras|atrasb|a|b))?)$/.test(ref || '');
  function elegirPieza(ref) {
    piezaSel = ref; scene.seleccionar(ref);
    irA('personalizar', 'melamina');
    pintarPiezas();
  }
  // Placas del zócalo que puso el estudio en ese mueble (clave de la cara → material)
  function placasEstudio(mid) {
    const m = (proyecto.modulos || []).find((x, i) => (x.id || `m${i}`) === mid);
    return Object.entries(leerJSON(m?.materiales)).filter(([k]) => /^zocalo\|[a-z]+$/.test(k));
  }
  function aplicarPieza(ref, id) {
    if (aprobado() && !isOwner) { status('La propuesta ya fue aprobada. Para cambios, escríbenos en la conversación.'); return; }
    const [mid, ...resto] = ref.split('|'), pieza = resto.join('|'), placas = pieza.startsWith('zocalo') ? placasEstudio(mid) : [];
    if (placas.some(([k, v]) => k === pieza && esCholguanZocalo(v))) { status('Esa cara del zócalo es de cholguán: escríbenos si quieres cambiarla.'); return; }
    // tocar el pino de un zócalo con placas cambia sus placas de melamina (cada una se cotiza por separado)
    const refs = pieza === 'zocalo' && placas.length ? placas.filter(([, v]) => !esCholguanZocalo(v)).map(([k]) => `${mid}|${k}`) : [ref];
    for (const r of refs) { if (id) sel.materiales[r] = id; else delete sel.materiales[r]; }
    paintSelection(); scene.update(resolved()); schedule();
    status(id ? `${byId(melaminas, id)?.nombre || 'Color'} en ${nombrePieza(ref)}.` : `${nombrePieza(ref)}: vuelve al color general.`);
  }
  function pintarPiezas() {
    const box = $('#ppieza'); if (!box) return;
    const lista = Object.entries(sel.materiales);
    box.innerHTML = `
      ${piezaSel ? `<div class="ppieza-sel"><span>Pieza elegida: <b>${esc(nombrePieza(piezaSel))}</b><br><small>Toca un color para aplicarlo solo aquí.</small></span>
        <button type="button" data-pz="general">Color general</button><button type="button" data-pz="listo" aria-label="Terminar">✕</button></div>`
        : '<p class="small muted ppieza-ayuda">Toca un color y cambia <b>todo lo que ya tiene color o madera</b>; lo blanco se mantiene. Para cambiar <b>una pieza</b> (también una blanca), arrastra el color sobre ella o haz clic en ella y luego en el color. La cubierta se elige en su pestaña. <b>Doble clic</b> para comentar.</p>'}
      ${lista.length ? `<details class="ppieza-lista"><summary>${lista.length} pieza${lista.length > 1 ? 's' : ''} con color propio</summary>
        ${lista.map(([ref, id]) => `<div><i style="background:${esc(byId(catalogo, id)?.hex || '#999')}"></i><span>${esc(nombrePieza(ref))} · ${esc(byId(catalogo, id)?.nombre || id)}</span><button type="button" data-pz-quitar="${esc(ref)}">Quitar</button></div>`).join('')}
        <button type="button" data-pz="todas">Quitar todos los colores por pieza</button></details>` : ''}`;
  }
  $('#ppieza').addEventListener('click', (e) => {
    const q = e.target.closest('[data-pz-quitar]')?.dataset.pzQuitar;
    if (q) { aplicarPieza(q, null); return; }
    const a = e.target.closest('[data-pz]')?.dataset.pz;
    if (a === 'general' && piezaSel) aplicarPieza(piezaSel, null);
    if (a === 'listo') { piezaSel = null; scene.seleccionar(null); pintarPiezas(); }
    if (a === 'todas') { sel.materiales = {}; paintSelection(); scene.update(resolved()); schedule(); }
  });
  // Arrastrar un color desde la lista y soltarlo sobre una pieza del modelo
  let arrastrado = false;
  $('#mellist').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-id]'); if (!b || e.button > 0 || bloqueadas.has(b.dataset.id)) return;
    const id = b.dataset.id, x0 = e.clientX, y0 = e.clientY;
    let fantasma = null; arrastrado = false;
    const mover = (ev) => {
      if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
        if (ev.pointerType !== 'mouse' && Math.abs(ev.clientY - y0) > Math.abs(ev.clientX - x0)) return; // en táctil, deslizar vertical es desplazar la lista
        fantasma = document.createElement('i'); fantasma.className = 'pfantasma'; fantasma.style.cssText = b.querySelector('i').getAttribute('style'); document.body.append(fantasma);
        arrastrado = true;
      }
      if (fantasma) { fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px'; }
    };
    const soltar = (ev) => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
      if (!fantasma) return;
      fantasma.remove();
      const { ref } = bajo(ev.clientX, ev.clientY);
      if (refPintable(ref)) aplicarPieza(ref, id); else status('Suelta el color sobre una puerta, cajón, costado o repisa del mueble.');
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
  });
  paintSelection();

  // Medidas de los muebles como se ven (con el tipo de esquina elegido, los basales reacomodados)
  function pintarMedidas() { $('#pdims').innerHTML = (scene.modulos().length ? scene.modulos() : proyecto.modulos || []).map((m) => `<tr><th>${esc(m.nombre)}</th><td class="mono">${m.ancho} × ${m.profundidad} × ${m.alto} cm</td></tr>`).join(''); }
  // Unión de la cubierta en el rincón del esquinero (dueño, 2026-11-26): el cliente elige 90° (recta estándar) o 45°
  // (ingletada, continuidad de la veta) en la pestaña Cubierta; vale para todo el proyecto. Si el material elegido no la
  // permite, queda en 90°. El precio se recalcula al elegir (el Worker la cobra en la tira del rincón).
  function pintarUnion() {
    const box = $('#punion'); if (!box) return;
    const hay = (proyecto.modulos || []).some((m) => m.tipo === 'esquinero' && m.cubierta);
    box.hidden = !hay; if (!hay) return;
    const c = byId(cubiertas, sel.cubierta), permite = !c || c.union_45 !== false, fijo = aprobado() && !isOwner;
    const actual = permite && (sel.union_cubierta || proyecto.union_cubierta) === '45' ? '45' : '90';
    box.innerHTML = `<h2 class="eyebrow pbordes-tit">Unión en el rincón</h2>
      <div class="optlist">${[['90', 'Unión en 90°', 'Recta estándar', fijo], ['45', 'Unión en 45°', 'Corte diagonal, continuidad', fijo || !permite]].map(([v, t, d, off]) => `<button type="button" class="opt" data-union="${v}" aria-pressed="${actual === v}"${off ? ' disabled aria-disabled="true"' : ''}><i class="mono">${v}°</i><span><b>${t}</b><br><small class="muted">${d}</small></span></button>`).join('')}</div>
      <p class="small muted">${permite ? 'La de 45° une las dos alas de la cubierta en diagonal: se ve continua, pero cuesta más (mecanizado y material).' : 'Este material solo admite la unión en 90°.'}</p>`;
  }
  $('#punion')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-union]'); if (!b || b.disabled) return;
    if (aprobado() && !isOwner) { status('La propuesta ya fue aprobada. Para cambios, escríbenos en la conversación.'); return; }
    sel.union_cubierta = b.dataset.union === '45' ? '45' : '90'; pintarUnion(); schedule();
  });
  // Sello «Cocina revisada» (dueño, 2026-11-27): si la cocina que ve el cliente cumple la marcha adelante y ninguna
  // regla de diseño queda en rojo (las mismas reglas que revisa el editor, sin costos), un resumen corto.
  function pintarSello() {
    const box = $('#psello'); if (!box) return;
    let ev = null;
    try { ev = evaluarCocina({ modulos: scene.modulos().length ? scene.modulos() : proyecto.modulos || [], objetos: proyecto.objetos || [], espacio: proyecto.espacio, personas_cocina: proyecto.personas_cocina }, window.REGLAS_COCINA); } catch (e) { ev = null; }
    const R = (id) => ev?.reglas.find((r) => r.tipo === id), sec = R('secuencia');
    box.hidden = !ev || ev.rojos > 0 || sec?.nivel !== 'verde'; if (box.hidden) return;
    const m = (v) => `${(Math.round(v / 10) / 10).toString().replace('.', ',')} m`, pre = R('libre_entre'), tri = R('triangulo'), pas = R('pasillo');
    const items = ['Recorrido sin cruces: del refrigerador al lavaplatos, a preparar y a la cocción.',
      pre?.med != null && pre.nivel !== 'na' ? `${Math.round(pre.med)} cm de cubierta para preparar entre el lavaplatos y la cocción.` : '',
      tri?.med != null && tri.nivel !== 'na' ? `Triángulo de trabajo de ${m(tri.med)}.` : '',
      pas?.med != null && pas.nivel !== 'na' ? `Pasillo de trabajo de ${Math.round(pas.med)} cm.` : ''].filter(Boolean);
    box.innerHTML = `<p class="eyebrow" style="margin:0 0 6px">Cocina revisada con criterio de flujo de trabajo</p><ul class="small">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  }
  // ----- precio y guardado (con espera para no saturar)
  let qt = 0, lastQuote = null;
  // Cubiertas cotizadas aparte (.hdr-cub en assets/css/portal.css): lo que entregaron los proveedores y una estimación con un % de alza
  // hasta la fabricación. No suma al total; el porcentaje y los montos los carga el estudio en Decap (cubiertas_cotizacion).
  function pintarCubCot() {
    const box = $('#pcubcot'), c = proyecto?.cubiertas_cotizacion;
    if (!box) return;
    const total = (c?.items || []).reduce((s, x) => s + (+x.monto || 0), 0);
    if (!total) { box.hidden = true; return; }
    const pct = +c.variacion_pct || 0, est = Math.round(total * (1 + pct / 100)), meses = +c.plazo_meses || 0;
    const detalle = c.items.map((x) => `${x.concepto}${x.proveedor ? ' (' + x.proveedor + ')' : ''}: ${clp(x.monto)}`).join(' · ');
    box.hidden = false;
    box.title = `Las cubiertas se cotizan y cortan después de fabricar los muebles, por eso van aparte del total. ${detalle}. El valor estimado suma ${pct} % por si suben los costos${meses ? ' en los ' + meses + ' meses hasta fabricarlas' : ''}.`;
    box.innerHTML = `<span>Cubiertas · aparte del total</span><div><small>Cotizado hoy <b class="mono">${clp(total)}</b></small>${pct ? `<small>Estimado +${String(pct).replace('.', ',')} % <b class="mono">${clp(est)}</b></small>` : ''}</div>`;
  }
  async function quote() {
    const totales = ['#ptotalhdr'].map((s) => $(s)).filter(Boolean); // el total vive solo en la cabecera (.hdr-total)
    totales.forEach((n) => n.classList.add('loading'));
    try {
      const esq = esquineroFoco(); // con un esquinero enfocado, también el precio de su esquina completa por tipo
      // el estudio manda los insumos propios de cada mueble tal como están en pantalla (el precio se ve al instante, sin esperar el guardado)
      const ins = isOwner ? { insumos: Object.fromEntries((proyecto.modulos || []).filter((m) => m?.id).map((m) => [m.id, m.insumos_extra || []])) } : {};
      const fijos = isOwner ? { precios: Object.fromEntries((proyecto.modulos || []).filter((m) => m?.id).map((m) => [m.id, +m.precio_fijo || 0])) } : {}; // valores fijados por el estudio, al instante
      lastQuote = await api.cotizar(sel, { ...(esq ? { esquina: esq } : {}), ...ins, ...fijos });
      ['#ptotalhdr'].forEach((s) => { const e = $(s); if (e) e.textContent = clp(lastQuote.total); });
      ['#panticipohdr'].forEach((s) => { const e = $(s); if (e) e.textContent = clp(lastQuote.anticipo); });
      pintarCubCot();
      if (typeof paintPasos === 'function') paintPasos(); // el anticipo de «qué pasa después» sigue al total
      pintarMuebles(lastQuote);
      pintarCostos(lastQuote);
      mostrarFoco(); // precio del mueble enfocado al día (ej. al cambiar el tipo de esquina)
      pintarUnion();
      pintarMedidas();
      pintarSello();
      pintarDespacho(lastQuote);
    } catch (e) {
      ['#ptotalhdr', '#panticipohdr'].forEach((s) => { const e = $(s); if (e) e.textContent = '—'; });
      status(e.message);
    } finally { totales.forEach((n) => n.classList.remove('loading')); }
  }
  // Autoguardado visible (dueño, 2026-12-11): cada cambio del cliente se guarda solo y se ve «Guardando… / Guardado ✓»; si falla se
  // reintenta y se avisa; al cerrar con algo sin guardar, el navegador pregunta. En la vista previa del estudio no se guarda nada.
  const previa = !!api.previa;
  let versionSel = 0, guardadaSel = 0, enVuelo = false, reintentos = 0;
  const sinGuardar = () => !isOwner && !previa && versionSel !== guardadaSel;
  const marcaGuardado = (t, err = false) => { const e = $('#pguardado'); if (!e) return; e.textContent = t; e.classList.toggle('err', err); };
  async function guardarSel() {
    if (isOwner || previa || enVuelo) return;
    enVuelo = true;
    while (sinGuardar()) {
      const v = versionSel;
      marcaGuardado('Guardando…');
      try { await api.guardar(sel); guardadaSel = v; reintentos = 0; }
      catch (e) {
        if (e.code === 401) { marcaGuardado('Tu sesión expiró: entra de nuevo con tu clave para no perder cambios.', true); enVuelo = false; return; }
        marcaGuardado('No se pudo guardar. Reintentando…', true);
        await new Promise((r) => setTimeout(r, Math.min(15000, 2000 * ++reintentos)));
      }
    }
    enVuelo = false; marcaGuardado('Guardado ✓');
  }
  if (previa) {
    marcaGuardado('Vista previa: no se guarda');
    const b = document.createElement('div'); b.className = 'hdr-previa'; b.textContent = 'Vista previa del cliente · no se guarda ni se envía nada'; document.body.append(b);
  }
  window.addEventListener('beforeunload', (e) => { if (sinGuardar()) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && sinGuardar()) guardarSel(); }); // al cambiar de pestaña o minimizar, se guarda ya
  const schedule = () => { versionSel++; if (!previa && !isOwner) marcaGuardado('Guardando…'); clearTimeout(qt); qt = setTimeout(() => { quote(); guardarSel(); }, 450); };

  // ----- muebles a cotizar: cada uno con su precio; el cliente marca los que quiere (y aprueba solo esos)
  function pintarMuebles(q) {
    const box = $('#pmuebles');
    const mods = q?.modulos || [];
    box.hidden = mods.length < 2; // con un solo mueble no hay nada que elegir
    if (box.hidden) return;
    const elegidos = mods.filter((m) => m.incluido).length;
    box.innerHTML = `<p class="pmuebles-tit small"><span class="muted">Muebles a cotizar (${elegidos} de ${mods.length})</span>${elegidos < mods.length && !(aprobado() && !isOwner) ? '<button type="button" data-todos>Elegir todos</button>' : ''}</p>
      ${mods.map((m) => `<label class="pmueble${m.incluido ? '' : ' fuera'}">
        <input type="checkbox" data-mod="${esc(m.id)}"${m.incluido ? ' checked' : ''}${aprobado() && !isOwner ? ' disabled' : ''}>
        <span class="pm-nombre">${esc(m.nombre)}</span>${isOwner ? `<span class="pm-precio"><input class="pm-fijo" type="number" min="0" step="1" data-fijo="${esc(m.id)}" value="${Math.round(m.precio)}" aria-label="Valor para el cliente de ${esc(m.nombre)}" title="Valor que verá el cliente: escribe el que quieras (redondear, bajar…)"></span>` : `<span class="pm-precio">${m.por_confirmar ? 'desde ' : ''}${clp(m.precio)}</span>`}
        ${m.por_confirmar ? '<small>Precio por confirmar: falta definir la solución de esta esquina.</small>' : ''}
        ${isOwner && m.materiales != null ? `<small>Materiales ${clp(m.materiales)} · mano de obra ${clp(m.mano_obra)}${m.fijado ? ` · calculado ${clp(m.precio_calculado)} <button type="button" class="btn-mini" data-fijo-quitar="${esc(m.id)}">Volver al calculado</button>` : ''}</small>` : ''}</label>`).join('')}
      ${q.extras ? `<div class="pmueble extra"><span></span><span class="pm-nombre">Gastos generales del proyecto</span><span class="pm-precio">${clp(q.extras)}</span><small>Transporte, instalación e insumos: se cobran completos.</small></div>` : ''}
      <p class="pmuebles-nota">${q.parcial ? 'Los muebles tachados no se incluyen y se ocultan del modelo (su precio es el que tienen dentro del proyecto completo). Al cotizar solo algunos, las planchas se compran enteras para ellos, por eso cada uno puede costar un poco más.' : 'Desmarca los muebles que no quieras: desaparecen del modelo y el total se recalcula. Puedes aprobar solo los que elijas.'}</p>`;
  }
  $('#pmuebles').addEventListener('change', (e) => {
    const id = e.target.dataset?.mod; if (!id || !lastQuote) return;
    if (aprobado() && !isOwner) { e.target.checked = !e.target.checked; return; }
    const junto = (m) => [m.id, ...(m.con || [])]; // un esquinero va con sus brazos
    const todos = lastQuote.modulos.flatMap(junto), grupo = junto(lastQuote.modulos.find((m) => m.id === id) || { id });
    let elegidos = sel.modulos.length ? sel.modulos.filter((x) => todos.includes(x)) : [...todos];
    elegidos = elegidos.filter((x) => !grupo.includes(x)); if (e.target.checked) elegidos.push(...grupo);
    if (!elegidos.length) { e.target.checked = true; status('Elige al menos un mueble para cotizar.'); return; }
    sel.modulos = elegidos.length === todos.length ? [] : elegidos;
    e.target.closest('.pmueble')?.classList.toggle('fuera', !e.target.checked);
    scene.update(resolved()); // el mueble desmarcado desaparece del modelo
    schedule();
  });
  // el estudio fija el valor de cada mueble (dueño, 2026-12-29): reemplaza al calculado y el cliente ve solo ese; se guarda en el borrador
  function fijarPrecio(id, v) {
    const m = (proyecto.modulos || []).find((x) => x.id === id); if (!m) return;
    if (proyecto.congelado) { status('Propuesta aprobada y congelada: para cambiar un valor, cambia primero el estado del proyecto.'); quote(); return; }
    if (v > 0) m.precio_fijo = Math.round(v); else m.precio_fijo = undefined;
    document.dispatchEvent(new CustomEvent('dm-precio-fijo', { detail: { id, valor: m.precio_fijo || 0, nombre: m.nombre || id } }));
    quote();
  }
  $('#pmuebles').addEventListener('change', (e) => { const i = e.target.closest?.('[data-fijo]'); if (i && isOwner) { e.stopPropagation(); fijarPrecio(i.dataset.fijo, +i.value); } }, true);
  $('#pmuebles').addEventListener('click', (e) => { const b = e.target.closest?.('[data-fijo-quitar]'); if (b && isOwner) { e.preventDefault(); fijarPrecio(b.dataset.fijoQuitar, 0); } });
  $('#pmuebles').addEventListener('click', (e) => {
    if (!e.target.closest('[data-todos]')) return;
    sel.modulos = []; scene.update(resolved()); schedule();
  });
  // Despacho a la comuna del cliente (calculado en el Worker con la tabla de despacho; va incluido en el total)
  function pintarDespacho(q) {
    const box = $('#pdespacho'), d = q?.despacho;
    box.hidden = !d;
    if (!d) return;
    const irDatos = '<button type="button" data-ir-datos>Mis datos</button>';
    box.innerHTML = d.estado === 'ok' ? `<span>Despacho e instalación a <b>${esc(d.comuna)}</b> <small>(incluido)</small></span><span>${clp(d.monto)}</span>`
      : d.estado === 'coordinar' ? `<span>Despacho ${/^otra/i.test(d.comuna) ? 'fuera de Santiago' : `a ${esc(d.comuna)}`}: <b>a coordinar</b></span><span></span>`
        : `<span>${isOwner ? 'El cliente aún no indica su comuna: despacho sin calcular.' : `Indica tu comuna en ${irDatos} para sumar el despacho.`}</span><span></span>`;
  }
  $('#pdespacho').addEventListener('click', (e) => { if (e.target.closest('[data-ir-datos]')) irA('datos'); });
  // Solo el estudio: gasto en materiales y ganancia en mano de obra de lo elegido (el Worker no lo envía al cliente)
  function pintarCostos(q) {
    const box = $('#pcostos'), e = q?.estudio;
    box.hidden = !isOwner || !e;
    if (box.hidden) return;
    box.innerHTML = `<p class="eyebrow" style="margin:0 0 4px">Solo el estudio</p>
      ${e.carpinteria != null // carpintería y cubiertas por separado (dueño, 2026-11-26); un Worker anterior solo trae «materiales»
        ? `<div class="row"><span>Carpintería y herrajes${e.extras_costo ? ` <small class="muted">(incluye ${clp(e.extras_costo)} de extras)</small>` : ''}</span><span>${clp(e.carpinteria)}</span></div>
      ${e.cubiertas > 0 || e.con_sinterizado ? `<div class="row"><span>Costo cubierta <small class="muted">(material e instalación, aparte; ${e.con_sinterizado ? 'el terciado de la base ya va en la carpintería; ' : ''}terceros incluidos; su margen va en la mano de obra)</small></span><span>${clp(e.cubiertas)}</span></div>` : ''}`
        : `<div class="row"><span>Materiales${e.extras_costo ? ` <small class="muted">(incluye ${clp(e.extras_costo)} de extras)</small>` : ''}</span><span>${clp(e.materiales)}</span></div>`}
      <div class="row"><span>Luz (${Math.round(e.luz_pct * 100)}%)</span><span>${clp(e.luz)}</span></div>
      <div class="row"><span>Subtotal</span><span>${clp(e.subtotal)}</span></div>
      <div class="row fuerte"><span>Mano de obra (ganancia)</span><span>${clp(e.mano_obra)}</span></div>
      ${e.despacho ? `<div class="row"><span>Despacho (sin factor)</span><span>${clp(e.despacho)}</span></div>` : ''}
      <div class="row"><span class="muted">Total al cliente (factor ${String(e.factor).replace(/\./g, ',')})</span><span>${clp(q.total)}</span></div>
      ${e.queda_anticipo != null ? `<p class="eyebrow" style="margin:10px 0 4px">Flujo del proyecto</p>
      <div class="row"><span>Anticipo (50 %) − compras del inicio <small class="muted">(materiales y luz: ${clp(e.inicio)})</small></span><span${e.queda_anticipo < 0 ? ' style="color:#e0605a"' : ''}>${clp(e.queda_anticipo)}</span></div>
      <div class="row"><span>Saldo − pagos al instalar <small class="muted">(cubierta, terceros y despacho: ${clp(e.al_final)})</small></span><span${e.queda_saldo < 0 ? ' style="color:#e0605a"' : ''}>${clp(e.queda_saldo)}</span></div>
      <div class="row fuerte"><span>Te queda para vivir mientras se fabrica</span><span${e.queda_anticipo < 0 ? ' style="color:#e0605a"' : ''}>${clp(e.queda_anticipo)}</span></div>` : ''}`;
  }
  quote();

  // ¿Es blanco este material? (lo blanco se queda blanco al tocar un color; se cambia solo arrastrando sobre la pieza)
  // Solo las melaminas blancas (Blanca Clásica y las retiradas). Antes también contaban las claras por su tono o por
  // «blanco» en el nombre (Castaño Blanco, Laricina, Gris, Enigma): al elegir una, todas las piezas quedaban «blancas»
  // y los colores siguientes ya no las cambiaban (dueño, 2026-12-14).
  function esBlanco(mid) {
    const id = String(mid || '').replace(/^liston:/, '');
    let hex = '';
    if (id.startsWith('color:')) hex = id.slice(6);
    else { const x = catalogo.find((k) => k.id === id); return !!x && (x.id === BLANCA || RETIRADAS.has(x.id) || /^blanc[oa]\b/i.test(x.nombre)); }
    const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return false;
    const n = parseInt(m[1], 16), lum = (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255;
    return lum > .86;
  }
  const leerJSON = (v) => { if (!v) return {}; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return {}; } };
  // Al tocar un color (sin pieza elegida): también cambian las piezas que ya tenían otra madera o color,
  // las del estudio y las que eligió el cliente; los listones conservan su ranurado.
  function recolorear(id) {
    const nuevos = { ...sel.materiales };
    const antes = sel.melamina; // lo que el cliente ya había pintado con el color general sigue al nuevo, aunque fuera blanco
    // el pino pintado o teñido no pasa a melamina al cambiar el color general
    const pinoPintado = (k, v) => String(v).startsWith('color:') && /\|(zocalo|soporte_atras|soporte_anclaje)$/.test(k);
    const cambiar = (k, v) => { if (v && !pinoPintado(k, v) && !esBlanco(v) && !esCholguanZocalo(v)) nuevos[k] = String(v).startsWith('liston:') ? `liston:${id}` : id; }; // una placa de cholguán del zócalo se queda
    (proyecto.modulos || []).forEach((m, i) => { const mid = m.id || `m${i}`; for (const [k, v] of Object.entries(leerJSON(m.materiales))) if (!(`${mid}|${k}` in sel.materiales)) cambiar(`${mid}|${k}`, v); });
    for (const [k, v] of Object.entries(sel.materiales)) {
      if (antes && String(v).replace(/^liston:/, '') === antes && !pinoPintado(k, v)) nuevos[k] = String(v).startsWith('liston:') ? `liston:${id}` : id;
      else cambiar(k, v);
    }
    sel.materiales = nuevos;
  }
  // Alcance del color de cubierta: con una cubierta tocada en el modelo vale solo para ese mueble; sin ella, para todas
  function pintarAlcanceCub() {
    let box = $('#cub-alcance');
    if (!box) { $('#cublist').insertAdjacentHTML('beforebegin', '<p class="small cub-alcance" id="cub-alcance"></p>'); box = $('#cub-alcance'); }
    const m = cubMueble && (proyecto.modulos || []).find((x) => x.id === cubMueble);
    box.innerHTML = m ? `Cubierta de <b>${esc(m.nombre || 'este mueble')}</b>: el color elegido vale solo para ella. <button type="button" class="btn btn-ghost small" id="cub-todas">Cambiar todas</button>`
      : '<span class="muted">El color vale para todas las cubiertas. Toca la cubierta de un mueble en el modelo para cambiar solo esa.</span>';
    $('#cub-todas')?.addEventListener('click', () => { cubMueble = null; pintarAlcanceCub(); pintarCubiertas(); });
    pintarCubiertas();
  }
  function choose(kind, id) {
    if (aprobado() && !isOwner) { status('La propuesta ya fue aprobada. Para cambios, escríbenos en la conversación.'); return; }
    if (kind === 'melamina') { recolorear(id); sel.melamina_propia = true; } // elegida por el cliente: se respeta hasta la próxima publicación
    if (kind === 'cubierta') {
      guardarFavorita(id);
      if (cubMueble) { // solo la cubierta del mueble tocado (dueño, 2026-12-03); tocar de nuevo la misma vuelve a la general
        const nueva = { ...sel.cubiertas_mueble }; if (nueva[cubMueble] === id) delete nueva[cubMueble]; else nueva[cubMueble] = id;
        sel.cubiertas_mueble = nueva; paintSelection(); scene.update(resolved()); schedule(); return;
      }
      sel.cubierta_propia = true; sel.cubiertas_mueble = {}; // elegida por el cliente para todas: se respeta hasta la próxima publicación
    }
    sel[kind] = id;
    paintSelection();
    scene.update(resolved());
    schedule();
  }
  $('#mellist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    if (arrastrado) { arrastrado = false; return; } // fue un arrastre, no un clic
    if (bloqueadas.has(b.dataset.id)) { status(`${byId(melaminas, b.dataset.id)?.nombre || 'Esta melamina'} no tiene stock por ahora. Elige otra o escríbenos.`); return; }
    if (piezaSel) aplicarPieza(piezaSel, b.dataset.id); else choose('melamina', b.dataset.id);
  });
  document.querySelectorAll('.optlist').forEach((l) => l.addEventListener('click', (e) => {
    const b = e.target.closest('.opt[data-kind]'); if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') { status(`${byId(cubiertas, b.dataset.id)?.no_disponible || 'Esta opción no está disponible.'} Elige otra o escríbenos.`); return; }
    choose(b.dataset.kind, b.dataset.id);
  }));

  // ----- pestañas: tres vistas (1 Muebles · 2 Personalizar · 3 Mis datos) y, dentro de Personalizar, las de terminaciones
  // en el celular, si el panel (.papp-side) estaba abajo, sube a la mitad; solo se llama cuando el cliente toca algo
  const abrirPanel = () => window.dispatchEvent(new Event('panel-medio'));
  function irA(vista, tab) {
    document.querySelectorAll('.pvistas [data-vista]').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.vista === vista)));
    document.querySelectorAll('.pvista').forEach((p) => { p.hidden = p.dataset.vista !== vista; });
    document.querySelector('.papp-side').dataset.vista = vista;
    if (tab) document.querySelector(`.ptabs [data-tab="${tab}"]`)?.click();
    else if (vista === 'personalizar' && !$('#pelectro').hidden) { scene.seleccionar(null); document.querySelector('.ptabs [data-tab="melamina"]')?.click(); }
  }
  document.querySelector('.pvistas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vista]'); if (!b) return;
    irA(b.dataset.vista); abrirPanel();
    document.querySelector('.papp-side').scrollTop = 0;
  });
  document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { irA(b.dataset.ir); abrirPanel(); document.querySelector('.papp-side').scrollTop = 0; }));
  document.querySelector('.ptabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    document.querySelectorAll('.ptabs [data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('.ppanel').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
  });
  irA('productos');

  // ----- electrodoméstico tocado en el modelo: muestra a la derecha los productos que el estudio recomienda
  // (links que se agregan en el editor; se compran aparte y no suman al precio)
  const clp = (n) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n);
  function mostrarElectro(id) {
    const o = (proyecto.objetos || []).find((x) => x.id === id); if (!o) return;
    if (piezaSel) { piezaSel = null; pintarPiezas(); }
    irA('personalizar');
    scene.seleccionar(`obj|${id}`);
    const links = o.links || [];
    $('#pelectro').innerHTML = `
      <div class="pelectro-cab"><div><h2 class="eyebrow">Electrodoméstico</h2><p class="pelectro-tit">${esc(o.nombre)}</p>
        <p class="small muted mono">${+o.ancho} × ${+o.alto} × ${+o.fondo} cm</p></div>
        <button type="button" class="pelectro-cerrar" data-electro="cerrar" aria-label="Cerrar">✕</button></div>
      ${links.length ? `<p class="small muted">Te recomendamos estos modelos, que calzan con el espacio del diseño. Se compran aparte y no suman al precio del mueble.</p>
        <div class="optlist">${links.map((l) => `<a class="opt pelectro-link" href="${esc(l.url)}" target="_blank" rel="noopener">
          <span><b>${esc(l.nombre || 'Ver producto')}</b>${l.tienda || l.precio ? `<small>${[l.tienda && esc(l.tienda), l.precio && `desde ${clp(l.precio)}`].filter(Boolean).join(' · ')}</small>` : ''}</span><i aria-hidden="true">↗</i></a>`).join('')}</div>`
        : '<p class="small muted">Es una referencia para mostrar el espacio que ocupa; no está incluido en la cotización. Si quieres una recomendación, pregúntanos en la conversación.</p>'}`;
    document.querySelectorAll('.ptabs [data-tab]').forEach((x) => x.setAttribute('aria-selected', 'false'));
    document.querySelectorAll('.ppanel').forEach((p) => { p.hidden = p.dataset.panel !== 'electro'; });
    status(links.length ? `${o.nombre}: ${links.length} producto${links.length > 1 ? 's' : ''} recomendado${links.length > 1 ? 's' : ''} a la derecha.` : `${o.nombre}: referencia, sin precio.`);
  }
  $('#pelectro').addEventListener('click', (e) => {
    if (!e.target.closest('[data-electro="cerrar"]')) return;
    scene.seleccionar(null);
    document.querySelector('.ptabs [data-tab="melamina"]')?.click();
  });

  // ----- mis datos (perfil del cliente): se guardan en el Worker (D1), nunca en un repositorio
  const pform = $('#perfilform');
  const pstat = (t, estado = '') => { $('#perfilstatus').textContent = t; $('#perfilstatus').dataset.state = estado; };
  let perfil = null;
  function pintarPerfil() {
    const d = perfil || { nombre: proyecto.cliente?.nombre || '', avisos_correo: true, avisos_whatsapp: true };
    for (const k of ['nombre', 'email', 'telefono', 'direccion']) pform.elements[k].value = d[k] || '';
    pform.elements.comuna.value = comunaDeLista(d.comuna);
    pform.elements.avisos_correo.checked = d.avisos_correo !== false;
    pform.elements.avisos_whatsapp.checked = d.avisos_whatsapp !== false;
    // punto rojo en la pestaña mientras falte el correo (para que el cliente reciba los avisos)
    $('#perfildot').hidden = isOwner || !!perfil?.email;
    if (isOwner) $('#perfilintro').textContent = perfil ? 'Datos que dejó el cliente. Puedes corregirlos si te los pidió.' : 'El cliente aún no completa sus datos.';
  }
  try { perfil = (await api.perfil?.())?.perfil || null; } catch { perfil = null; }
  pintarPerfil();
  pform.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = pform.elements;
    const datos = { nombre: f.nombre.value.trim(), email: f.email.value.trim(), telefono: f.telefono.value.trim(), comuna: f.comuna.value.trim(), direccion: f.direccion.value.trim(), avisos_correo: f.avisos_correo.checked, avisos_whatsapp: f.avisos_whatsapp.checked };
    if (datos.email && !f.email.checkValidity()) { pstat('Revisa tu correo: parece incompleto.', 'error'); f.email.focus(); return; }
    pstat('Guardando…');
    try {
      const r = await api.guardarPerfil(datos);
      perfil = r.perfil || datos; pintarPerfil();
      quote(); // la comuna cambia el despacho
      pstat(datos.email && datos.avisos_correo ? 'Listo. Te avisaremos por correo cuando haya novedades.' : 'Listo, tus datos quedaron guardados.', 'ok');
    } catch (err) { pstat(err.message, 'error'); }
  });

  // ----- herramientas del visor
  let pinMode = false, pending = null;
  const pinBtn = document.querySelector('[data-tool="pin"]');
  const setPinMode = (on) => {
    pinMode = on; pinBtn.setAttribute('aria-pressed', String(on));
    $('#pinhint').hidden = !on; scene.canvas.style.cursor = on ? 'crosshair' : '';
  };
  // Día y noche (dueño, 2026-11-28): de noche se oscurece todo menos las luces del mueble; se recuerda en el navegador
  const pintarLuz = (on) => { document.querySelectorAll('[data-luz]').forEach((x) => x.setAttribute('aria-pressed', String((x.dataset.luz === 'noche') === on))); $('#pcanvas').classList.toggle('de-noche', on); };
  scene.noche(scene.deNoche); pintarLuz(scene.deNoche);
  document.querySelector('.ptools').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) scene.view(b.dataset.view);
    if (b.dataset.luz) { const on = b.dataset.luz === 'noche'; scene.noche(on); pintarLuz(on); }
    if (b.dataset.tool === 'room') b.setAttribute('aria-pressed', String(scene.toggleRoom()));
    if (b.dataset.tool === 'solo') { const on = scene.toggleSolo(); b.setAttribute('aria-pressed', String(on)); status(on ? 'Solo muebles: se ocultan electrodomésticos, encimeras y lavaplatos (son solo referencias).' : 'Se muestran también los electrodomésticos de referencia.'); }
    if (b.dataset.tool === 'pin') setPinMode(!pinMode);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setPinMode(false); closePinPop(); } });

  // Abre el cuadro de comentario en el punto del modelo bajo (x, y).
  const ghost = document.createElement('span');
  ghost.className = 'pin pin-ghost'; ghost.textContent = '+'; ghost.hidden = true;
  function closePinPop() { $('#pinpop').hidden = true; pending = null; ghost.hidden = true; }
  function openPinAt(clientX, clientY) {
    const p = scene.pick(clientX, clientY);
    if (!p) return false;
    pending = p;
    const pop = $('#pinpop');
    const r = $('#pcanvas').getBoundingClientRect();
    const w = Math.min(290, r.width - 24);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(12, Math.min(clientX - r.left - w / 2, r.width - w - 12)) + 'px';
    const below = clientY - r.top + 22;
    pop.style.top = (below + 180 < r.height ? below : Math.max(12, clientY - r.top - 200)) + 'px';
    $('#pinmod').textContent = p.modulo || 'este punto';
    pop.hidden = false;
    placeGhost();
    $('#pintext').focus({ preventScroll: true });
    return true;
  }
  function placeGhost() {
    if (!pending) return;
    const s = scene.toScreen(pending);
    ghost.style.transform = `translate(${s.x}px, ${s.y}px)`;
    ghost.hidden = !s.visible;
  }

  // Formas de comentar: doble clic (mouse), mantener presionado (táctil)
  // o el botón "Comentar en el modelo" + un clic.
  const cv = scene.canvas;
  let down = null, press = null, pressed = false;
  const cancelPress = () => { clearTimeout(press); press = null; };
  cv.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY }; pressed = false;
    cancelPress();
    if (e.pointerType !== 'mouse' && e.isPrimary) {
      press = setTimeout(() => {
        press = null;
        if (openPinAt(down.x, down.y)) { pressed = true; navigator.vibrate?.(15); }
      }, 550);
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (press && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) cancelPress();
  });
  cv.addEventListener('pointercancel', cancelPress);
  cv.addEventListener('pointerup', (e) => {
    cancelPress();
    if (pressed) return; // ya se abrió con long tap
    if (!pinMode || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    if (openPinAt(e.clientX, e.clientY)) setPinMode(false);
  });
  // Doble clic = comentar; por eso el clic simple (elegir pieza o cubierta) espera un instante y se anula si llega el segundo clic
  let clicPendiente = 0;
  cv.addEventListener('dblclick', (e) => { e.preventDefault(); clearTimeout(clicPendiente); openPinAt(e.clientX, e.clientY); });
  // Clic simple sobre una cubierta (sin arrastrar y fuera del modo comentario): abre los bordes
  cv.addEventListener('click', (e) => {
    if (pinMode || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    if (e.detail > 1) { clearTimeout(clicPendiente); return; } // segundo clic de un doble clic
    const { ref, mueve: mueve0 } = bajo(e.clientX, e.clientY);
    const mueve = mueve0 && /\|tapa(\||$)/.test(mueve0) ? mueve0.replace(/(\|tapa)\|.*$/, '$1') : mueve0; // un pistón o la tapa de la conservadora = la cubierta que sube
    const hojaGiro = /\|esq34\|giro\|([AB])$/.exec(ref || '')?.[1]; // puerta o cajón que se abre
    clearTimeout(clicPendiente);
    clicPendiente = setTimeout(() => {
      // Mueble enfocado (dueño, 2026-11-25): el primer toque en un mueble lo acerca a una vista 3/4 y muestra sus
      // opciones; desde ahí, tocar una puerta o un cajón lo abre o lo cierra. Tocar el fondo vuelve a la vista general.
      const mid = (ref || '').split('|')[0];
      // lo que se mueve y es del mueble enfocado aunque lo dibuje otro: la puerta compartida con el otro space corner y las de su brazo
      const q = mueve && scene.foco ? scene.modulos().find((x) => x.id === mid) : null;
      const delFoco = scene.foco && (mid === scene.foco || mueve?.startsWith(`${scene.foco}|tapa`) || q?.union?.con === scene.foco || (q?.anexo?.brazo && q.anexo.esq === scene.foco));
      if (delFoco && (mueve || hojaGiro)) { avisoApertura(scene.alternar(mueve, hojaGiro)); mostrarFoco(); return; }
      if (scene.esMueble(mid) && scene.foco !== mid) { scene.enfocar(mid); mostrarFoco(); irA('personalizar', 'melamina'); abrirPanel(); if (esquineroFoco() && !lastQuote?.esquinas_precio?.[mid]) quote(); return; }
      if (!ref && cubMueble) { cubMueble = null; pintarAlcanceCub(); }
      if (!ref && scene.foco) { scene.desenfocar(); mostrarFoco(); return; }
      if (/^obj\|/.test(ref || '')) { mostrarElectro(ref.slice(4)); return; } // un electrodoméstico: sus productos recomendados
      if (refPintable(ref)) { elegirPieza(ref); return; } // una pieza: se le cambia el color
      if (!/\|cubierta$/.test(ref || '')) { if (piezaSel) { piezaSel = null; scene.seleccionar(null); pintarPiezas(); } return; } // fondo: suelta la pieza
      cubMueble = (proyecto.modulos || []).find((x) => x.id === mid && x.cubierta && !x.artefacto) ? mid : null; pintarAlcanceCub();
      irA('personalizar', 'cubierta'); abrirPanel(); // la cubierta: su material y su borde
      const lista = $('#bordelist');
      lista.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      lista.classList.remove('flash'); void lista.offsetWidth; lista.classList.add('flash');
    }, 260);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault()); // evita el menú del long tap
  // Esquinero enfocado (dueño, 2026-11-25): el cliente elige el tipo de esquina entre los que calzan con sus medidas;
  // el precio se recalcula al elegir. Tras aprobar, el cliente ya no lo cambia (el estudio sí, para revisar).
  // Esquinero enfocado con varios tipos para elegir (su id), o null
  function esquineroFoco() { const id = scene.foco; return id && (proyecto.esquineros_opciones?.[id] || []).length > 1 ? id : null; }
  // (dueño, 2026-11-26) agrupado con basales, todos los tipos que se pueden armar: la cocina se reacomoda (el basal de
  // al lado crece, se achica o lo absorbe el esquinero). Cada botón muestra el precio de la esquina completa (esquinero y
  // los basales que cambian con él); se elige aquí, en la vista del esquinero, y al volver se ve la cocina reacomodada.
  function tiposEsquina(id) {
    const m = (proyecto.modulos || []).find((x) => x.id === id), ops = proyecto.esquineros_opciones?.[id] || [];
    if (m?.tipo !== 'esquinero' || ops.length < 2) return '';
    const actual = ops.includes(sel.esquineros?.[id]) ? sel.esquineros[id] : m.solucion, fijo = aprobado() && !isOwner;
    const ayuda = (SOLUCIONES[actual]?.ayuda || '').split('. ')[0], precios = lastQuote?.esquinas_precio?.[id] || {};
    return `<p class="small" style="margin:8px 0 4px"><b>Tipo de esquina</b> <span class="muted">· precio de la esquina completa</span></p>
      <div class="pfoco-btns">${ops.map((s) => `<button type="button" data-esq-tipo="${esc(s)}" aria-pressed="${s === actual}"${fijo ? ' disabled' : ''}>${esc(SOLUCIONES[s]?.nombre || s)}${precios[s] ? `<br><span class="mono">${clp(precios[s])}</span>` : ''}</button>`).join('')}</div>
      ${ayuda ? `<p class="small muted" style="margin:4px 0 8px">${esc(ayuda)}.</p>` : ''}`;
  }
  // Repisas del mueble enfocado (dueño, 2026-12-10): − n + por sección; solo las que el proyecto sabe cobrar
  // (repisas_opciones, y las del tipo de esquina elegido). Agregar sube el precio; quitar no descuenta.
  function repisasPosibles() {
    const out = { ...(proyecto.repisas_opciones || {}) };
    for (const [id, sol] of Object.entries(sel.esquineros || {})) {
      const v = proyecto.esquineros_variantes?.[id]?.[sol]; if (!v) continue;
      const ids = new Set([...v.modulos.map((m) => m.id), ...(v.quitados || [])]);
      for (const k of Object.keys(out)) if (ids.has(k.split('|')[0])) delete out[k];
      Object.assign(out, v.repisas || {});
    }
    return out;
  }
  function repisasFoco(ids) {
    const posibles = repisasPosibles(), mods = scene.modulos().filter((m) => ids.includes(m.id)), fijo = aprobado() && !isOwner;
    const filas = mods.flatMap((m) => repisasEditables(m).filter((s) => posibles[s.key]).map((s) => ({ ...s, ...posibles[s.key], mueble: m.id === ids[0] ? '' : `${m.nombre} · ` })));
    if (!filas.length) return '';
    return `<div class="prep"><p class="small" style="margin:8px 0 4px"><b>Repisas</b> <span class="muted">· cada repisa extra suma al precio</span></p>${filas.map((f) => {
      const n = sel.repisas?.[f.key] ?? f.base, boton = (v, signo, que, no) => `<button type="button" data-rep="${esc(f.key)}" data-n="${v}" data-base="${f.base}" aria-label="${que} una repisa"${no || fijo ? ' disabled' : ''}>${signo}</button>`;
      return `<div class="prep-fila"><span class="small">${esc(f.mueble + f.nombre)}</span>${boton(n - 1, '−', 'Quitar', n <= 0)}<b class="mono" aria-live="polite">${n}</b>${boton(n + 1, '+', 'Agregar', n >= f.max)}</div>`;
    }).join('')}</div>`;
  }
  // Panel del mueble enfocado: nombre, precio, abrir y cerrar, y volver a la vista general
  function mostrarFoco() {
    document.dispatchEvent(new Event('dm-foco')); // el estudio sigue el mueble enfocado (pestaña de insumos)
    const box = $('#pfoco'); if (!box) return;
    const id = scene.foco;
    box.hidden = !id; if (!id) { box.innerHTML = ''; return; }
    const q = lastQuote?.modulos?.find((m) => m.id === id || m.con?.includes(id)), abiertos = scene.abiertos(), partes = scene.partesEsquinero(); // un brazo muestra el precio de su esquinero
    const conTipos = !!esquineroFoco(); // el esquinero con tipos para elegir muestra solo el precio de cada tipo
    const entero = q?.con?.length ? '<p class="small muted" style="margin:0">Precio del esquinero completo, con sus brazos.</p>' : '';
    box.innerHTML = `<div class="pfoco-cab"><b>${esc(scene.nombreFoco() || 'Mueble')}</b>${q && !conTipos ? `<span class="mono">${q.por_confirmar ? 'desde ' : ''}${clp(q.precio)}</span>` : ''}</div>
      ${entero}<p class="small muted" style="margin:0">Toca una puerta o un cajón para abrirlo o cerrarlo. Para cambiar el color de una pieza, tócala o arrastra un color encima.</p>
      ${tiposEsquina(id)}
      ${repisasFoco(q ? [q.id, ...(q.con || [])] : [id])}
      <div class="pfoco-btns">${partes.length
        ? partes.map((p) => `<button type="button" data-foco="${esc(p.key)}" aria-pressed="${abiertos.includes(p.key)}">${esc(p.nombre)}</button>`).join('')
        : '<button type="button" data-foco-todo="1">Abrir todo</button><button type="button" data-foco-todo="0">Cerrar todo</button>'}</div>
      <button type="button" class="pfoco-volver btn btn-ghost small" data-foco-volver>← Volver a la vista general</button>`;
  }
  $('#pfoco')?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.focoVolver != null) { scene.desenfocar(); mostrarFoco(); return; }
    if (b.dataset.esqTipo) { // otro tipo de esquina: se redibuja el esquinero y se recalcula el precio
      const id = scene.foco; if (!id) return;
      sel.esquineros = { ...(sel.esquineros || {}), [id]: b.dataset.esqTipo };
      scene.update(sel); if (b.dataset.esqTipo === '1') scene.enfocar(id); // la puerta giratoria gira sola al enfocarla
      pintarMedidas(); // las medidas de los muebles reacomodados
      mostrarFoco(); schedule(); return;
    }
    if (b.dataset.rep) {
      const key = b.dataset.rep, n = +b.dataset.n, rep = { ...(sel.repisas || {}) };
      if (n === +b.dataset.base) delete rep[key]; else rep[key] = n;
      sel.repisas = rep; proyecto.seleccion = { ...(proyecto.seleccion || {}), repisas: rep }; // las herramientas del estudio leen de aquí
      scene.update(sel); mostrarFoco(); schedule(); return;
    }
    if (b.dataset.focoTodo != null) { avisoApertura(scene.todos(b.dataset.focoTodo === '1')); mostrarFoco(); return; }
    if (b.dataset.foco) { const k = b.dataset.foco; if (k === 'vueltaA' || k === 'vueltaB') scene.alternar(null, k.slice(-1)); else avisoApertura(scene.alternar(k)); mostrarFoco(); }
  });
  $('#pinpop [data-cancel]').addEventListener('click', closePinPop);
  $('#pinpop').addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = $('#pintext').value.trim(); if (!texto || !pending) return;
    await send({ texto, tipo: 'pin', pin: pending });
    $('#pintext').value = ''; closePinPop(); setPinMode(false);
  });

  // ----- mensajes, chat y pines
  let mensajes = [];
  const pinsEl = $('#pins');
  function pinNumber(m) { return mensajes.filter((x) => x.tipo === 'pin').indexOf(m) + 1; }
  function paintPins() {
    const pins = mensajes.filter((m) => m.tipo === 'pin' && m.pin);
    pinsEl.innerHTML = pins.map((m) => `<button type="button" class="pin${m.resuelto ? ' done' : ''}${m.autor === 'estudio' ? ' studio' : ''}" data-id="${m.id}" title="${esc(m.texto)}">${pinNumber(m)}</button>`).join('');
    pinsEl.append(ghost);
    placePins();
  }
  function placePins() {
    placeGhost();
    pinsEl.querySelectorAll('.pin[data-id]').forEach((el) => {
      const m = mensajes.find((x) => String(x.id) === el.dataset.id);
      const pin = typeof m.pin === 'string' ? JSON.parse(m.pin) : m.pin;
      const s = scene.toScreen(pin);
      el.style.transform = `translate(${s.x}px, ${s.y}px)`;
      el.hidden = !s.visible;
    });
  }
  scene.onRender(placePins);
  pinsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pin'); if (!b) return;
    openChat(true);
    const li = document.querySelector(`#chatlist [data-id="${b.dataset.id}"]`);
    li?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); li?.classList.add('flash'); setTimeout(() => li?.classList.remove('flash'), 1200);
  });

  function paintChat() {
    const list = $('#chatlist');
    const me = isOwner ? 'estudio' : 'cliente';
    list.innerHTML = mensajes.length ? mensajes.map((m) => `
      <li class="msg ${m.autor === me ? 'mine' : ''} ${m.autor === 'estudio' ? 'from-studio' : ''} t-${m.tipo}" data-id="${m.id}">
        <div class="bubble">${m.tipo === 'pin' ? `<b class="mono">📍 ${pinNumber(m)}</b> ` : ''}${m.tipo === 'cambios' ? '<b>Cambios solicitados:</b> ' : ''}${m.tipo === 'aprobacion' ? '<b>✓ Propuesta aprobada.</b> ' : ''}${esc(m.texto)}</div>
        <small class="muted">${m.autor === 'estudio' ? 'DM Studio' : esc(proyecto.cliente?.nombre || 'Cliente')} · ${fecha(m.creado)}${m.editado ? ' · editado' : ''}${m.tipo === 'pin' && m.resuelto ? ' · resuelto' : ''}
        ${isOwner && m.tipo === 'pin' && !m.resuelto ? ` · <button type="button" class="link-btn" data-resolve="${m.id}">Marcar resuelto</button>` : ''}${msgActions(m, me)}</small>
      </li>`).join('') : '<li class="small muted" style="padding:12px">Aún no hay mensajes. Escríbenos cualquier duda, o haz doble clic sobre el modelo (en el celular, mantén el dedo presionado) para comentar un punto exacto.</li>';
    list.scrollTop = list.scrollHeight;
    const unread = mensajes.filter((m) => m.autor !== me && m.creado > lastSeen()).length;
    $('#chatbadge').hidden = !unread || $('#chat').dataset.open === 'true'; $('#chatbadge').textContent = unread;
  }
  const seenKey = `dm_seen_${proyecto.id}_${isOwner ? 'o' : 'c'}`;
  const lastSeen = () => { try { return +localStorage.getItem(seenKey) || 0; } catch { return 0; } };
  const markSeen = () => { try { localStorage.setItem(seenKey, Date.now()); } catch { /* */ } };
  // Editar: solo los propios. Borrar: los propios, o cualquiera si es el estudio.
  // El registro de la aprobación no se toca.
  function msgActions(m, me) {
    if (m.tipo === 'aprobacion') return '';
    const own = m.autor === me;
    return (own ? ` · <button type="button" class="link-btn" data-edit="${m.id}">Editar</button>` : '')
      + (own || isOwner ? ` · <button type="button" class="link-btn" data-del="${m.id}">Borrar</button>` : '');
  }
  let editing = null; // id del mensaje en edición (pausa el refresco automático)
  function startEdit(li, m) {
    editing = m.id;
    const bubble = li.querySelector('.bubble');
    const f = document.createElement('form');
    f.className = 'msg-edit';
    f.innerHTML = `<label class="sr-only" for="edit-${m.id}">Editar mensaje</label>
      <textarea id="edit-${m.id}" rows="2" maxlength="2000" required></textarea>
      <div class="actions"><button class="btn btn-primary" type="submit">Guardar</button><button class="btn" type="button" data-cancel>Cancelar</button></div>`;
    const ta = f.querySelector('textarea');
    ta.value = m.texto;
    bubble.replaceWith(f);
    li.querySelector('small').hidden = true;
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    const done = () => { editing = null; paintChat(); paintPins(); };
    f.querySelector('[data-cancel]').addEventListener('click', done);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); done(); }
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); }
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = ta.value.trim(); if (!t) return;
      if (t === m.texto) return done();
      f.querySelector('[type=submit]').disabled = true;
      try { await api.editar(m.id, t); editing = null; await refresh(); }
      catch (err) { f.querySelector('[type=submit]').disabled = false; alert('No se pudo editar: ' + err.message); }
    });
  }
  $('#chatlist').addEventListener('click', async (e) => {
    const r = e.target.closest('[data-resolve]');
    if (r) { await api.resolver(+r.dataset.resolve); await refresh(); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed) {
      if (editing) paintChat();
      const m = mensajes.find((x) => String(x.id) === ed.dataset.edit);
      const li = document.querySelector(`#chatlist [data-id="${ed.dataset.edit}"]`);
      if (m && li) startEdit(li, m);
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      const m = mensajes.find((x) => String(x.id) === del.dataset.del); if (!m) return;
      const que = m.tipo === 'pin' ? `el comentario 📍 ${pinNumber(m)}` : 'este mensaje';
      if (!confirm(`¿Borrar ${que}? No se puede deshacer.`)) return;
      try { await api.borrar(m.id); await refresh(); } catch (err) { alert('No se pudo borrar: ' + err.message); }
    }
  });

  async function refresh() {
    try {
      const r = await api.mensajes();
      mensajes = r.mensajes || [];
      if (editing && mensajes.some((m) => m.id === editing)) { paintPins(); return; }
      editing = null;
      paintChat(); paintPins();
      await revisarVersion();
    } catch (e) { if (e.code === 401) location.reload(); }
  }
  // Si el estudio publicó una versión nueva (mensaje "Versión N: …" en el chat), se recarga el
  // proyecto y el modelo se actualiza sin recargar la página ni mover la cámara.
  async function revisarVersion() {
    const nueva = Math.max(0, ...mensajes.filter((m) => m.tipo === 'version').map((m) => +(/Versi[oó]n (\d+)/.exec(m.texto)?.[1] || 0)));
    if (nueva <= (+proyecto.version || 1)) return;
    const p = await api.proyecto();
    if ((+p.version || 1) <= (+proyecto.version || 1)) return; // el servidor aún no la ve: se reintenta en la próxima revisión
    Object.assign(proyecto, p);
    proyecto.aprobacion = p.aprobacion || null;
    if (p.seleccion?.melamina) sel.melamina = p.seleccion.melamina; // la versión publicada trae la melamina del estudio
    sel.materiales = { ...(p.seleccion?.materiales || {}) };           // y lo que el estudio decidió por pieza manda
    paintSelection();
    scene.update(resolved());
    pintarMedidas();
    paintMeta(); paintApproval(); quote();
    status(`DM Studio publicó la versión ${proyecto.version}: ya la estás viendo.`);
  }
  async function send(msg) {
    try { await api.enviar(msg); await refresh(); } catch (e) { status(e.message); }
  }
  function openChat(open) {
    $('#chat').dataset.open = String(open);
    $('#chathead').setAttribute('aria-expanded', String(open));
    if (open) { markSeen(); $('#chatbadge').hidden = true; }
  }
  $('#chathead').addEventListener('click', () => openChat($('#chat').dataset.open !== 'true'));
  $('#chatform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('#chatinput').value.trim(); if (!t) return;
    const tipo = e.target.dataset.tipo || 'chat';
    delete e.target.dataset.tipo;
    $('#chatinput').value = '';
    await send({ texto: t, tipo });
  });
  $('#chatinput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatform').requestSubmit(); } });
  await refresh();
  if (api.mode !== 'demo') setInterval(refresh, 30000);

  // ----- aprobar / pedir cambios
  function status(msg) { $('#pstatus').textContent = msg; }
  // por qué algo no abre completo: se borra solo
  function avisoApertura(msg) {
    if (!msg) return;
    status(msg);
    setTimeout(() => { if ($('#pstatus').textContent === msg) status(''); }, 9000);
  }
  // Etapas que ve el cliente (dueño, 2026-12-15): Propuesta · Tu aprobación · Aprobado · En fabricación.
  // «Borrador» y «En estudio» son internas y no se muestran. «En fabricación» solo si el estudio lo marca en el proyecto.
  function paintPasos() {
    const PASOS = ['Propuesta', 'Tu aprobación', 'Aprobado', 'En fabricación']; // dentro de la función: quote() la llama antes de que se lea esta parte del archivo
    const ol = $('#ppasos'); if (!ol) return;
    const est = proyecto.estado || '';
    const actual = est === 'entregado' ? 4 : est === 'fabricacion' ? 3 : (est === 'aprobado' || proyecto.aprobacion) ? 2 : 1;
    ol.hidden = false;
    ol.innerHTML = PASOS.map((t, i) => `<li class="${i < actual ? 'hecho' : i === actual ? 'actual' : ''}"${i === actual ? ' aria-current="step"' : ''}><span class="paso-n">${esc(t)}</span>${i === actual ? '' : `<span class="sr-only">${esc(t)}</span>`}</li>`).join('');
    const cur = ol.querySelector('.actual .paso-n'); if (cur) cur.textContent = est === 'cambios' ? 'Cambios pedidos' : PASOS[actual];
    const sig = $('#ppasosig'); if (!sig) return;
    const ap = proyecto.aprobacion;
    sig.hidden = false;
    sig.textContent = actual === 1 ? `Al aprobar, pagas el anticipo del 50 %${lastQuote?.anticipo ? ` (${clp(lastQuote.anticipo)})` : ''} y pasamos a fabricación.`
      : actual === 2 ? `Aprobado${ap?.fecha ? ` el ${new Date(ap.fecha).toLocaleDateString('es-CL')}` : ''}. Te avisamos cuando empiece la fabricación.`
      : actual === 3 ? 'Tu proyecto está en fabricación.' : 'Tu proyecto fue entregado.';
  }
  function paintApproval() {
    paintPasos();
    const ap = proyecto.aprobacion;
    $('#papprove').hidden = aprobado() || isOwner;
    $('#pchanges').hidden = aprobado() || isOwner;
    const locked = aprobado() && !isOwner;
    pintarCotizar();
    $('#plock').hidden = !locked;
    document.querySelector('.papp-side').classList.toggle('is-locked', locked);
    if (ap) status(`Aprobado el ${new Date(ap.fecha).toLocaleDateString('es-CL')} · Total ${clp(ap.total)} · Anticipo ${clp(ap.anticipo)}${ap.modulos?.length ? ` · ${ap.modulos.length} mueble${ap.modulos.length > 1 ? 's' : ''}` : ''}.`);
  }
  paintApproval();

  // Lo que el cliente cambia en su portal se aplica de inmediato en la vista del estudio (dueño, 2026-12-09): cada 20 s se
  // vuelve a leer su elección y se actualizan el modelo y el precio; los paneles se ven al día al recargar.
  if (isOwner) {
    let ultima = JSON.stringify(proyecto.seleccion || null);
    setInterval(async () => {
      if (document.hidden) return;
      try {
        const d = await api.proyecto(), f = JSON.stringify(d.seleccion || null);
        if (d.congelado && !proyecto.congelado) { proyecto.congelado = true; proyecto.aprobacion = d.aprobacion; status('La propuesta quedó aprobada y congelada. Recarga la página para verla tal como se aprobó.'); return; }
        if (f === ultima) return;
        ultima = f; proyecto.seleccion = d.seleccion; proyecto.aprobacion = d.aprobacion;
        for (const k of Object.keys(sel)) delete sel[k];
        Object.assign(sel, armarSel(proyecto));
        scene.update(resolved()); paintSelection(); schedule();
        status('El cliente cambió su elección: ya se actualizó el modelo y el precio. Recarga la página para ver los paneles al día.');
      } catch { /* sin conexión: se reintenta */ }
    }, 10000);
  }

  if (api.mode === 'demo') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'link-btn'; b.textContent = 'Reiniciar demo';
    b.addEventListener('click', () => { api.reset(); location.reload(); });
    $('#pstatus').after(b);
  }

  $('#pchanges').addEventListener('click', () => {
    openChat(true);
    $('#chatinput').value = 'Me gustaría hacer estos cambios: ';
    $('#chatinput').focus();
    $('#chatform').dataset.tipo = 'cambios';
  });

  $('#pf-comuna')?.addEventListener('change', (e) => { e.target.classList.remove('falta'); if (e.target.value) $('#pstatus').textContent = ''; });
  const dlg = $('#papprovedlg');
  $('#papprove').addEventListener('click', () => {
    // sin comuna no se aprueba (dueño, 2026-12-06): el despacho va dentro del total y del 50 %; el Worker también lo exige
    if (lastQuote?.despacho?.estado === 'sin_comuna') {
      status('Falta tu comuna: complétala en «Mis datos» para calcular el despacho y poder aprobar.');
      irA('datos'); abrirPanel();
      const campo = $('#pf-comuna'); campo?.focus({ preventScroll: true }); campo?.classList.add('falta');
      return;
    }
    $('#pstatus').textContent = '';
    const r = resolved();
    $('#papsummary').innerHTML = `
      <table class="specs">
        <tr><th>Proyecto</th><td>${esc(proyecto.titulo)} · v${proyecto.version || 1}</td></tr>
        <tr><th>Melamina</th><td>${esc(r.melamina?.nombre || '—')}</td></tr>
        <tr><th>Tirador</th><td>${esc(r.tirador?.nombre || '—')}</td></tr>
        <tr><th>Cubierta</th><td>${esc(r.cubierta?.nombre || '—')}</td></tr>
        <tr><th>Borde</th><td>${esc(r.borde?.nombre || '—')}</td></tr>
        ${Object.keys(sel.materiales).length ? `<tr><th>Colores por pieza</th><td>${Object.entries(sel.materiales).map(([ref, id]) => `${esc(nombrePieza(ref))}: ${esc(byId(catalogo, id)?.nombre || id)}`).join('<br>')}</td></tr>` : ''}
        ${lastQuote?.modulos?.length > 1 ? `<tr><th>Muebles</th><td>${lastQuote.parcial ? lastQuote.modulos.filter((m) => m.incluido).map((m) => `${esc(m.nombre)} · ${clp(m.precio)}`).join('<br>') : 'Todo el proyecto'}</td></tr>` : ''}
        ${lastQuote?.despacho ? `<tr><th>Despacho</th><td>${lastQuote.despacho.estado === 'ok' ? `${esc(lastQuote.despacho.comuna)} · ${clp(lastQuote.despacho.monto)}` : lastQuote.despacho.estado === 'coordinar' ? `${esc(lastQuote.despacho.comuna)} · a coordinar` : 'Sin comuna (se coordina después)'}</td></tr>` : ''}
        <tr><th>Total</th><td><b>${lastQuote ? clp(lastQuote.total) : '—'}</b></td></tr>
        <tr><th>Anticipo 50%</th><td>${lastQuote ? clp(lastQuote.anticipo) : '—'}</td></tr>
      </table>`;
    $('#papcheck').checked = false;
    dlg.showModal();
  });
  dlg.addEventListener('close', async () => {
    if (dlg.returnValue !== 'ok') return;
    status('Registrando aprobación…');
    try {
      const { aprobacion } = await api.aprobar(sel);
      proyecto.aprobacion = aprobacion;
      paintApproval();
      await notifyApproval(proyecto, resolved(), aprobacion, api.mode, lastQuote?.parcial ? lastQuote.modulos.filter((m) => m.incluido).map((m) => m.nombre) : null);
      pintarMuebles(lastQuote);
      await refresh();
    } catch (e) { status(e.message); }
  });
}

// Aviso al estudio por correo (Web3Forms) + WhatsApp prellenado para coordinar el anticipo.
async function notifyApproval(p, r, ap, mode, muebles = null) {
  const resumen = [
    `Proyecto: ${p.titulo} (v${p.version || 1})`,
    `Cliente: ${p.cliente?.nombre || ''}`,
    ...(muebles?.length ? [`Muebles aprobados: ${muebles.join(', ')}`] : []),
    `Melamina: ${r.melamina?.nombre || '—'}`,
    `Tirador: ${r.tirador?.nombre || '—'}`,
    `Cubierta: ${r.cubierta?.nombre || '—'}`,
    `Borde de cubierta: ${r.borde?.nombre || '—'}`,
    ...(Object.keys(r.materiales || {}).length ? [`Colores por pieza: ${Object.keys(r.materiales).length} (ver el detalle en el portal)`] : []),
    `Total: ${clp(ap.total)}`,
    `Anticipo 50%: ${clp(ap.anticipo)}`,
  ].join('\n');
  if (mode !== 'demo' && window.DM.web3forms) {
    const fd = new FormData();
    fd.set('access_key', window.DM.web3forms);
    fd.set('subject', `Propuesta aprobada · ${p.titulo}`);
    fd.set('from_name', 'Portal DM Studio');
    fd.set('message', resumen);
    fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd }).catch(() => {});
  }
  const st = document.querySelector('#pstatus');
  if (window.DM.whatsapp) {
    const a = document.createElement('a');
    a.className = 'btn btn-wa btn-block'; a.target = '_blank'; a.rel = 'noopener';
    a.href = `https://wa.me/${window.DM.whatsapp}?text=${encodeURIComponent('Hola DM Studio, aprobé mi propuesta:\n' + resumen + '\n\n¿Cómo coordinamos el anticipo?')}`;
    a.textContent = 'Coordinar anticipo por WhatsApp';
    st.after(a);
  } else {
    st.textContent += ' Te contactaremos para coordinar el anticipo.';
  }
}
