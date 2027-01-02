// Herramientas del estudio (dueño, 2026-12-09): plano técnico, Excel para Imperial, PDF de materiales y línea de tiempo.
// Salen del modelo que está en revisión (borrador del editor si lo hay, si no lo publicado), no de lo que haya abierto el editor.
import { despiece, resumenDespiece } from '../editor/despiece.js';
import { optimizarDespiece } from '../editor/optimizador.js';
import { resumenInsumos } from '../editor/insumos.js';
import { descargarImperial, skuDe } from '../editor/imperial.js';
import { hayRollos, colorTapacanto, elegirTapacanto, comprarRollos, textoRollos, estadoTapacanto } from '../editor/tapacantos.js';
import { gastosQueFaltan } from '../editor/insumos.js';
import { cantosPorColor } from '../editor/despiece.js';
import { laminasHTML } from '../editor/laminas.js';
import { personalizarLaminas, leerLaminas } from '../editor/laminas-editar.js';
import { cortesCubierta, svgPiezas, centroDe, esquinas, slugCub, fusionarPiezas, separarPieza, moverCorte, agregarCorte, quitarCorteManual, lineasCortes, recortarExtremo } from '../editor/cubierta-cortes.js';
import { muros, espacioPortal } from '../editor/modelo.js';
import { uid } from '../editor/modelo.js';
import { aplicarRepisas } from '../editor/repisas.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clp = (v) => `$${Math.round(+v || 0).toLocaleString('es-CL')}`;
const REPO = 'dmstudio-cl/proyectos-clientes';

// Materiales de un mueble: [nombre, resumen, piezas]. «piezas» es lo que se cobra en esa fila, para poder comprobarlo:
// nombre y medida final de cada una (las iguales, juntas).
export function filasDesglose(modelo, d, id, nombreMat) {
  const piezas = d.piezas.filter((x) => x.m === id), hm = d.por_modulo?.[id] || {}, por = {};
  const cm = (v) => String(Math.round(+v * 10) / 10).replace('.', ',');
  const lista = (ps) => { const g = new Map(); for (const x of ps) { const k = `${x.nombre}|${x.tipo === 'pino' ? `${cm(Math.max(+x.ancho || 0, +x.alto || 0))} cm de largo` : `${cm(x.ancho)} × ${cm(x.alto)} cm`}`; g.set(k, (g.get(k) || 0) + 1); }
    return [...g].map(([k, n]) => { const [nombre, medida] = k.split('|'); return [`${n > 1 ? `${n} × ` : ''}${nombre}`, medida]; }); };
  for (const x of piezas.filter((y) => y.tipo !== 'pino')) { const k = x.material === 'frente' ? modelo.frente : x.material; (por[k] ||= []).push(x); }
  const filas = Object.entries(por).map(([k, ps]) => [`${nombreMat(k)}`, `${ps.length} pieza${ps.length === 1 ? '' : 's'} · ${ps.reduce((s, x) => s + (+x.ancho * +x.alto) / 1e4, 0).toFixed(2)} m²`, lista(ps)]);
  const pinos = piezas.filter((x) => x.tipo === 'pino'), pino = pinos.reduce((s, x) => s + Math.max(+x.ancho || 0, +x.alto || 0), 0);
  if (pino) filas.push(['Pino 1x4', `${(pino / 100).toFixed(2)} m`, lista(pinos)]);
  for (const [t, n] of [['tinta', 'Tinte y sellador sobre pino'], ['blanca', 'Pintura blanca sobre pino'], ['acrilica', 'Pintura acrílica sobre pino']]) {
    const ps = pinos.filter((x) => x.pintar === t);
    if (ps.length) filas.push([n, `${(ps.reduce((s, x) => s + +x.ancho, 0) / 100).toFixed(2)} m`]);
  }
  if (hm.bisagras) filas.push(['Bisagras', `${hm.bisagras}`]);
  for (const [largo, n] of Object.entries(hm.correderas || {})) if (n) filas.push([`Correderas ${largo.replace(/^o(\d+)$/, 'ocultas $1').replace(/^k(\d+)$/, '40 kg $1')} cm`, `${n}`]);
  if (hm.pistones) filas.push(['Pistones a gas', `${hm.pistones}`]);
  if (hm.led_cm) filas.push(['Tira LED', `${(hm.led_cm / 100).toFixed(2)} m`]);
  return filas;
}

