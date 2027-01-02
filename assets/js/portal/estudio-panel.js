// Panel del estudio dentro del portal (dueño, 2026-12-09): el editor deja su trabajo como borrador («Pasar al estudio»);
// aquí se ve renderizado con la «Lámina» y con lo que elige el cliente, se ajusta la luz y recién se publica.
// Solo carga para el estudio (sesión de GitHub); el cliente nunca recibe nada de esto.
import { iniciarLuz } from '../editor/luz.js';
import { muros, metaMuro, espacioPortal, TONOS_LUZ, tapaSube, pistonDe, uid } from '../editor/modelo.js';
import { resumenPiston, DENSIDADES, CAMPOS_TAPA, ponerCampoTapa } from '../editor/pistones.js';
import { aMelamina, RETIRADAS } from '../editor/colores.js';
import { SOLUCIONES, ORDEN_SOLUCIONES } from '../editor/esquinero.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function iniciarPanelEstudio({ api, proyecto, refrescar, caja, cotizacion = () => null, materiales = null, suave = () => {}, piezas = () => ({}), insumosCaja = null, foco = () => null, recotizar = () => {} }) {
  const E = await import('../editor/proyecto.js'); // lectura y escritura del repo privado (sesión de GitHub de Decap)
  const id = proyecto.id;
  const fecha = (s) => (s ? new Date(s).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '');
  let cola = Promise.resolve(), estado = '', insumos = null;

  // Cubierta con pistones (dueño, 2026-12-12): las medidas del pistón y de la cubierta; el cálculo es el de `editor/pistones.js`
  const CAMPOS_PI = [['tapa_grados', 'Apertura si está despejado', '°', 1], ['tapa_piston', 'Pistón extendido (cm)', '', 1], ['tapa_comprimido', 'Pistón comprimido (cm)', '', .1], ['tapa_abajo_dz', 'Apoyo de abajo: adelante (cm)', '', .5], ['tapa_abajo_dy', 'Apoyo de abajo: bajo la bisagra (cm)', '', .5], ['tapa_espesor', 'Espesor de la cubierta (cm)', '', .5], ['tapa_extra', 'Peso extra: bastidor y tapa (kg)', '', 1], ['tapa_fuerza', 'Fuerza del pistón elegido (N, cada uno; 0 = el recomendado)', '', 10]];
  function bloquePistones(m) {
    const pl = pistonDe(m), val = (k) => (k === 'tapa_abajo_dy' ? -pl.A.y : k === 'tapa_grados' ? pl.grados : k === 'tapa_piston' ? pl.La : k === 'tapa_comprimido' ? pl.Lc : k === 'tapa_abajo_dz' ? pl.A.z : k === 'tapa_espesor' ? pl.dim.espesor : k === 'tapa_extra' ? pl.dim.extra : +m.tapa_fuerza > 0 ? +m.tapa_fuerza : 0);
    const cercana = Object.entries(DENSIDADES).find(([, d]) => d === Math.round(pl.dim.dens));
    return `<div class="ed-campo" data-pi="${esc(m.id)}"><b>${esc(m.nombre || m.id)}</b>
      <label class="small">Material de la cubierta<select class="ed-input" data-pic="tapa_densidad">${Object.entries(DENSIDADES).map(([n, d]) => `<option value="${d}"${cercana?.[1] === d ? ' selected' : ''}>${esc(n)} · ${d} kg/m³</option>`).join('')}${cercana ? '' : `<option value="${Math.round(pl.dim.dens)}" selected>Otro · ${Math.round(pl.dim.dens)} kg/m³</option>`}</select></label>
      ${CAMPOS_PI.map(([k, t, , st]) => `<label class="small">${t}<input class="ed-input" type="number" step="${st}" data-pic="${k}" value="${Math.round(val(k) * 100) / 100}"></label>`).join('')}
      <div data-pir>${resumenPiston(pl)}</div></div>`;
  }

  function pintar() {
    const b = proyecto.borrador;
    caja.hidden = false;
    caja.innerHTML = `<p class="eyebrow" style="margin:0 0 4px">Solo el estudio · publicación</p>
      <p class="small" id="pe-estado">${b
    ? `<b>Borrador del editor</b> (${esc(fecha(b.fecha))}). <b>El cliente todavía ve la versión ${proyecto.version}</b>, sin estos cambios.${b.nota ? `<br><span class="muted">Nota: ${esc(b.nota)}</span>` : ''}`
    : `Sin borrador: lo que ves es lo publicado (versión ${proyecto.version}). Los ajustes de luz de abajo quedan como borrador hasta que publiques.`}</p>
      <details class="pe-luz" data-modo="luz" open><summary>Luz y sombra</summary>
        <p class="small muted">Se guarda en el borrador de este proyecto. La luz entra por el muro que elijas y se ve en el modelo de al lado.</p>
        <div id="luz"></div></details>
      ${materiales ? `<details class="pe-luz" data-modo="proyecto"><summary>Materiales del proyecto</summary>
        <p class="small muted">Con lo que parte el cliente (él puede cambiarlo dentro de lo permitido). Se guarda en el borrador.</p>
        <label class="ed-campo">Melamina de frentes<select class="ed-input" data-mat="melamina">${materiales.melaminas.map((m) => `<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join('')}</select></label>
        <button type="button" class="btn" data-medidas>Medidas de planchas y tapacantos</button>
        <label class="ed-campo">Cubierta inicial<select class="ed-input" data-mat="cubierta"><option value="">Sin elegir (la primera disponible)</option>${materiales.cubiertas.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label>
        <p class="small muted" style="margin-top:8px">Colores por pieza: en «Personalizar» toca una pieza y un color (igual que el cliente). Con este botón pasan a ser la base del proyecto.</p>
        <button type="button" class="btn" data-pe="piezas">Adoptar los colores por pieza de esta vista como base</button>
      </details>` : ''}
      <details class="pe-luz" data-modo="luz"><summary>Iluminación por módulo</summary>
        <p class="small muted">Tono e intensidad de las luces LED de cada mueble. Se guarda en el borrador.</p>
        ${proyecto.modulos.filter((m) => m.luces?.length).map((m) => { const L = m.luces[0]; return `<div class="ed-campo" data-lm="${esc(m.id)}"><b>${esc(m.nombre || m.id)}</b> <small class="muted">${m.luces.length} luz${m.luces.length > 1 ? 'ces' : ''}</small>
          <select class="ed-input" data-lt>${Object.entries(TONOS_LUZ).map(([k, v]) => `<option value="${k}"${(L.tono || 'calida') === k ? ' selected' : ''}>${esc(v[0])}</option>`).join('')}</select>
          <input type="range" min="15" max="100" value="${Math.round((L.intensidad ?? .8) * 100)}" data-li title="Intensidad"></div>`; }).join('') || '<p class="small muted">Ningún mueble tiene luces.</p>'}
      </details>
      ${proyecto.modulos.some(tapaSube) ? `<details class="pe-luz" id="pe-pist" data-modo="cubiertas"><summary>Cubierta con pistones</summary>
        <p class="small muted">Medidas reales del pistón a gas y de sus apoyos. Con ellas se calculan al instante las cotas, el peso de la cubierta y los newton que debe tener el pistón; si no calza, te lo advierte. Se guarda en el borrador.</p>
        <div id="pe-pist-cuerpo">${proyecto.modulos.filter(tapaSube).map(bloquePistones).join('')}</div></details>` : ''}
      <details class="pe-luz" id="pe-cubvis" data-modo="cubiertas proyecto"><summary>Cubiertas que ve el cliente</summary>
        <p class="small muted">Elige qué colores de cubierta aparecen en el portal del cliente (por ejemplo, solo los que le interesan después de la visita técnica). Se guarda en el borrador y el cliente lo ve cuando publicas. <b>No borra nada del catálogo.</b></p>
        <div id="pe-cubvis-cuerpo" class="small"><span class="muted">Se carga al abrir.</span></div>
      </details>
      <details class="pe-luz" id="pe-esq" data-modo="proyecto"><summary>Soluciones de esquina para el cliente</summary>
        <p class="small muted">Los tipos de esquinero que el cliente puede elegir en su portal. <b>Vale para todos los proyectos.</b> Quitar uno solo lo oculta: sus datos y su código no se borran, y el tipo que ya tiene un esquinero (o que el cliente ya eligió) se sigue viendo, así ningún precio cambia. En el editor siguen todos.</p>
        <div id="pe-esq-cuerpo" class="small"><span class="muted">Se carga al abrir.</span></div>
      </details>
      <details class="pe-luz" id="pe-panol" data-modo="panol"><summary>Pañol</summary>
        <p class="small muted">Lo que le falta al modelo en revisión para comprarse y fabricarse: precios, stock, tapacanto y gastos fijos.</p>
        <div id="pe-panol-cuerpo" class="small"><span class="muted">Se revisa al abrir.</span></div>
      </details>
      <details class="pe-luz" id="pe-hist" data-modo="versiones"><summary>Cambios del cliente</summary>
        <p class="small muted">Lo que el cliente fue cambiando en su portal, por sesión: los cambios seguidos se juntan y lo que dejó como estaba no aparece.</p>
        <div id="pe-hist-cuerpo" class="small"><span class="muted">Se carga al abrir.</span></div>
      </details>
      <p class="eyebrow" style="margin:6px 0 0" data-modo="panol cubiertas versiones">Herramientas</p>
      <div class="pe-botones" data-modo="panol">
        <button type="button" class="btn" data-her="pdf" title="Desglose de materiales para imprimir o guardar como PDF">PDF de materiales</button>
        <button type="button" class="btn" data-her="imperial" title="Excel de cortes para el optimizador de Imperial">Cortes para Imperial</button>
        <button type="button" class="btn" data-her="plano" title="Láminas de taller: planta, isométrica, recorrido, fichas y piezas">Láminas de taller</button>
      </div>
      <div class="pe-botones" data-modo="cubiertas">
        <button type="button" class="btn" data-her="cubiertas" title="Ver los cortes de la cubierta y unir piezas">Cortes de cubierta</button>
      </div>
      <div class="pe-botones" data-modo="versiones">
        <button type="button" class="btn" data-her="tiempo" title="Cambios del proyecto en el tiempo">Línea de tiempo</button>
      </div>
      <div class="pe-botones">
        <button type="button" class="btn" data-pe="previa" title="Abre el portal tal como lo ve el cliente, sin guardar ni enviar nada">Vista previa del cliente</button>
        <button type="button" class="btn btn-red" data-pe="publicar">Publicar…</button>
        ${b ? '<button type="button" class="btn" data-pe="descartar">Descartar borrador</button>' : ''}
      </div>
      <p class="small form-status" id="pe-msg" role="status" aria-live="polite">${esc(estado)}</p>`;
    const sm = caja.querySelector('[data-mat=melamina]'), sc = caja.querySelector('[data-mat=cubierta]');
    if (sm && materiales) sm.value = materiales.actual().melamina || '';
    if (sc && materiales) sc.value = proyecto.opciones?.cubierta_inicial || '';
    luz = iniciarLuz({ modelo: () => ({ espacio: proyecto.espacio }), cambiar, muros: () => muros(espacioPortal(proyecto.espacio)), ponerMuroLuz });
    luz();
  }
  let luz = null;
  const msg = (t) => { estado = t; const el = caja.querySelector('#pe-msg'); if (el) el.textContent = t; };
  // el muro por donde entra la luz es uno solo (igual que en el editor)
  function ponerMuroLuz(e, i) {
    for (const q of [...(e.muros || []), ...(e.tramos || [])]) if (q) delete q.sol;
    if (i != null) metaMuro(e, i).sol = true;
  }
  // Un ajuste de luz: se ve al instante en el modelo y se guarda (de a uno, en orden) en el borrador del repo
  function cambiar(fn) {
    const firma = () => JSON.stringify([proyecto.espacio?.muros, proyecto.espacio?.tramos]), antes = firma();
    const d = { espacio: proyecto.espacio }; fn(d); proyecto.espacio = d.espacio;
    if (firma() !== antes) refrescar(); // cambió el muro de luz: la escena reordena el sol; la luz y sombra ya se vieron en vivo
    msg('Guardando en el borrador…');
    cola = cola.then(async () => {
      const { raw, sha } = await E.leerProyecto(id);
      const base = E.conBorrador(raw), dd = { espacio: JSON.parse(JSON.stringify(base.espacio || proyecto.espacio || {})) };
      fn(dd);
      raw.borrador = { ...(raw.borrador || {}), espacio: dd.espacio, fecha: new Date().toISOString() };
      await E.escribirProyecto(id, raw, sha, `Proyecto: «${id}» luz y sombra (borrador)`);
      proyecto.borrador = { nota: raw.borrador.nota || '', fecha: raw.borrador.fecha };
      msg('Guardado en el borrador. El cliente no lo ve hasta que publiques.');
    }).catch((e) => msg(`No se pudo guardar: ${e.message}`));
  }

  // Guarda en el borrador del repo lo que arma `construir(base)` (base = lo publicado más el borrador); de a uno, en orden
  function persistir(construir, nota) {
    msg('Guardando en el borrador…');
    cola = cola.then(async () => {
      const { raw, sha } = await E.leerProyecto(id);
      raw.borrador = { ...(raw.borrador || {}), ...construir(E.conBorrador(raw)), fecha: new Date().toISOString() };
      await E.escribirProyecto(id, raw, sha, `Proyecto: «${id}» ${nota} (borrador)`);
      proyecto.borrador = { nota: raw.borrador.nota || '', fecha: raw.borrador.fecha };
      msg('Guardado en el borrador. El cliente no lo ve hasta que publiques.');
    }).catch((e) => msg(`No se pudo guardar: ${e.message}`));
  }
  // Medidas de cada color (dueño, 2027-01-02): las planchas y los tapacantos que vende Imperial, igual que en el editor.
  // Un cambio de espesor vuelve a calcular las piezas del proyecto; todo queda en el borrador.
  let catalogo = null; // { C, cat, cfg, todos } se lee una vez, al usarlo
  const leerMedidas = () => (catalogo ||= (async () => {
    const [C, cat, cfg, todos] = await Promise.all([import('../editor/catalogo-imperial.js'), E.leerCatalogo(), E.leerPrecios(), window.MELAMINAS || fetch(`${window.DM.base}/assets/data/melaminas.json`).then((r) => r.json())]);
    if (!cat || !cfg) throw new Error('no se pudo leer el catálogo de Imperial');
    window.MELAMINAS = todos; return { C, cat, cfg, todos };
  })().catch((e) => { catalogo = null; throw e; }));
  async function masColores() { // en el estudio se puede partir con cualquier color que Imperial venda con plancha y tapacanto
    const s = caja.querySelector('[data-mat=melamina]'); if (!s || s.dataset.lleno) return;
    s.dataset.lleno = '1';
    try {
      const { C, cat, cfg, todos } = await leerMedidas(), ya = new Set([...s.options].map((o) => o.value)), v = s.value;
      const mas = todos.filter((m) => !ya.has(m.id) && !RETIRADAS.has(m.id) && C.planchasDe(cat, cfg, m.id).some((x) => x.sirve && x.stock > 0) && C.cantosDe(cat, cfg, m.id).some((c) => c.hay));
      if (mas.length) s.insertAdjacentHTML('beforeend', `<optgroup label="Más colores en Imperial">${mas.map((m) => `<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join('')}</optgroup>`);
      s.value = v || proyecto.opciones?.melamina_inicial || '';
    } catch (e) { console.warn('Catálogo de Imperial', e); }
  }
  const enEditor = (m) => m.tipo === 'isla' || m.tipo === 'esquinero' || m.anexo || JSON.stringify(m.columnas || '').includes('"rincon"'); // otro espesor mueve sus frentes
  async function medidas(mat) {
    try {
      msg('Leyendo las medidas de Imperial…'); await cola;
      const [{ C, cat, cfg, todos }, { elegirMedidas }, { raw }] = await Promise.all([leerMedidas(), import('../editor/medidas-dialogo.js'), E.leerProyecto(id)]);
      const modelo = E.aModelo(E.conBorrador(raw), uid), u = C.usados(modelo), nombre = (x) => todos.find((m) => m.id === x)?.nombre || x;
      const mats = [...u.keys()].filter((x) => todos.some((m) => m.id === x)); msg('');
      if (!mats.length) return msg('El proyecto todavía no tiene piezas de melamina.');
      const r = await elegirMedidas({ modelo, cat, cfg, mats, mat: u.has(mat) ? mat : mats[0], espesores: Object.fromEntries([...u].map(([c, x]) => [c, [...x.espesores].sort((a, b) => a - b)])), nombre, clase: 'pdialog', boton: 'btn btn-red', nota: 'Queda en el borrador y el precio se actualiza en cerca de un minuto.' });
      if (!r) return;
      const ids = [...(u.get(r.mat)?.muebles || [])], cambian = r.plancha ? modelo.modulos.filter((m) => ids.includes(m.id) && (+m.tablero || C.ESPESOR_ESTANDAR) !== +r.plancha.espesor) : [], fijo = cambian.find(enEditor);
      if (fijo) return msg(`«${fijo.nombre || fijo.id}» cambia de forma con otro espesor: pásalo a ${r.plancha.espesor} mm en el editor, donde se reacomodan sus puertas.`);
      persistir((base) => {
        const m = E.aModelo(base, uid), t = {}; C.aplicarMedida(m, cat, cfg, { ...r, ids }); C.completarCantos(m, cat, cfg); E.guardarMedidas(t, m);
        return { modulos: m.modulos.map(E.enRaw), despiece: E.armarDespiece(m), planchas_de: t.planchas_de || null, canto_de: t.canto_de || null, canto_auto: t.canto_auto || null };
      }, `medidas de ${nombre(r.mat)}`);
    } catch (e) { msg(`No se pudieron leer las medidas: ${e.message}`); }
  }
  caja.addEventListener('toggle', (e) => { if (e.target.open && e.target.querySelector?.('[data-mat=melamina]')) masColores(); }, true);
  caja.addEventListener('focusin', (e) => { if (e.target.matches('[data-mat=melamina]')) masColores(); });
  caja.addEventListener('click', (e) => { if (e.target.closest('[data-medidas]')) medidas(caja.querySelector('[data-mat=melamina]')?.value); });
  caja.addEventListener('change', (e) => {
    const s = e.target.closest('[data-mat]');
    if (s && materiales) { // melamina de frentes o cubierta inicial del proyecto
      const k = s.dataset.mat === 'melamina' ? 'melamina_inicial' : 'cubierta_inicial', v = s.value;
      materiales.aplicar(s.dataset.mat, v);
      persistir((base) => { const o = { ...(base.opciones || {}) }; if (v) o[k] = v; else delete o[k]; return { opciones: o }; }, s.dataset.mat === 'melamina' ? 'melamina de frentes' : 'cubierta inicial');
      if (v && s.dataset.mat === 'melamina') medidas(v); // al aplicar un color se muestran sus medidas
      return;
    }
    const f = e.target.closest('[data-lm]');
    if (f) { // luces de un mueble: tono e intensidad de todas
      const m = proyecto.modulos.find((x) => x.id === f.dataset.lm); if (!m) return;
      const tono = f.querySelector('[data-lt]').value, inten = Math.round(+f.querySelector('[data-li]').value) / 100, poner = (x) => { (x.luces || []).forEach((L) => { L.tono = tono; L.intensidad = inten; }); };
      poner(m); suave();
      persistir((base) => ({ modulos: (base.modulos || []).map((x) => { if (x.id === m.id) poner(x); return x; }) }), `luces de «${m.nombre || m.id}»`);
    }
  });
  caja.addEventListener('change', (e) => { // medidas del pistón de una cubierta que sube
    const i = e.target.closest('[data-pic]'), f = e.target.closest('[data-pi]'); if (!i || !f) return;
    const m = proyecto.modulos.find((x) => x.id === f.dataset.pi); if (!m) return;
    const k = i.dataset.pic, v = i.value;
    ponerCampoTapa(m, k, v);
    f.querySelector('[data-pir]').innerHTML = resumenPiston(pistonDe(m)); refrescar();
    persistir((base) => ({ modulos: (base.modulos || []).map((x) => { if (x.id !== m.id) return x; const r = { ...x }; ponerCampoTapa(r, k, v); return r; }) }), `pistón de «${m.nombre || m.id}»`);
  });
  caja.addEventListener('input', (e) => { // la intensidad se ve mientras se arrastra
    const f = e.target.closest('[data-lm]'); if (!f || !e.target.matches('[data-li]')) return;
    const m = proyecto.modulos.find((x) => x.id === f.dataset.lm); if (!m) return;
    (m.luces || []).forEach((L) => { L.intensidad = Math.round(+e.target.value) / 100; }); suave();
  });

  // Los colores por pieza que se ven en esta vista (los del cliente o los que se probaron aquí) pasan a ser la base del modelo
  function adoptarPiezas() {
    const sel = piezas() || {}, claves = Object.keys(sel);
    if (!claves.length) { msg('No hay colores por pieza en esta vista: toca una pieza en «Personalizar» y elige un color.'); return; }
    const aplicar = (m) => {
      const prev = typeof m.materiales === 'string' ? JSON.parse(m.materiales || '{}') : { ...(m.materiales || {}) };
      for (const [k, v] of Object.entries(sel)) { const i = k.indexOf('|'); if (i > 0 && k.slice(0, i) === m.id) prev[k.slice(i + 1)] = aMelamina(v); }
      m.materiales = JSON.stringify(prev); return m;
    };
    persistir((base) => ({ modulos: (base.modulos || []).map((m) => (claves.some((k) => k.startsWith(`${m.id}|`)) ? aplicar({ ...m }) : m)) }), `${claves.length} colores por pieza`);
  }

  // Insumos por mueble (pestaña «3 Insumos por mueble» del estudio)
  if (insumosCaja) { // la pestaña solo existe para el estudio; con ella, «Mis datos» pasa a ser la 4
    document.querySelector('#ptab-insumos')?.removeAttribute('hidden');
    const n = document.querySelector('.pvistas [data-vista="datos"] b'); if (n) n.textContent = '4';
  }
  // valor fijado por mueble (dueño, 2026-12-29): reemplaza al calculado; el cliente ve solo ese. Se guarda en el borrador
  document.addEventListener('dm-precio-fijo', (e) => { const { id: mid, valor, nombre } = e.detail || {};
    persistir((base) => ({ modulos: (base.modulos || []).map((m) => { if (m.id !== mid) return m; const { precio_fijo, ...r } = m; return valor > 0 ? { ...r, precio_fijo: valor } : r; }) }), valor > 0 ? `valor de «${nombre}»: $${valor}` : `valor de «${nombre}» vuelve al calculado`); });
  if (insumosCaja) import('./estudio-insumos.js').then((M) => { insumos = M.iniciarInsumos({ caja: insumosCaja, proyecto, foco, cotizacion, recotizar,
    desglose: async (mid) => (await herr()).desglose(mid),
    guardar: (mid, lista, nom) => persistir((base) => ({ modulos: (base.modulos || []).map((m) => { if (m.id !== mid) return m; const r = { ...m }; if (lista) r.insumos_extra = lista; else delete r.insumos_extra; return r; }) }), `insumos de «${nom}»`) });
    document.querySelector('.pvistas [data-vista="insumos"]')?.addEventListener('click', () => insumos.pintar()); });

  // ----- publicar la versión (lo que antes hacía el editor)
  function publicar() {
    const v = (+proyecto.version || 1) + 1;
    const dlg = document.createElement('dialog'); dlg.className = 'pdialog';
    dlg.innerHTML = `<h2>Publicar</h2>
      <form class="form" style="margin-top:12px">
        <p class="small muted">${proyecto.borrador ? 'Se publica el borrador completo (modelo, materiales y luz).' : 'No hay borrador del editor: se publica lo de hoy con los ajustes de luz.'}</p>
        <label class="small" style="display:flex;gap:8px;margin:8px 0"><input type="radio" name="modo" value="avisar" checked><span><b>Publicar versión ${v} y avisar</b><br><span class="muted">Queda en el chat del cliente y le llega el aviso.</span></span></label>
        <label class="small" style="display:flex;gap:8px;margin:8px 0"><input type="radio" name="modo" value="silencio"><span><b>Solo actualizar el modelo</b><br><span class="muted">Sin mensaje ni aviso; sigue la versión ${v - 1}.</span></span></label>
        <label class="small" id="pe-msgl">¿Qué cambió?<textarea id="pe-texto" rows="3" required style="width:100%"></textarea></label>
        <label class="small" id="pe-av" style="display:flex;gap:8px;margin:8px 0"><input type="checkbox" id="pe-correo" checked> Avisar por correo</label>
        <div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-red" type="submit">Publicar versión ${v}</button><button class="btn" type="button" data-x>Cancelar</button></div>
        <div id="pe-res" class="small" style="margin-top:10px"></div>
      </form>`;
    document.body.append(dlg); dlg.showModal();
    const modo = () => { const s = dlg.querySelector('[name=modo]:checked').value === 'silencio'; dlg.querySelector('#pe-texto').required = !s; dlg.querySelector('#pe-av').hidden = s; dlg.querySelector('#pe-msgl').firstChild.textContent = s ? 'Nota para ti (opcional)' : '¿Qué cambió?'; };
    dlg.addEventListener('change', modo);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) dlg.close(); });
    dlg.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const silencio = dlg.querySelector('[name=modo]:checked').value === 'silencio', texto = dlg.querySelector('#pe-texto').value.trim(), btn = e.submitter, out = dlg.querySelector('#pe-res');
      btn.disabled = true; btn.textContent = 'Publicando…';
      try {
        await cola; // que termine de guardarse cualquier ajuste de luz
        const { raw, sha } = await E.leerProyecto(id);
        const nuevo = E.conBorrador(raw), ver = (+raw.version || 1) + (silencio ? 0 : 1);
        nuevo.version = ver;
        if (!silencio && nuevo.estado === 'cambios') nuevo.estado = 'propuesta';
        const titulo = silencio ? `Proyecto: «${id}» actualizado sin aviso (versión ${ver})${texto ? ` · ${texto}` : ''}` : `Proyecto: «${id}» versión ${ver} · ${texto}`;
        const { commit } = await E.escribirProyecto(id, nuevo, sha, titulo.slice(0, 200));
        const mel = aMelamina(nuevo.opciones?.melamina_inicial || ''), cub = nuevo.opciones?.cubierta_inicial || '';
        proyecto.borrador = null; proyecto.version = ver;
        if (silencio) {
          let sync = true; try { await E.api('sincronizar', { method: 'POST', p: id, body: { melamina: mel, cubierta: cub } }); } catch { sync = false; }
          out.innerHTML = `<p class="ed-ok">Publicado sin avisar (commit ${commit}). El cliente lo ve en cerca de un minuto.${sync ? '' : ' No se pudo actualizar la melamina del cliente.'}</p>`;
        } else {
          const r = await E.api('mensajes', { method: 'POST', p: id, body: { texto: `Versión ${ver}: ${texto}`, tipo: 'version', avisar: dlg.querySelector('#pe-correo').checked, melamina: mel, cubierta: cub } });
          const perfil = (await api.perfil().catch(() => ({}))).perfil || {}, cli = { ...(nuevo.cliente || {}), ...(perfil.telefono ? { telefono: perfil.telefono } : {}) };
          const wa = perfil.avisos_whatsapp !== false && cli.telefono ? E.linkWhatsApp(cli, `Hola ${(perfil.nombre || cli.nombre || '').split(' ')[0]}, publiqué la versión ${ver} de tu proyecto «${nuevo.titulo}»: ${texto}\n\nRevísala aquí: ${new URL(`${window.DM.base}/proyectos/`, location.origin).href}${nuevo.access_key ? `\n\nTu clave de acceso: ${nuevo.access_key}` : ''}`) : null;
          out.innerHTML = `<p class="ed-ok">Versión ${ver} publicada (commit ${commit}). ${esc(E.textoAviso[r.aviso] || '')}</p>${wa ? `<a class="btn" href="${wa}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : ''}`;
        }
        estado = ''; pintar();
        btn.textContent = 'Listo'; btn.disabled = true;
      } catch (err) { out.innerHTML = `<p class="ed-error" style="color:#e6837f">${esc(err.message)}</p>`; btn.disabled = false; btn.textContent = 'Reintentar'; }
    });
  }

  // Abre el portal del cliente en otra pestaña con su clave (solo en el fragmento de la URL) y en modo vista previa
  async function vistaPreviaCliente() {
    const w = window.open('', '_blank'); // se abre ya, dentro del clic, para que el navegador no lo bloquee
    try {
      const { raw } = await E.leerProyecto(id);
      if (!raw.access_key) throw new Error('El proyecto no tiene clave de acceso.');
      if (!w) throw new Error('El navegador bloqueó la pestaña nueva: permítela para este sitio.');
      w.location.href = `${location.origin}${window.DM.base}/proyectos/?previa=1#${encodeURIComponent(raw.access_key)}`;
    } catch (e) { w?.close(); msg(`No se pudo abrir la vista previa: ${e.message}`); }
  }

  async function descartar() {
    if (!confirm('¿Descartar el borrador? Se pierde lo que dejó el editor y los ajustes de luz; el cliente sigue con lo publicado.')) return;
    try {
      await cola;
      const { raw, sha } = await E.leerProyecto(id);
      delete raw.borrador;
      await E.escribirProyecto(id, raw, sha, `Proyecto: «${id}» borrador descartado`);
      location.reload();
    } catch (e) { msg(`No se pudo descartar: ${e.message}`); }
  }

  // Soluciones de esquina que ve el cliente (dueño, 2026-12-14): `esquinas_cliente` en config/precios.json (sin el campo, todas).
  // Es un ajuste general: se guarda directo en la configuración (no en el borrador) y el Worker lo aplica en ~1 min.
  let esqVisibles = null, esqAgregar = false;
  const nombreSol = (k) => `${SOLUCIONES[k]?.nombre || k}`;
  function pintarEsquinas() {
    const c = caja.querySelector('#pe-esq-cuerpo'); if (!c || !esqVisibles) return;
    const ocultas = ORDEN_SOLUCIONES.filter((k) => !esqVisibles.includes(k));
    c.innerHTML = `${esqVisibles.length ? esqVisibles.map((k) => `<div class="pe-esq-fila"><span>${esc(nombreSol(k))}</span><button type="button" class="btn" data-esq-quitar="${esc(k)}" title="${esqVisibles.length > 1 ? 'Ocultar al cliente (no se borra)' : 'Debe quedar al menos una'}"${esqVisibles.length > 1 ? '' : ' disabled'}>Quitar</button></div>`).join('')
      : ''}
      ${ocultas.length ? `<button type="button" class="btn pe-esq-mas" data-esq-mas aria-expanded="${esqAgregar}">+ Agregar solución</button>
        ${esqAgregar ? `<div class="pe-esq-ocultas"><p class="muted" style="margin:6px 0 4px">Ocultas al cliente:</p>${ocultas.map((k) => `<div class="pe-esq-fila"><span>${esc(nombreSol(k))}</span><button type="button" class="btn" data-esq-poner="${esc(k)}">Mostrar al cliente</button></div>`).join('')}</div>` : ''}` : ''}`;
  }
  async function cargarEsquinas() {
    const c = caja.querySelector('#pe-esq-cuerpo'); if (!c) return;
    c.innerHTML = '<span class="muted">Cargando…</span>';
    try {
      const { cfg } = await E.leerPreciosSha();
      esqVisibles = Array.isArray(cfg.esquinas_cliente) && cfg.esquinas_cliente.length ? ORDEN_SOLUCIONES.filter((k) => cfg.esquinas_cliente.includes(k)) : [...ORDEN_SOLUCIONES];
      pintarEsquinas();
    } catch (err) { c.textContent = `No se pudo leer la configuración de precios: ${err.message}`; }
  }
  async function cambiarEsquina(k, ver) {
    const c = caja.querySelector('#pe-esq-cuerpo');
    c?.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try {
      const { cfg, sha } = await E.leerPreciosSha(); // se vuelve a leer: otro cambio (Decap) pudo llegar entremedio
      const actual = Array.isArray(cfg.esquinas_cliente) && cfg.esquinas_cliente.length ? cfg.esquinas_cliente : [...ORDEN_SOLUCIONES];
      const lista = ORDEN_SOLUCIONES.filter((x) => (x === k ? ver : actual.includes(x)));
      if (!lista.length) throw new Error('debe quedar al menos una solución (vacío = todas).');
      cfg.esquinas_cliente = lista;
      await E.escribirPrecios(cfg, sha, `Precios: ${ver ? 'mostrar' : 'ocultar'} al cliente la esquina «${nombreSol(k)}»`);
      esqVisibles = cfg.esquinas_cliente; if (ver && esqVisibles.length === ORDEN_SOLUCIONES.length) esqAgregar = false;
      pintarEsquinas();
      msg(`${ver ? 'Visible' : 'Oculta'} para el cliente: «${nombreSol(k)}». Los portales lo ven en cerca de un minuto.`);
    } catch (err) { pintarEsquinas(); msg(`No se pudo guardar: ${err.message}`); }
  }
  caja.addEventListener('click', (e) => {
    const q = e.target.closest('[data-esq-quitar]'), p = e.target.closest('[data-esq-poner]'), mas = e.target.closest('[data-esq-mas]');
    if (q) cambiarEsquina(q.dataset.esqQuitar, false); else if (p) cambiarEsquina(p.dataset.esqPoner, true); else if (mas) { esqAgregar = !esqAgregar; pintarEsquinas(); }
  });

  // Cubiertas que ve el cliente (dueño, 2026-12-26): `opciones.cubiertas` del proyecto (nombres; vacío = todas), que el Worker ya
  // aplica al armar el portal. Se elige por material (casilla del grupo) o por color (esfera); se guarda en el borrador.
  let cvCat = null, cvSel = null, cvCotizar = [], cvTimer = null;
  const slugN = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const urlImg = (img) => new URL(`${window.DM.base}/${String(img).replace(/^\//, '')}`, window.location.href).href;
  function grupoCub(mid) { return cvCat.cubiertas.filter((c) => (c.material || '') === mid).map((c) => slugN(c.nombre)); }
  function armarCubVis() {
    const c = caja.querySelector('#pe-cubvis-cuerpo'); if (!c) return;
    const ids = new Set(cvCat.materiales.map((m) => m.id)), grupos = cvCat.materiales.filter((m) => m?.id && grupoCub(m.id).length).map((m) => ({ id: m.id, nombre: m.nombre || m.id, fab: m.fabricante }));
    if (cvCat.cubiertas.some((x) => !ids.has(x.material || ''))) grupos.push({ id: '', nombre: 'Otros', fab: '' });
    const esfera = (x) => `<button type="button" class="pe-cv-c" data-cv="${esc(slugN(x.nombre))}" data-busca="${esc(slugN(`${x.nombre} ${x.codigo || ''}`))}" title="${esc(x.nombre)}${x.codigo ? ` · ${esc(x.codigo)}` : ''}${x.sin_stock ? ' · sin stock' : ''}"><i style="background-color:${esc(x.color || '#cfc9bc')}${x.imagen ? `;background-image:url('${esc(urlImg(x.imagen))}')` : ''}"></i><span>${esc(x.nombre)}</span></button>`;
    c.innerHTML = `<p class="pe-cv-n" id="pe-cv-n" aria-live="polite"></p>
      <div class="pe-cv-barra"><button type="button" class="btn" data-cv-todas>Mostrar todas</button><button type="button" class="btn" data-cv-cot title="Las que el cliente dejó para cotizar y las que agregaste en la lámina de cubiertas">Solo las que se cotizan</button></div>
      <div class="pe-cv-aviso" id="pe-cv-aviso" hidden></div>
      <input type="search" class="ed-input" data-cv-buscar placeholder="Buscar color, código o material" aria-label="Buscar cubierta">
      ${grupos.map((g) => `<details class="pe-cv-g" data-cvm="${esc(g.id)}"><summary><input type="checkbox" data-cvg="${esc(g.id)}" aria-label="Todo ${esc(g.nombre)}"><span>${esc(g.nombre)}${g.fab ? ` <small class="muted">· ${esc(g.fab)}</small>` : ''}</span><small data-cvc></small></summary>
        <div class="pe-cv-lista">${cvCat.cubiertas.filter((x) => (g.id ? x.material === g.id : !ids.has(x.material || ''))).map(esfera).join('')}</div></details>`).join('')}`;
    refrescarCubVis();
  }
  function refrescarCubVis() {
    const c = caja.querySelector('#pe-cubvis-cuerpo'); if (!c || !cvCat) return;
    const total = cvCat.cubiertas.length, n = cvSel.size;
    c.querySelector('#pe-cv-n').textContent = n === total ? `El cliente ve todas las cubiertas (${total}).` : `El cliente ve ${n} de ${total} cubiertas.`; c.querySelector('#pe-cv-n').textContent += ' Se guarda solo en el borrador: el cliente lo ve cuando publiques.';
    c.querySelectorAll('[data-cv]').forEach((b) => b.setAttribute('aria-pressed', String(cvSel.has(b.dataset.cv))));
    c.querySelectorAll('[data-cvm]').forEach((g) => {
      const idsG = [...g.querySelectorAll('[data-cv]')].map((b) => b.dataset.cv), k = idsG.filter((i) => cvSel.has(i)).length, ck = g.querySelector('[data-cvg]');
      ck.checked = k === idsG.length; ck.indeterminate = k > 0 && k < idsG.length; g.querySelector('[data-cvc]').textContent = `${k}/${idsG.length}`;
    });
    const av = [], oculta = (v) => v && !cvSel.has(slugN(v));
    if (oculta(proyecto.opciones?.cubierta_inicial)) av.push('La cubierta inicial del proyecto quedó oculta: el cliente partirá con otra. Cámbiala en «Materiales del proyecto».');
    const quedan = cvCotizar.filter(oculta).length; if (quedan) av.push(`${quedan} de las cubiertas que el cliente ya dejó para cotizar quedarán ocultas.`);
    const a = c.querySelector('#pe-cv-aviso'); a.hidden = !av.length; a.innerHTML = av.map((t) => `<p>${esc(t)}</p>`).join('');
  }
  function guardarCubVis() {
    clearTimeout(cvTimer); msg('Guardando la lista de cubiertas…');
    cvTimer = setTimeout(() => {
      const todas = cvSel.size === cvCat.cubiertas.length, nombres = cvCat.cubiertas.filter((x) => cvSel.has(slugN(x.nombre))).map((x) => x.nombre);
      persistir((base) => { const o = { ...(base.opciones || {}) }; if (todas) delete o.cubiertas; else o.cubiertas = nombres; return { opciones: o }; }, todas ? 'cubiertas: el cliente ve todas' : `cubiertas visibles al cliente (${nombres.length})`);
    }, 900);
  }
  function ponerCubVis(ids, ver) {
    const nuevo = new Set(cvSel); for (const i of ids) { if (ver) nuevo.add(i); else nuevo.delete(i); }
    if (!nuevo.size) { msg('Debe quedar al menos una cubierta visible.'); refrescarCubVis(); return; }
    cvSel = nuevo; refrescarCubVis(); guardarCubVis();
  }
  async function cargarCubVis() {
    const c = caja.querySelector('#pe-cubvis-cuerpo'); if (!c) return;
    c.innerHTML = '<span class="muted">Cargando…</span>';
    try {
      const [{ raw }, cfg] = await Promise.all([E.leerProyecto(id), E.leerPrecios()]);
      if (!cfg) throw new Error('hace falta la sesión de GitHub.');
      const ef = E.conBorrador(raw), lista = (Array.isArray(ef.opciones?.cubiertas) ? ef.opciones.cubiertas : []).map(slugN);
      cvCat = { cubiertas: (cfg.cubiertas || []).filter((x) => x?.nombre && x.oculta !== true), materiales: cfg.cubiertas_materiales || [] };
      const todas = cvCat.cubiertas.map((x) => slugN(x.nombre));
      cvSel = new Set(lista.length ? todas.filter((i) => lista.includes(i)) : todas);
      let ex = ef.cubiertas_cotizar_estudio; try { if (typeof ex === 'string') ex = JSON.parse(ex); } catch { ex = []; }
      cvCotizar = [...new Set([...(proyecto.aprobacion?.cubiertas_cotizar || proyecto.seleccion?.cubiertas_cotizar || []), ...(Array.isArray(ex) ? ex : ex?.colores || [])].map(slugN))];
      armarCubVis();
    } catch (err) { c.textContent = `No se pudo leer el catálogo de cubiertas: ${err.message}`; }
  }
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cv]'); if (b && cvCat) { ponerCubVis([b.dataset.cv], !cvSel.has(b.dataset.cv)); return; }
    if (e.target.closest('[data-cv-todas]') && cvCat) { cvSel = new Set(cvCat.cubiertas.map((x) => slugN(x.nombre))); refrescarCubVis(); guardarCubVis(); return; }
    if (e.target.closest('[data-cv-cot]') && cvCat) {
      const k = new Set(cvCotizar.concat(slugN(proyecto.opciones?.cubierta_inicial || ''))), ids = cvCat.cubiertas.map((x) => slugN(x.nombre)).filter((i) => k.has(i));
      if (!ids.length) { msg('Todavía no hay cubiertas guardadas para cotizar.'); return; }
      cvSel = new Set(ids); refrescarCubVis(); guardarCubVis();
    }
  });
  caja.addEventListener('change', (e) => {
    const g = e.target.closest('[data-cvg]'); if (!g || !cvCat) return;
    const ids = [...caja.querySelectorAll(`[data-cvm="${CSS.escape(g.dataset.cvg)}"] [data-cv]`)].map((x) => x.dataset.cv);
    ponerCubVis(ids, g.checked);
  });
  caja.addEventListener('input', (e) => {
    if (!e.target.matches('[data-cv-buscar]')) return;
    const f = slugN(e.target.value);
    caja.querySelectorAll('[data-cvm]').forEach((g) => {
      const cs = [...g.querySelectorAll('[data-cv]')]; let hay = false;
      cs.forEach((x) => { const ok = !f || x.dataset.busca.includes(f) || slugN(g.querySelector('summary span').textContent).includes(f); x.hidden = !ok; hay ||= ok; });
      g.hidden = !hay; if (f) g.open = hay;
    });
  });

  let her = null;
  const herr = async () => (her ||= (await import('./estudio-herramientas.js')).herramientasEstudio({ proyecto, cotizacion, mensaje: msg, guardar: (cambio, nota) => persistir(() => cambio, nota) }));
  // Historial de lo que el cliente cambió en su portal (dueño, 2026-12-11): los ids del Worker se muestran con su nombre
  function lineaHistorial(x) {
    const mod = (i) => proyecto.modulos.find((m) => m.id === i)?.nombre || i;
    const nombre = (c, v) => (v == null || v === '' ? '—' : (c === 'melamina' ? materiales?.melaminas : c === 'cubierta' || c === 'cubiertas_mueble' ? materiales?.cubiertas : null)?.find((o) => o.id === v)?.nombre || v);
    const etiqueta = { melamina: 'Melamina', tirador: 'Tirador', cubierta: 'Cubierta', borde: 'Borde de la cubierta', union_cubierta: 'Unión del rincón de la cubierta' };
    if (x.mas || x.menos) {
      if (x.c === 'modulos') return [x.menos?.length && `Dejó de cotizar: ${x.menos.map(mod).join(', ')}`, x.mas?.length && `Volvió a cotizar: ${x.mas.map(mod).join(', ')}`].filter(Boolean).join(' · ');
      return `${x.c === 'cubiertas_cotizar' ? 'Cubiertas a cotizar' : x.c}: ${[x.mas?.length && `+ ${x.mas.map((v) => nombre('cubierta', v)).join(', ')}`, x.menos?.length && `− ${x.menos.map((v) => nombre('cubierta', v)).join(', ')}`].filter(Boolean).join(' ')}`;
    }
    if (x.c === 'materiales') { const [i, ...r] = x.k.split('|'); return `Color de ${mod(i)} · ${r.join(' · ')}: ${nombre('melamina', x.de)} → ${nombre('melamina', x.a)}`; }
    if (x.c === 'cubiertas_mueble') return `Cubierta de ${mod(x.k)}: ${nombre('cubierta', x.de)} → ${nombre('cubierta', x.a)}`;
    if (x.c === 'esquineros') return `Tipo de esquina de ${mod(x.k)}: ${x.de ?? '—'} → ${x.a ?? '—'}`;
    if (x.c === 'repisas') return `Repisas (${mod(String(x.k).split('|')[0])}): ${x.de ?? '—'} → ${x.a ?? '—'}`;
    return `${etiqueta[x.c] || x.c}: ${nombre(x.c, x.de)} → ${nombre(x.c, x.a)}`;
  }
  async function cargarHistorial() {
    const c = caja.querySelector('#pe-hist-cuerpo'); if (!c) return;
    c.innerHTML = '<span class="muted">Cargando…</span>';
    try {
      const { historial = [] } = await api.historial();
      c.innerHTML = historial.length ? historial.map((h) => `<div class="ed-campo"><b>${esc(fecha(h.inicio))}${h.fin - h.inicio > 60000 ? ` – ${esc(new Date(h.fin).toLocaleTimeString('es-CL', { timeStyle: 'short' }))}` : ''}</b><ul style="margin:4px 0 0 16px">${h.cambios.map((x) => `<li>${esc(lineaHistorial(x))}</li>`).join('')}</ul></div>`).join('')
        : '<span class="muted">Todavía no hay cambios del cliente guardados.</span>';
    } catch (err) { c.textContent = `No se pudo cargar: ${err.message}`; }
  }
  caja.addEventListener('toggle', async (e) => { // se revisa cada vez que se abre (el evento no sube: se escucha en captura, por si el panel se repinta)
    if (e.target.id === 'pe-hist' && e.target.open) { cargarHistorial(); return; }
    if (e.target.id === 'pe-esq' && e.target.open) { cargarEsquinas(); return; }
    if (e.target.id === 'pe-cubvis' && e.target.open) { cargarCubVis(); return; }
    if (e.target.id !== 'pe-panol' || !e.target.open) return;
    const c = caja.querySelector('#pe-panol-cuerpo'); c.innerHTML = '<span class="muted">Revisando…</span>';
    try { c.innerHTML = await (await herr()).panol(); } catch (err) { c.textContent = `No se pudo revisar: ${err.message}`; }
  }, true);
  caja.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-tiendas]');
    if (t) {
      t.disabled = true; t.textContent = 'Leyendo…';
      const c = caja.querySelector('#pe-panol-cuerpo');
      try { c.innerHTML = await (await herr()).panol(true); } catch (err) { c.textContent = `No se pudo actualizar: ${err.message}`; }
      return;
    }
    const h = e.target.closest('[data-her]');
    if (h) {
      h.disabled = true; msg('Preparando…');
      try { await (await herr())[h.dataset.her](); msg(''); } catch (err) { msg(`No se pudo: ${err.message}`); }
      h.disabled = false; return;
    }
  });
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pe]'); if (!b) return;
    if (b.dataset.pe === 'publicar') publicar(); else if (b.dataset.pe === 'previa') vistaPreviaCliente(); else if (b.dataset.pe === 'piezas') adoptarPiezas(); else descartar();
  });
  pintar();
}