export function herramientasEstudio({ proyecto, cotizacion, mensaje, guardar = () => {} }) {
  let E = null, aModelo = null, cache = null;
  async function modulos() { E ||= await import('../editor/proyecto.js'); aModelo ||= E.aModelo; return E; }
  // El modelo en revisión, con sus piezas calculadas
  async function cargar() {
    const P = await modulos();
    if (!window.MELAMINAS) window.MELAMINAS = await fetch(`${window.DM.base}/assets/data/melaminas.json`).then((r) => r.json()).catch(() => []);
    const { raw } = await P.leerProyecto(proyecto.id);
    // con borrador, la elección del cliente que el editor ya incorporó no manda (dueño, 2026-12-29: unión 90° del editor vs 45° vieja del cliente)
    const sel = raw.borrador ? P.soloNuevo(proyecto.seleccion, P.incorporada(raw.borrador, P.firmaMat(proyecto.seleccion))) : proyecto.seleccion;
    const efectivo = P.conBorrador(raw), modelo = aModelo(efectivo, uid);
    modelo.modulos = aplicarRepisas(modelo.modulos, proyecto.seleccion?.repisas); // con las repisas que eligió el cliente: cortes, plano y materiales
    const d = despiece(modelo);
    return { raw: efectivo, modelo, d, sel, cfg: await P.leerPrecios().catch(() => null) };
  }
  const nombreMat = (id) => (window.MELAMINAS || []).find((x) => x.id === id)?.nombre || id;
  function ventana(titulo, cuerpo, extraCss = '') {
    const w = window.open('', '_blank'); if (!w) { mensaje('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>
      body { font-family: system-ui, sans-serif; margin: 24px; color: #111; } h1 { margin: 0 0 2px; } h2 { margin: 22px 0 6px; font-size: 16px; } p.sub { color: #555; font-size: 13px; margin: 0 0 14px; }
      table { border-collapse: collapse; width: 100%; font-size: 13px; } th, td { border-bottom: 1px solid #ddd; padding: 5px 8px; text-align: left; } td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
      .tot td { font-weight: 700; border-top: 2px solid #111; } ${extraCss}
    </style></head><body>${cuerpo}</body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
  }

  // Láminas de taller (dueño, 2026-12-10): la ventana se abre al toque (si no, el navegador la bloquea) y se llena después
  // soloCubiertas: solo las hojas que se mandan a la marmolería a cotizar.
  // En la planta de «Cubiertas» (dueño, 2026-12-14) se unen piezas con «Editar» → elegir → «Fusionar» y se agregan colores
  // a cotizar con la esfera «+»: se guarda en el borrador y solo se vuelven a dibujar las hojas de cubiertas.
  let unidos = null, extras = null, cats = null, cotas = null, laminas = null; // lo de esta sesión; al abrir por primera vez manda lo guardado en el borrador
  const guardarUnidos = (lista) => { unidos = lista; guardar({ cubierta_fusiones: JSON.stringify(lista) }, 'cortes de cubierta'); };
  async function plano({ soloCubiertas = false, fusiones = null } = {}) {
    const w = window.open('', '_blank'); if (!w) { mensaje('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write('<!doctype html><meta charset="utf-8"><title>Láminas de taller</title><p style="font:15px system-ui;margin:24px">Dibujando las láminas… puede tardar unos segundos.</p>');
    try {
      const { raw, modelo, cfg, sel } = await cargar(), P = await modulos();
      unidos = fusiones ? [...fusiones] : unidos || [...(modelo.cubierta_fusiones || [])];
      if (!extras) { // lista de colores (antes) o { colores, categorias } (dueño, 2026-12-14: categorías de material a cotizar)
        let v = raw.cubiertas_cotizar_estudio; try { if (typeof v === 'string') v = JSON.parse(v); } catch { v = []; }
        extras = (Array.isArray(v) ? v : Array.isArray(v?.colores) ? v.colores : []).map(String);
        cats = (Array.isArray(v?.categorias) ? v.categorias : []).map(String);
      }
      modelo.cubierta_fusiones = unidos; // lo recién unido, aunque aún se esté guardando
      cotas ||= { ...(modelo.cubierta_cotas || {}) }; modelo.cubierta_cotas = cotas; // medidas corridas a lo largo de su cota
      P.aplicarCliente(modelo, sel); // con la melamina y los colores que eligió el cliente
      laminas ||= leerLaminas(raw.laminas); // lo personalizado de las láminas (dueño, 2027-01-02)
      const salida = {};
      const cotizar = proyecto.aprobacion?.cubiertas_cotizar || proyecto.seleccion?.cubiertas_cotizar || [];
      const opciones = (parcial = false) => ({ titulo: proyecto.titulo, version: proyecto.version, cfg, soloCubiertas, interactivo: true, parcial, coloresEstudio: extras, categoriasEstudio: cats, salida,
        seleccion: { ...sel, cubiertas_cotizar: cotizar } });
      const html = await laminasHTML(modelo, opciones());
      w.document.open(); w.document.write(html); w.document.close(); w.focus();
      activarLamina(w, { modelo, cfg, cotizar, opciones, salida, soloCubiertas });
    } catch (err) { w.close(); throw err; }
  }

  // se guarda como lista mientras no haya categorías propias, así un borrador anterior se lee igual
  const guardarCotizar = () => guardar({ cubiertas_cotizar_estudio: JSON.stringify(cats.length ? { colores: extras, categorias: cats } : extras) }, 'colores de cubierta a cotizar');
  function activarLamina(w, { modelo, cfg, cotizar, opciones, salida, soloCubiertas }) {
    const doc = w.document, estado = doc.querySelector('[data-lam-estado]');
    // Unir cubiertas (dueño, 2026-12-14): «Editar» arriba de la planta → tocar las cubiertas → «Fusionar»; se ven como una
    // sola al instante. Solo se fusionan piezas seguidas (a menos de 5 cm) y del mismo color; el 45° del rincón son 2 piezas.
    let editando = false, elegidas = [], ocupado = false, corteSel = null, cotaSel = null;
    const decir = (t) => { if (estado) estado.textContent = t; };
    const datos = () => { const o = opciones(); return { d: despiece(modelo), op: { cfg, seleccion: o.seleccion, fusiones: unidos } }; };
    const fusionada = (nombre) => { const { d, op } = datos(); return (cortesCubierta(modelo, d, op).piezas.find((p) => p.nombre === nombre)?.claves.length || 0) > 1; };
    function marcar() {
      const sec = doc.querySelector('section[data-cub]'), boton = (k) => doc.querySelector(`[data-lam="${k}"]`);
      sec?.classList.toggle('lam-editando', editando);
      boton('editar')?.setAttribute('aria-pressed', String(editando));
      if (boton('editar')) boton('editar').textContent = editando ? 'Listo' : 'Editar';
      const solo = doc.querySelector('[data-lam-solo-edit]'); if (solo) solo.hidden = !editando;
      const hay = new Set([...doc.querySelectorAll('section[data-cub] [data-pieza]')].map((e) => e.dataset.pieza));
      elegidas = elegidas.filter((n) => hay.has(n));
      doc.querySelectorAll('[data-pieza].sel').forEach((e) => e.classList.remove('sel'));
      for (const n of elegidas) doc.querySelectorAll(`[data-pieza="${CSS.escape(n)}"]`).forEach((e) => e.classList.add('sel'));
      if (boton('fusionar')) boton('fusionar').disabled = elegidas.length < 2;
      if (boton('separar')) boton('separar').disabled = elegidas.length !== 1 || !fusionada(elegidas[0]);
      if (boton('todos')) boton('todos').disabled = !unidos.length;
      if (boton('corte-mas')) boton('corte-mas').disabled = elegidas.length !== 1;
      mostrarCorte();
    }
    // cota del corte elegido (dueño, 2026-12-29): se escribe la distancia desde el inicio de la tira y el corte se mueve
    function mostrarCorte() {
      const panel = doc.querySelector('[data-lam-corte]'); if (!panel) return;
      const g = corteSel && editando ? doc.querySelector(`[data-corte="${CSS.escape(corteSel)}"]`) : null;
      doc.querySelectorAll('.lam-corte.sel').forEach((e) => e.classList.remove('sel'));
      if (!g || g.dataset.movible === undefined) { panel.hidden = true; return; }
      g.classList.add('sel'); panel.hidden = false;
      const desde = Math.round((+g.dataset.s - +g.dataset.ini) * 10) / 10, resto = Math.round((+g.dataset.fin - +g.dataset.s) * 10) / 10;
      panel.querySelector('[data-lam-corte-txt]').textContent = `Corte entre ${g.dataset.entre.replace(' ', ' | ')} · desde el inicio de la tira (queda ${resto} cm al final):`;
      panel.querySelector('[data-lam-largo]').value = desde;
    }
    function guardarCortes(cc, aviso) {
      modelo.cubierta_cortes = cc; redibujar(aviso); // redibujar recalcula las líneas del 3D y guarda
    }
    function moverElegido() {
      const v = +doc.querySelector('[data-lam-largo]')?.value, { d, op } = datos(), r = moverCorte(modelo, d, corteSel, v, op);
      if (r.error) { decir(r.error); return; }
      guardarCortes(r.cortes, `Corte movido: ${r.desde} cm desde el inicio y ${r.resto} cm al final. Se guardó en el borrador.`);
    }
    function agregarElegido() {
      if (elegidas.length !== 1) return;
      const { d, op } = datos(), r = agregarCorte(modelo, d, elegidas[0], op);
      if (r.error) { decir(r.error); return; }
      corteSel = r.id; elegidas = [];
      guardarCortes(r.cortes, 'Corte agregado al medio. Escribe su cota para moverlo. Se guardó en el borrador.');
    }
    function quitarElegido() {
      const g = corteSel && doc.querySelector(`[data-corte="${CSS.escape(corteSel)}"]`); if (!g) return;
      if (g.dataset.manual !== undefined) { const id = corteSel; corteSel = null; guardarCortes(quitarCorteManual(modelo, id).cortes, 'Corte quitado. Se guardó en el borrador.'); return; }
      guardarUnidos([...new Set([...unidos, corteSel])]); corteSel = null; redibujar('Corte quitado: las 2 piezas son una. Se guardó en el borrador.');
    }
    const ayuda = () => decir(elegidas.length ? `Elegidas: ${elegidas.join(' + ')}.${elegidas.length > 1 ? ' Aprieta «Fusionar».' : ' Toca las cubiertas seguidas que quieres juntar con ella.'}` : 'Toca las cubiertas que quieres fusionar (seguidas, a menos de 5 cm). En el rincón en 45° hay 2 piezas, una hacia cada lado.');
    // vuelve a dibujar solo las hojas de cubiertas, en su lugar, y numera de nuevo todas las hojas
    async function redibujar(aviso) {
      if (ocupado) return; ocupado = true; decir('Dibujando…'); cotaSel = null;
      try {
        modelo.cubierta_fusiones = unidos;
        // líneas de unión que dibuja el 3D (editor, estudio y cliente): se guardan con los cortes cuando cambian
        const { d, op } = datos(), L = lineasCortes(modelo, d, op), cc = modelo.cubierta_cortes || { mover: {}, extra: [] };
        if (JSON.stringify(cc.lineas || []) !== JSON.stringify(L) && (L.length || cc.lineas?.length)) {
          modelo.cubierta_cortes = { ...cc, lineas: L }; guardar({ cubierta_cortes: JSON.stringify(modelo.cubierta_cortes) }, 'cortes de cubierta');
        }
        const nuevas = await laminasHTML(modelo, opciones(true)), viejas = [...doc.querySelectorAll('section[data-cub]')];
        const t = doc.createElement('template'); t.innerHTML = nuevas;
        viejas[0]?.before(...doc.importNode(t.content, true).childNodes); viejas.forEach((e) => e.remove());
        pers.montar(); // ordena, numera y vuelve a poner lo personalizado
        marcar(); decir(aviso);
      } catch (err) { decir(`No se pudo dibujar: ${err.message}`); } finally { ocupado = false; }
    }
    function fusionar() {
      if (!editando || elegidas.length < 2) return;
      const { d, op } = datos(), r = fusionarPiezas(modelo, d, elegidas, op);
      if (r.error) { decir(r.error); return; }
      const antes = elegidas.join(' + '); guardarUnidos(r.fusiones); elegidas = [];
      redibujar(`${antes} ahora son una sola cubierta. Se guardó en el borrador.`);
    }
    function separar() {
      if (!editando || elegidas.length !== 1) return;
      const { d, op } = datos(), r = separarPieza(modelo, d, elegidas[0], op);
      if (r.error) { decir(r.error); return; }
      const cual = elegidas[0]; guardarUnidos(r.fusiones); elegidas = [];
      redibujar(`${cual} volvió a sus piezas. Se guardó en el borrador.`);
    }
    const alternar = (n) => { elegidas = elegidas.includes(n) ? elegidas.filter((x) => x !== n) : [...elegidas, n]; marcar(); ayuda(); };
    // lista de colores de cubierta para agregar a cotizar, agrupados por material (solo los de esa categoría si se da)
    function elegirColor(material = null) {
      const ya = new Set([...cotizar, ...extras, ...[...doc.querySelectorAll('[data-color-id]')].map((e) => e.dataset.colorId)]), mats = cfg?.cubiertas_materiales || [];
      const url = (img) => new URL(`${window.DM.base}/${String(img).replace(/^\//, '')}`, window.location.href).href;
      const lista = (cfg?.cubiertas || []).filter((c) => c?.nombre && !ya.has(slugCub(c.nombre)) && (material == null || (c.material || '') === material));
      const mt = material != null && mats.find((x) => x.id === material);
      const dlg = doc.createElement('dialog'); dlg.className = 'lam-dlg no-print';
      dlg.innerHTML = `<b>Agregar color a cotizar${mt ? ` · ${esc(mt.nombre)}` : ''}</b><input type="search" placeholder="Buscar por nombre, código o material" aria-label="Buscar color"><div class="lista"></div><p><button type="button" data-x>Cerrar</button></p>`;
      const pintarLista = (q = '') => {
        const f = slugCub(q), por = new Map();
        for (const c of lista) { const m = mats.find((x) => x.id === c.material); if (f && ![c.nombre, c.codigo, m?.nombre].some((t) => slugCub(t).includes(f))) continue; const k = m ? `${m.nombre}${m.fabricante ? ` · ${m.fabricante}` : ''}` : 'Otros'; (por.get(k) || por.set(k, []).get(k)).push(c); }
        dlg.querySelector('.lista').innerHTML = [...por].map(([k, cs]) => `<h4>${esc(k)}</h4>${cs.map((c) => `<button type="button" class="op" data-color="${esc(slugCub(c.nombre))}"><i style="background-color:${esc(c.color || '#cfc9bc')}${c.imagen ? `;background-image:url('${esc(url(c.imagen))}')` : ''}"></i><span>${esc(c.nombre)}${c.codigo ? `<br><small>${esc(c.codigo)}</small>` : ''}${c.oculta ? ' <small>(oculta al cliente)</small>' : ''}</span></button>`).join('')}`).join('') || '<p>No hay colores con ese nombre.</p>';
      };
      dlg.addEventListener('input', (e) => pintarLista(e.target.value));
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-x]')) return dlg.close();
        const b = e.target.closest('[data-color]'); if (!b) return;
        extras = [...extras, b.dataset.color]; dlg.close(); guardarCotizar();
        redibujar('Color agregado. Se guardó en el borrador.');
      });
      dlg.addEventListener('close', () => dlg.remove());
      doc.body.append(dlg); pintarLista(); dlg.showModal(); dlg.querySelector('input').focus();
    }
    // nueva categoría: un material de cubierta (granito, mármol…) que todavía no está en la lámina
    function elegirCategoria() {
      const ya = new Set([...doc.querySelectorAll('[data-mas-color][data-material]')].map((e) => e.dataset.material));
      const cuenta = (id) => (cfg?.cubiertas || []).filter((c) => c.material === id).length;
      const mats = (cfg?.cubiertas_materiales || []).filter((m) => m?.id && !ya.has(m.id) && cuenta(m.id));
      const dlg = doc.createElement('dialog'); dlg.className = 'lam-dlg no-print';
      dlg.innerHTML = `<b>Agregar categoría de cubierta</b><p style="margin:4px 0 10px;color:#555">Después eliges los colores de esa categoría que quieres cotizar.</p><div class="lista">${mats.map((m) => `<button type="button" class="op" data-cat="${esc(m.id)}"><span><b>${esc(m.nombre)}</b>${m.fabricante ? `<br><small>${esc(m.fabricante)}</small>` : ''}<br><small>${cuenta(m.id)} colores</small></span></button>`).join('') || '<p>Ya están todas las categorías.</p>'}</div><p><button type="button" data-x>Cerrar</button></p>`;
      dlg.addEventListener('click', async (e) => {
        if (e.target.closest('[data-x]')) return dlg.close();
        const b = e.target.closest('[data-cat]'); if (!b) return;
        cats = [...cats, b.dataset.cat]; dlg.close(); guardarCotizar();
        await redibujar('Categoría agregada. Elige sus colores. Se guardó en el borrador.');
        elegirColor(b.dataset.cat);
      });
      dlg.addEventListener('close', () => dlg.remove());
      doc.body.append(dlg); dlg.showModal();
    }
    doc.addEventListener('click', (e) => {
      if (ocupado) return;
      const b = e.target.closest('[data-lam]');
      if (b && !b.disabled && b.dataset.lam === 'editar') { editando = !editando; elegidas = []; marcar(); if (editando) ayuda(); else decir('Para unir cubiertas, aprieta «Editar» arriba de la planta. La esfera «+» agrega colores a cotizar.'); return; }
      if (editando) { // en edición, tocar un corte elige las piezas de cada lado
        const g = e.target.closest('[data-corte]');
        if (g) { const entre = [...new Set(g.dataset.entre.split(' ').filter(Boolean))]; corteSel = g.dataset.corte; elegidas = [...new Set([...elegidas, ...entre])]; marcar(); ayuda(); if (g.dataset.movible !== undefined) decir('Corte elegido: escribe su distancia desde el inicio y aprieta «Mover».'); return; }
        const p = e.target.closest('[data-pieza]'); if (p && p.closest('section[data-cub]')) { alternar(p.dataset.pieza); return; }
      }
      const mc = e.target.closest('[data-mas-color]'); if (mc) { elegirColor(mc.dataset.material ?? null); return; }
      if (e.target.closest('[data-mas-categoria]')) { elegirCategoria(); return; }
      const q = e.target.closest('[data-quitar-color]');
      if (q) { extras = extras.filter((x) => x !== q.dataset.quitarColor); guardarCotizar(); redibujar('Color quitado. Se guardó en el borrador.'); return; }
      const qc = e.target.closest('[data-quitar-cat]');
      if (qc) { // la categoría y los colores que el estudio agregó en ella
        const mid = qc.dataset.quitarCat, deEsa = new Set((cfg?.cubiertas || []).filter((c) => c.material === mid).map((c) => slugCub(c.nombre)));
        cats = cats.filter((x) => x !== mid); extras = extras.filter((x) => !deEsa.has(x)); guardarCotizar(); redibujar('Categoría quitada. Se guardó en el borrador.'); return;
      }
      if (!b || b.disabled) return;
      if (b.dataset.lam === 'fusionar') fusionar();
      else if (b.dataset.lam === 'separar') separar();
      else if (b.dataset.lam === 'corte-ok') moverElegido();
      else if (b.dataset.lam === 'corte-mas') agregarElegido();
      else if (b.dataset.lam === 'cotas-ver') { for (const k of Object.keys(cotas)) if (cotas[k] === 'x') delete cotas[k]; modelo.cubierta_cotas = cotas; guardar({ cubierta_cotas: JSON.stringify(cotas) }, 'medidas de la lámina de cubiertas'); redibujar('Cotas borradas: vuelven a verse.'); }
      else if (b.dataset.lam === 'corte-quitar') quitarElegido();
      else if (b.dataset.lam === 'todos') { guardarUnidos([]); elegidas = []; redibujar('Se pusieron todos los cortes. Se guardó en el borrador.'); }
      else if (b.dataset.lam === 'imprimir') w.print();
    });
    // la medida de una cota se arrastra a lo largo de su línea (dueño, 2026-12-14); se guarda la posición (0 a 1) en el borrador
    let arr = null;
    const enSvg = (svg, e) => new w.DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    // Un clic en el número escribe el largo (mueve el corte de uno de sus extremos); arrastrar el número lo corre a lo largo de la
    // línea; arrastrar la línea (o el número hacia los lados) corre la cota entera hacia la cubierta o lejos de ella (dueño, 2026-12-29)
    doc.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('.lam-cota-t, .lam-cota-lin');
      if (!g && cotaSel) { doc.querySelectorAll('.lam-cota-sel').forEach((n) => n.classList.remove('lam-cota-sel')); cotaSel = null; }
      if (!g || ocupado) return;
      const lin = g.classList.contains('lam-cota-lin');
      let u = [1, 0], largo = 1, base = .5;
      if (!lin) { const [x1, y1, x2, y2] = g.dataset.l.split(' ').map(Number); largo = Math.hypot(x2 - x1, y2 - y1); if (largo < 1) return; u = [(x2 - x1) / largo, (y2 - y1) / largo]; base = +g.dataset.f || .5; }
      e.preventDefault(); g.setPointerCapture?.(e.pointerId); g.classList.add('arrastre');
      const svg = g.parentNode, v0 = cotas[g.dataset.cota], f0 = +(Array.isArray(v0) ? v0[0] : v0) > 0 ? +(Array.isArray(v0) ? v0[0] : v0) : .5, d0 = Array.isArray(v0) ? +v0[1] || 0 : 0;
      const pp = (g.dataset.p || '').split(' ').map(Number); // hacia dónde se corre la cota entera
      const sel = `[data-cota="${CSS.escape(g.dataset.cota)}"]`;
      arr = { g, lin, svg, u, pp: pp.length === 2 ? pp : null, largo, base, f0, f: f0, d0, d: d0, p0: enSvg(svg, e), texto: doc.querySelector(`.lam-cota-t${sel}`), linea: doc.querySelector(`.lam-cota-lin${sel}`) };
    });
    doc.addEventListener('pointermove', (e) => {
      if (!arr) return;
      const p = enSvg(arr.svg, e), d = (p.x - arr.p0.x) * arr.u[0] + (p.y - arr.p0.y) * arr.u[1];
      if (!arr.lin) arr.f = Math.min(.95, Math.max(.05, arr.f0 + d / arr.largo));
      arr.d = arr.pp ? arr.d0 + (p.x - arr.p0.x) * arr.pp[0] + (p.y - arr.p0.y) * arr.pp[1] : arr.d0;
      const m = arr.lin ? 0 : (arr.f - arr.base) * arr.largo, q = arr.pp ? arr.d - arr.d0 : 0, px = arr.pp?.[0] || 0, pz = arr.pp?.[1] || 0;
      arr.texto?.setAttribute('transform', `translate(${(m * arr.u[0] + q * px).toFixed(2)} ${(m * arr.u[1] + q * pz).toFixed(2)})`);
      arr.linea?.setAttribute('transform', `translate(${(q * px).toFixed(2)} ${(q * pz).toFixed(2)})`);
    });
    doc.addEventListener('dblclick', (e) => {
      const g = e.target.closest('.lam-cota-t'); if (!g || ocupado || !g.dataset.info) return;
      const info = JSON.parse(g.dataset.info), v = w.prompt(`Largo de ${info.p} (cm). Se mueve el corte vecino, o el extremo que pisa a otra pieza (Mayús + doble clic: el inicio):`, String(info.largo).replace('.', ','));
      if (v != null) cambiarLargo(info, parseFloat(String(v).replace(',', '.')), e.shiftKey ? true : null);
    });
    // doble clic en el número de un largo: pide la medida y mueve el corte del extremo (el del final; si no hay, el del inicio)
    function cambiarLargo(info, nuevo, porInicio = null) {
      if (!(nuevo > 0)) { decir('Escribe un largo en cm.'); return; }
      const { d, op } = datos(), mismos = cortesCubierta(modelo, d, op).cortes.filter((c) => !c.fusionado && c.movible && c.rot === info.rot && Math.abs(c.v - info.v) < .6);
      const alFin = mismos.find((c) => Math.abs(c.s - info.s1) < .6), c = alFin || mismos.find((c2) => Math.abs(c2.s - info.s0) < .6);
      if (!c) { // sin corte que mover: se acorta la pieza por el extremo que pisa a otra
        const r = recortarExtremo(modelo, d, info, nuevo, op, porInicio); if (r.error) { decir(r.error); return; }
        guardarCortes(r.cortes, `${info.p} ahora mide ${nuevo} cm (se movió el ${r.extremo}). Se guardó en el borrador.`); return;
      }
      const r = moverCorte(modelo, d, c.id, (alFin ? info.s0 + nuevo : info.s1 - nuevo) - c.ini, op);
      if (r.error) { decir(r.error); return; }
      guardarCortes(r.cortes, `${info.p} ahora mide ${nuevo} cm (se movió el corte del ${alFin ? 'final' : 'inicio'}). Se guardó en el borrador.`);
    }
    const soltar = () => {
      if (!arr) return; const { g, lin, f, f0, d, d0 } = arr; arr = null; g.classList.remove('arrastre');
      const lejos = Math.abs(d - d0) >= .3; // en mm de la hoja
      if (Math.abs(f - f0) < .005 && !lejos) {
        g.ownerSVGElement.querySelectorAll('[transform]').forEach((n) => { if (n.dataset.cota === g.dataset.cota) n.removeAttribute('transform'); });
        // un clic elige la cota (se borra con Supr); doble clic en el número escribe el largo
        doc.querySelectorAll('.lam-cota-sel').forEach((n) => n.classList.remove('lam-cota-sel'));
        cotaSel = g.dataset.cota; doc.querySelectorAll(`[data-cota="${CSS.escape(cotaSel)}"]`).forEach((n) => n.classList.add('lam-cota-sel'));
        decir('Cota elegida: aprieta Supr para borrarla (doble clic en el número para escribir el largo).');
        return;
      }
      const dd = Math.round(d * 10) / 10, ff = Math.abs(f - .5) < .01 ? .5 : Math.round(f * 1000) / 1000;
      if (!dd && ff === .5) delete cotas[g.dataset.cota]; else cotas[g.dataset.cota] = dd ? [ff, dd] : ff;
      modelo.cubierta_cotas = cotas; guardar({ cubierta_cotas: JSON.stringify(cotas) }, 'medidas de la lámina de cubiertas');
      if (lejos) redibujar('Cota movida. Se guardó en el borrador.'); else decir('Medida movida. Se guardó en el borrador.');
    };
    doc.addEventListener('pointerup', soltar); doc.addEventListener('pointercancel', soltar);
    doc.addEventListener('keydown', (e) => {
      if (e.target.closest('input, dialog')) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && cotaSel) { // borrar la cota elegida (las repetidas)
        e.preventDefault(); cotas[cotaSel] = 'x'; cotaSel = null; modelo.cubierta_cotas = cotas;
        guardar({ cubierta_cotas: JSON.stringify(cotas) }, 'medidas de la lámina de cubiertas'); redibujar('Cota borrada. Se guardó en el borrador.');
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && editando) { e.preventDefault(); fusionar(); }
      else if (e.key === 'Escape' && editando) { elegidas = []; marcar(); ayuda(); }
    });
    marcar();
    const pers = personalizarLaminas(w, { datos: laminas, salida, soloCubiertas, guardar: (t) => guardar({ laminas: t }, 'láminas personalizadas') });
  }

  // Cortes de la cubierta (dueño, 2026-12-10): se elige un corte y con Supr las 2 piezas quedan como una
  async function cubiertas() {
    const { modelo, d, cfg, sel } = await cargar();
    unidos ||= [...(modelo.cubierta_fusiones || [])];
    const ver = () => cortesCubierta(modelo, d, { cfg, seleccion: sel, fusiones: unidos });
    if (!ver().piezas.length) { mensaje('Este modelo no tiene cubiertas.'); return; }
    const dlg = document.createElement('dialog'); dlg.className = 'pdialog pe-cub';
    document.body.append(dlg);
    let elegido = null;
    const W = modelo.espacio ? muros(espacioPortal(modelo.espacio)).filter((w) => !w.oculto) : [];
    const nombre = (p) => p.color.color?.nombre || 'Sin color elegido';
    const igual = (v) => v;
    function pintar() {
      const { piezas, cortes } = ver();
      const todos = piezas.flatMap((p) => p.rects.flatMap(esquinas));
      const xs = todos.map((p) => p[0]), zs = todos.map((p) => p[1]), x0 = Math.min(...xs) - 25, z0 = Math.min(...zs) - 25, w = Math.max(...xs) + 25 - x0, h = Math.max(...zs) + 25 - z0;
      const k = Math.max(w, h) / 300; // tamaño de letras y líneas según lo que ocupa la cocina
      const muro = W.map((m) => `<line x1="${m.a[0] - m.n[0] * 4}" y1="${m.a[1] - m.n[1] * 4}" x2="${m.b[0] - m.n[0] * 4}" y2="${m.b[1] - m.n[1] * 4}" stroke="#8d8981" stroke-width="8"/>`).join('');
      const lineas = cortes.map((c) => {
        const p = `x1="${c.p0[0]}" y1="${c.p0[1]}" x2="${c.p1[0]}" y2="${c.p1[1]}"`, sel = c.id === elegido, color = sel ? '#ff6a61' : '#ece7dd';
        const marca = c.fusionado ? `<line ${p} stroke="${color}" stroke-width="${k}" stroke-dasharray="${3 * k} ${4 * k}"/>` : `<line ${p} stroke="${color}" stroke-width="${(sel ? 3.5 : 2) * k}"/>`;
        return `<g data-corte="${esc(c.id)}" style="cursor:pointer" tabindex="0" role="button" aria-label="Corte de ${c.grados} grados">${marca}<line ${p} stroke="transparent" stroke-width="${14 * k}"/>
          <text x="${c.p1[0] + 3 * k}" y="${c.p1[1] + 10 * k}" font-size="${9 * k}" fill="${color}">${c.fusionado ? 'unido' : `${c.grados}°`}</text></g>`;
      }).join('');
      const rotulos = piezas.map((p) => { const [x, z] = centroDe(p); return `<text x="${x}" y="${z + 4 * k}" font-size="${11 * k}" font-weight="700" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="${2 * k}" paint-order="stroke" style="pointer-events:none">${p.nombre}</text>`; }).join('');
      const c = cortes.find((x) => x.id === elegido);
      dlg.innerHTML = `<h2>Cortes de cubierta</h2>
        <p class="small muted">Toca una línea para elegir el corte y aprieta <b>Supr</b>: las dos piezas quedan como una. Se guarda en el borrador y sale en las láminas.</p>
        <svg class="pe-cub-plano" viewBox="${x0} ${z0} ${w} ${h}">${muro}${svgPiezas(piezas, igual, igual, { relleno: (p) => p.color.color?.color || '#6f6a62', borde: '#b4322e', grosor: k })}${lineas}${rotulos}</svg>
        <div class="pe-botones">
          <button type="button" class="btn btn-red" data-cu="unir"${c && !c.fusionado && !c.fijo ? '' : ' disabled'}>Unir (Supr)</button>
          <button type="button" class="btn" data-cu="cortar"${c?.fusionado ? '' : ' disabled'}>Volver a cortar</button>
          <button type="button" class="btn" data-cu="todos"${unidos.length ? '' : ' disabled'}>Poner todos los cortes</button>
          <button type="button" class="btn" data-cu="hoja">Hoja para la marmolería</button>
          <button type="button" class="btn" data-cu="cerrar">Cerrar</button>
        </div>
        <p class="small" role="status">${c ? `${c.tipo === 'rincon' ? `Unión del rincón en ${c.grados}°` : c.tipo === 'material' ? 'Cambio de color: son 2 losas distintas, no se puede unir' : c.tipo === 'modulo' ? 'Unión entre 2 muebles' : 'Corte por el largo máximo del material'}${c.fusionado ? ` · unido: ahora es la pieza ${c.entre[0]}.` : ` · entre ${c.entre.join(' y ')}.`}${c.aviso ? ` <span class="pe-cub-aviso">Ojo: queda ${c.aviso}.</span>` : ''}` : cortes.some((x) => x.aviso) ? '<span class="pe-cub-aviso">Hay un corte a menos de 15 cm de un calado: tócalo para verlo.</span>' : cortes.length ? 'Ningún corte elegido.' : 'Esta cubierta no lleva cortes.'}</p>
        <table class="small pe-cub-tabla">${piezas.map((p) => `<tr><td><b>${p.nombre}</b></td><td>${p.medida} cm${p.enL ? ' (en L)' : ''}</td><td>${esc(nombre(p))}${p.aviso ? `<br><span class="pe-cub-aviso">${esc(p.aviso)}</span>` : ''}</td></tr>`).join('')}</table>`;
      (dlg.querySelector('[data-cu="unir"]:not([disabled])') || dlg.querySelector('[data-cu="cerrar"]')).focus({ preventScroll: true });
    }
    const cambiar = (lista) => { guardarUnidos(lista); pintar(); };
    const unir = () => { const c = ver().cortes.find((x) => x.id === elegido); if (c && !c.fusionado && !c.fijo) cambiar([...unidos, c.id]); };
    dlg.addEventListener('click', (e) => {
      const g = e.target.closest('[data-corte]'); if (g) { elegido = g.dataset.corte; pintar(); return; }
      const b = e.target.closest('[data-cu]'); if (!b || b.disabled) return;
      if (b.dataset.cu === 'unir') unir(); else if (b.dataset.cu === 'cortar') cambiar(unidos.filter((x) => x !== elegido)); else if (b.dataset.cu === 'todos') cambiar([]); else if (b.dataset.cu === 'hoja') plano({ soloCubiertas: true, fusiones: [...unidos] }).catch((err) => mensaje(err.message)); else dlg.close();
    });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); unir(); } });
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal(); pintar();
  }

  // Excel para el optimizador de Imperial, uno por melamina (el SKU de la plancha y del tapacanto salen de la configuración de precios)
  async function imperial() {
    const { modelo, d, cfg } = await cargar();
    const grupos = optimizarDespiece(d, { frente: modelo.frente });
    if (!grupos.length) { mensaje('El modelo no tiene tableros de melamina.'); return; }
    const dlg = document.createElement('dialog'); dlg.className = 'pdialog';
    dlg.innerHTML = `<h2>Excel para Imperial</h2><p class="small muted">Uno por melamina y espesor. Sube cada archivo al optimizador de Imperial.</p>
      <div class="optlist" style="margin:12px 0">${grupos.map((g, i) => `<button type="button" class="opt" data-i="${i}"><span><b>${esc(nombreMat(g.material))}</b> · ${g.espesor} mm<br><small class="muted">${g.planchas} plancha${g.planchas > 1 ? 's' : ''} · ${g.piezas.length} piezas</small></span></button>`).join('')}</div>
      <p class="small" id="imp-msg" role="status"></p><button class="btn" type="button" data-x>Cerrar</button>`;
    document.body.append(dlg); dlg.showModal();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('click', async (e) => {
      if (e.target.closest('[data-x]')) return dlg.close();
      const b = e.target.closest('[data-i]'); if (!b) return;
      const g = grupos[+b.dataset.i], msg = dlg.querySelector('#imp-msg');
      try {
        const pl = (cfg?.planchas || []).find((x) => x.codigo === g.material);
        const sku = skuDe(pl?.url_imperial); let tapacanto = pl?.tapacanto_sku || '', pedido = '';
        if (hayRollos(cfg)) {
          const col = colorTapacanto(cfg, g.material), el = col && elegirTapacanto(cfg, col, 15);
          if (el && !el.motivo) {
            const m = cantosPorColor(modelo, d.piezas).filter((t) => (t.color === 'frente' ? modelo.frente : t.color) === g.material).reduce((n, t) => n + t.m, 0);
            const r = comprarRollos(el.rollos, m || 1); tapacanto = r.rollos[0]?.sku || tapacanto; pedido = textoRollos(r.rollos);
          }
        }
        await descargarImperial(g, { sku, tapacanto, archivo: `imperial-${slug(proyecto.titulo)}-${slug(nombreMat(g.material))}-${g.espesor}mm` });
        msg.textContent = sku ? `Descargado (SKU ${sku}${tapacanto ? `, tapacanto ${tapacanto}` : ''}).${pedido ? ` Tapacanto a pedir: ${pedido}.` : ''}` : 'Descargado sin SKU: agrega el link de Imperial de esa plancha en la configuración de precios.';
      } catch (err) { msg.textContent = `No se pudo crear el Excel: ${err.message}`; }
    });
  }

  // PDF con el desglose de materiales (se imprime o se guarda como PDF desde el navegador)
  async function pdfMateriales() {
    const { modelo, d, cfg } = await cargar(), q = cotizacion?.() || null;
    const grupos = optimizarDespiece(d, { frente: modelo.frente }), h = d.herrajes || {}, ins = resumenInsumos(d, cfg?.herrajes || {});
    const filas = (a) => a.map(([k, v]) => `<tr><td>${k}</td><td class="num">${v}</td></tr>`).join('');
    const herr = [['Bisagras', h.bisagras], ['Bisagras rectas', h.bisagras_rectas], ['Bisagras semicurvas', h.bisagras_semicurvas], ['Bisagras curvas', h.bisagras_curvas], ['Bisagras de 180°', h.bisagras_180], ['Pistones a gas', h.pistones],
      ...Object.entries(h.correderas || {}).map(([l, n]) => [`Correderas de ${l.replace(/^o(\d+)$/, 'ocultas $1').replace(/^k(\d+)$/, '40 kg $1')} cm`, n]), ['Pino 1x4 (tiras de 3,2 m)', h.pino?.tiras]].filter(([, v]) => v);
    const cuerpo = `<h1>${esc(proyecto.titulo)}</h1><p class="sub">Desglose de materiales · versión ${proyecto.version}${proyecto.borrador ? ' + borrador del editor' : ''} · ${new Date().toLocaleDateString('es-CL')}</p>
      ${q ? `<h2>Valor</h2><table><tbody><tr><td>Total al cliente</td><td class="num">${clp(q.total)}</td></tr><tr><td>Anticipo 50 %</td><td class="num">${clp(q.anticipo)}</td></tr>${q.estudio ? `<tr><td>Subtotal de costos (con luz)</td><td class="num">${clp(q.estudio.subtotal)}</td></tr><tr><td>Mano de obra</td><td class="num">${clp(q.estudio.mano_obra)}</td></tr>` : ''}</tbody></table>` : ''}
      <h2>Planchas por melamina</h2><table><thead><tr><th>Material</th><th class="num">Espesor</th><th class="num">Piezas</th><th class="num">Planchas</th></tr></thead><tbody>
        ${grupos.map((g) => `<tr><td>${esc(nombreMat(g.material))}</td><td class="num">${g.espesor} mm</td><td class="num">${g.piezas.length}</td><td class="num">${g.planchas}</td></tr>`).join('')}</tbody></table>
      <h2>Herrajes</h2><table><tbody>${filas(herr)}</tbody></table>
      <h2>Tapacanto</h2><table><tbody>${filas((d.tapacanto_det || []).map((t) => [`${t.tono === 'blanco' ? 'Blanco' : 'Color'} ${String(t.mm).replace('.', ',')} mm`, `${String(t.m).replace('.', ',')} m`]))}<tr class="tot"><td>Total</td><td class="num">${String(d.tapacanto_m).replace('.', ',')} m</td></tr></tbody></table>
      ${ins.led_m || ins.soportes || ins.anclajes ? `<h2>Insumos</h2><table><tbody>${filas([ins.led_m ? ['Tira LED con perfil', `${ins.led_m.toFixed(2).replace('.', ',')} m`] : null, ins.tramos ? ['Conectores e interruptores', ins.tramos] : null, ins.soportes ? ['Soportes de repisa', ins.soportes] : null, ins.anclajes ? ['Anclajes de aéreos', ins.anclajes] : null].filter(Boolean))}</tbody></table>` : ''}`;
    ventana('Desglose de materiales', cuerpo);
  }

  // Línea de tiempo: los cambios del archivo del proyecto en el repositorio (publicaciones, borradores, luz)
  async function lineaTiempo() {
    const P = await modulos();
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?path=${encodeURIComponent(`proyectos/${proyecto.id}.json`)}&per_page=60`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${P.tokenGitHub()}` } });
    if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
    const cs = await res.json();
    const dlg = document.createElement('dialog'); dlg.className = 'pdialog'; dlg.style.width = 'min(94vw, 560px)';
    dlg.innerHTML = `<h2>Línea de tiempo</h2><p class="small muted">Cambios de este proyecto, del más reciente al más antiguo.</p>
      <ol style="list-style:none;margin:12px 0;padding:0;display:grid;gap:8px;max-height:55vh;overflow:auto">${cs.map((c) => {
    const m = String(c.commit.message).split('\n')[0].replace(/^Proyecto: /, ''), tipo = /versión \d+/.test(m) ? 'Versión' : /borrador|estudio/.test(m) ? 'Borrador' : /luz/.test(m) ? 'Luz' : 'Cambio';
    return `<li class="small" style="border-left:2px solid ${tipo === 'Versión' ? '#b4322e' : '#a97d4d'};padding-left:10px"><b>${tipo}</b> · ${new Date(c.commit.author.date).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}<br>${esc(m)}</li>`;
  }).join('') || '<li class="small muted">Sin cambios registrados.</li>'}</ol><button class="btn" type="button" data-x>Cerrar</button>`;
    document.body.append(dlg); dlg.showModal();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) dlg.close(); });
  }

  // Precios y stock leídos de Imperial y Homecenter por el Worker (cada hora, de a poco); «Actualizar» lee otra tanda ya.
  // Antes vivía en la ventana «Materiales» del editor, que quedó sin botón al pasar los materiales al estudio.
  async function tiendas(actualizar) {
    const P = await modulos();
    try {
      let aviso = '';
      if (actualizar) { const r = await P.api('precios/actualizar', { method: 'POST' }); aviso = `Se leyeron ${r.leidos} productos${r.fallas.length ? `, ${r.fallas.length} con error` : ''}${r.pendientes ? ` · quedan ${r.pendientes}: aprieta otra vez` : ''}.`; }
      const { filas, conLink } = await P.api('precios');
      const nom = (f) => (f.lista === 'herrajes' ? f.clave : f.lista === 'cholguan' ? `Cholguán ${f.clave}` : nombreMat(f.clave));
      const fecha = (t) => (t ? new Date(t).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—');
      return `<div class="pe-botones"><button type="button" class="btn" data-tiendas>Actualizar precios y stock</button></div>
        ${aviso ? `<p role="status">${esc(aviso)}</p>` : ''}
        <details><summary>${filas.length} precios leídos de ${conLink} links</summary>${filas.map((f) => `<div style="margin:6px 0"><b>${esc(nom(f))}</b> <span class="muted">· ${f.tienda === 'imperial' ? 'Imperial' : 'Homecenter'}</span><br>${f.precio ? clp(f.precio) : 'sin precio'} · ${f.stock === 1 ? 'con stock' : f.stock === 0 ? '<span style="color:#e6837f">sin stock</span>' : 'stock sin dato'} <span class="muted">· ${fecha(f.actualizado)}</span>${f.error ? `<br><span style="color:#e6837f">${esc(f.error)}</span>` : ''}</div>`).join('')}</details>`;
    } catch (e) { return `<p>No se pudieron consultar las tiendas: ${esc(e.message)}</p>`; }
  }

  // Pañol (dueño, 2026-12-10): qué tiene y qué le falta al proyecto para poder comprarse y fabricarse
  // (materiales sin precio, sin stock o sin tapacanto, y gastos fijos por agregar). Devuelve el HTML de la sección.
  async function panol(actualizar = false) {
    const deTiendas = await tiendas(actualizar); // primero: lo que se acaba de leer cuenta en lo de abajo
    const { raw, modelo, d, cfg } = await cargar();
    if (!cfg) return '<p class="small muted">Sin sesión de GitHub no se puede leer la configuración de precios.</p>';
    const usados = [...new Set(d.piezas.filter((p) => p.tipo === 'tablero').map((p) => (p.material === 'frente' ? modelo.frente : p.material)))].filter(Boolean);
    const conPrecio = new Set((cfg.planchas || []).filter((x) => +x.precio > 0 || x.url_imperial || x.url_sodimac).map((x) => x.codigo));
    const plancha = (m) => (cfg.planchas || []).find((x) => x.codigo === m);
    const sinPrecio = usados.filter((m) => !conPrecio.has(m)), sinStock = usados.filter((m) => plancha(m)?.sin_stock);
    const sinCanto = usados.filter((m) => { try { return estadoTapacanto(cfg, m)?.ok === false; } catch { return false; } });
    const faltanGastos = raw.gastos_fijos ? [] : gastosQueFaltan(raw.costos, cfg.gastos_proyecto || []);
    const fila = (titulo, lista, ayuda) => `<div style="margin:6px 0"><b>${titulo}</b> ${lista.length ? `<span style="color:#e6837f">· ${lista.length}</span>` : '<span class="muted">· todo en orden</span>'}${lista.length ? `<br><span>${lista.map((m) => esc(typeof m === 'string' ? nombreMat(m) : m.item)).join(', ')}</span><br><span class="muted">${ayuda}</span>` : ''}</div>`;
    return `${deTiendas}${fila('Faltan precios', sinPrecio, 'Sin plancha en la configuración de precios: cárgala (precio o link) para que el cotizador la cuente.')}
      ${fila('Sin stock', sinStock, 'Imperial marca la plancha sin stock: el cliente la ve apagada.')}
      ${fila('Sin tapacanto disponible', sinCanto, 'La melamina no tiene tapacanto con stock: queda apagada para el cliente.')}
      ${fila('Gastos fijos por agregar', faltanGastos, 'Se agregan a «Costos internos» la primera vez que se publica.')}
      <p class="small muted" style="margin-top:6px">${usados.length} melamina${usados.length === 1 ? '' : 's'} en uso en el modelo en revisión.</p>`;
  }

  // Desglose de lo que lleva un mueble (cantidades, sin precios sueltos): tableros por material, pino, herrajes, luces y tapacanto
  async function desglose(id) {
    const { modelo, d } = await cargar();
    return filasDesglose(modelo, d, id, nombreMat);
  }

  return { cubiertas, plano, imperial, pdf: pdfMateriales, tiempo: lineaTiempo, panol, desglose };
}
