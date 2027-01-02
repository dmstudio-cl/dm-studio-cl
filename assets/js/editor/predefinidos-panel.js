// Pantalla de los módulos y secciones predefinidos (dueño, 2027-01-02): la biblioteca del Catálogo, el bloque del panel de
// un mueble que salió de ella y los cuadros para guardar y editar. Las reglas están en predefinidos.js.
// ed = { modelo(), base, leer(), escribir(cambio, mensaje), cambiar(fn), poner(m), variante(m, pre, v), ancho(m, cm), muro(), alCambiar(), aviso(t), esc }
import { mezclar, guardarEn, quitarDe, desdeModulo, puedeGuardarse, problemaDe, idDe, ubicarPredefinido, avisosPredef, armarColumnas, comoSet, comoSeccion, setEditable } from './predefinidos.js';
import { SETS, siluetaModulo } from './sets.js';

const cm = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const TIPO = { puerta: 'Puerta', puerta_doble: 'Puertas', cajon: 'Cajón', abierto: 'Abierto', panel: 'Placa fija', campana: 'Campana', sub: 'Fila dividida' };
const MEDIDAS = { ancho: 'Ancho', alto: 'Alto', fondo: 'Fondo' };

export function iniciarPredefinidos(caja, ed) {
  const { esc } = ed;
  let propios = null, lista = mezclar(ed.base, null), sets = [...SETS];
  const armar = () => {
    lista = mezclar(ed.base, propios);
    const todos = mezclar({ secciones: SETS }, propios) /* los sets del código son las de partida */.secciones;
    sets = todos.map((s) => (s.propio ? comoSet(s) : s));
    pintar(); ed.alCambiar();
  };
  const pre = (id) => lista.modulos.find((p) => p.id === id);
  const dibujo = (p) => { const a = p.medidas.ancho.de, h = p.medidas.alto.de, z = p.tipo === 'aereo' ? 0 : +p.zocalo || 0; return siluetaModulo(armarColumnas(p.columnas, a, h - z), a, h, z); };

  function pintar() {
    const grupos = [...new Set(lista.modulos.map((p) => p.grupo || 'Mis módulos'))];
    caja.innerHTML = grupos.map((g) => `<p class="ed-sets-grupo">${esc(g)}</p><div class="ed-predefs">${lista.modulos.filter((p) => (p.grupo || 'Mis módulos') === g).map((p) => `<div class="ed-predef">
      <button type="button" class="ed-set" data-predef="${esc(p.id)}" title="${esc(p.ayuda || p.nombre)}">${dibujo(p)}<span>${esc(p.nombre)}</span><small>${cm(p.medidas.ancho.de)} × ${cm(p.medidas.alto.de)} × ${cm(p.medidas.fondo.de)}</small></button>
      <button type="button" class="ed-predef-ed" data-predef-editar="${esc(p.id)}" aria-label="Editar «${esc(p.nombre)}»" title="Editar este predefinido">✎</button></div>`).join('')}</div>`).join('') + botonEscondidos('modulos');
  }
  const escondidos = (clase) => (propios?.[clase] || []).filter((x) => x.oculto);
  function botonEscondidos(clase) { const n = escondidos(clase).length; return n ? `<div class="ed-botones" style="margin-top:10px"><button type="button" data-predef-mostrar="${clase}">Mostrar los escondidos (${n})</button></div>` : ''; }
  caja.addEventListener('click', (e) => {
    if (e.target.closest('[data-predef-mostrar]')) { mostrarEscondidos('modulos'); return; }
    const ed1 = e.target.closest('[data-predef-editar]'); if (ed1) { dialogoModulo(pre(ed1.dataset.predefEditar)); return; }
    const b = e.target.closest('[data-predef]'); if (!b) return;
    const p = pre(b.dataset.predef), r = ubicarPredefinido(p, ed.modelo(), ed.muro());
    ed.poner(r.m);
    ed.aviso(`«${p.nombre}» agregado. ${r.notas.join(' ') || 'Quedó en el primer espacio libre del muro.'} ${p.variantes?.length ? 'Sus modificaciones están en el panel derecho. ' : ''}Ctrl+Z deshace.`);
  });

  // ----- bloque del panel de un mueble -----
  function bloque(m) {
    const p = m.predef && pre(m.predef), guardar = puedeGuardarse(m) ? '<button type="button" data-a="predef-guardar">Guardar como predefinido…</button>' : '';
    if (!p) return guardar ? `<div class="ed-botones" style="margin-bottom:12px">${guardar}</div>` : '';
    const av = avisosPredef(m, p, ed.modelo());
    return `<div class="ed-plantilla"><p class="sub">Predefinido · ${esc(p.nombre)}</p>
      ${p.ayuda ? `<p class="ed-ayuda" style="margin:0">${esc(p.ayuda)}</p>` : ''}
      ${p.variantes?.length ? `<p class="sub">Modificaciones</p><div class="ed-botones"><button type="button" data-a="predef-var:-1">De partida</button>${p.variantes.map((v, i) => `<button type="button" data-a="predef-var:${i}">${esc(v.nombre)}</button>`).join('')}</div>
        <p class="ed-ayuda" style="margin:0">Cambian sus puertas y cajones. El lugar y los colores generales se mantienen.</p>` : ''}
      ${p.anchos?.length ? `<div class="ed-repisas" style="margin-top:0"><span>Ancho</span>${p.anchos.map((w) => `<button type="button" data-a="predef-ancho:${+w}"${Math.abs(+m.ancho - w) < .05 ? ' class="ed-primario"' : ''}>${cm(+w)}</button>`).join('')}<small>de ${cm(p.medidas.ancho.min)} a ${cm(p.medidas.ancho.max)} cm</small></div>` : ''}
      ${av.map((t) => `<p class="ed-sets-aviso" role="status">${esc(t)}</p>`).join('')}
      <div class="ed-botones">${guardar}<button type="button" data-a="predef-soltar" title="El mueble queda igual, sin este bloque">Dejar como mueble libre</button></div></div>`;
  }
  // Botones del bloque; devuelve true si era suyo
  function accion(a, m) {
    if (!a.startsWith('predef-')) return false;
    const p = m.predef && pre(m.predef);
    if (a === 'predef-guardar') dialogoModulo(p || null, m);
    else if (a === 'predef-soltar') ed.cambiar(() => { delete m.predef; });
    else if (p && a.startsWith('predef-var:')) {
      const v = p.variantes?.[+a.slice(11)] || null;
      ed.variante(m, p, v);
      const av = avisosPredef(m, p, ed.modelo());
      ed.aviso(`«${m.nombre}»: ${v ? v.nombre : 'de partida'}. ${av.length ? `${av[0]} ` : ''}Ctrl+Z deshace.`);
    } else if (a.startsWith('predef-ancho:')) ed.ancho(m, +a.slice(13));
    return true;
  }

  // ----- cuadros -----
  function abrir(titulo, cuerpo) {
    const d = document.createElement('dialog'); d.className = 'ed-dlg ed-dlg-predef';
    d.innerHTML = `<div class="ed-dlg-cab"><h2>${esc(titulo)}</h2><button type="button" data-cerrar aria-label="Cerrar">✕</button></div><form class="ed-dlg-cuerpo">${cuerpo}</form>`;
    d.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal(); return d;
  }
  const campoTexto = (n, label, v, extra = '') => `<label class="ed-campo ancho2">${label}<input type="text" name="${n}" value="${esc(v || '')}" maxlength="80" ${extra}></label>`;
  const campoCm = (n, label, v) => `<label class="ed-campo">${label}<span class="u" data-u="cm"><input type="number" name="${n}" value="${v ?? ''}" step="0.5" min="0"></span></label>`;
  const filasFijas = (pref, frentes) => frentes.map((f, j) => `<label class="ed-check"><input type="checkbox" name="${pref}f${j}"${f.fijo ? ' checked' : ''}${+f.alto > 0 ? '' : ' disabled'}> ${TIPO[f.tipo] || f.tipo}${+f.alto > 0 ? ` de ${cm(+f.alto)} cm de alto: no cambia` : ' (se reparte)'}</label>`).join('');
  async function guardar(d, clase, x, texto) { // escribe en el repo privado; si falla, el cuadro queda abierto con lo escrito
    const bs = [...d.querySelectorAll('button')], msg = d.querySelector('.ed-predef-msg'); bs.forEach((b) => { b.disabled = true; }); msg.textContent = 'Guardando…';
    try { propios = await ed.escribir((o) => (typeof x === 'string' ? quitarDe(o, clase, x) : guardarEn(o, clase, x)), `Predefinidos: ${texto}`); d.close(); armar(); ed.aviso(`Listo: ${texto}.`); return true; }
    catch (e) { msg.textContent = `No se pudo guardar. ${e.message}`; bs.forEach((b) => { b.disabled = false; }); return false; }
  }
  // Volver al de partida, quitar o esconder
  const botonesQuitar = (x) => (!x ? '' : x.propio ? `<button type="button" class="peligro" data-quitar>${x.deFabrica ? 'Volver al de partida' : 'Eliminar'}</button>` : '<button type="button" class="peligro" data-esconder>Esconder de la biblioteca</button>');
  function conQuitar(d, clase, x) {
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-quitar]') && confirm(x.deFabrica ? `¿Volver «${x.nombre}» a como venía? Se pierden tus cambios en este predefinido. Los muebles ya puestos no cambian.` : `¿Eliminar «${x.nombre}» de la biblioteca? Los muebles ya puestos no cambian.`)) guardar(d, clase, x.id, x.deFabrica ? `«${x.nombre}» vuelve al de partida` : `se eliminó «${x.nombre}»`);
      if (e.target.closest('[data-esconder]')) guardar(d, clase, { id: x.id, nombre: x.nombre, oculto: true }, `se escondió «${x.nombre}»`);
    });
  }

  // m: guardar ese mueble (como nuevo, en vez de p o como una modificación de p). Sin m: editar los datos de p.
  function dialogoModulo(p, m = null) {
    const x = m ? desdeModulo(m, {}) : p, real = m && { ancho: +m.ancho, alto: +m.alto, fondo: +m.profundidad };
    const med = (k) => (p ? { ...p.medidas[k], ...(m ? { de: real[k], min: Math.min(p.medidas[k].min, real[k]), max: Math.max(p.medidas[k].max, real[k]) } : {}) } : { de: real[k], min: Math.round(real[k] * .7), max: Math.round(real[k] * 1.3) });
    const d = abrir(m ? 'Guardar como predefinido' : `Editar «${p.nombre}»`, `
      ${m && p ? `<label class="ed-campo">Cómo guardarlo<select name="como"><option value="nuevo">Como un módulo nuevo</option><option value="var">Como una modificación de «${esc(p.nombre)}»</option><option value="este">En vez de «${esc(p.nombre)}»</option></select></label>` : ''}
      <div class="ed-campos">${campoTexto('nombre', 'Nombre', m ? (p ? `${m.nombre} propio` : m.nombre) : p.nombre, 'required')}</div>
      <div data-datos><div class="ed-campos">${campoTexto('grupo', 'Grupo de la biblioteca', p?.grupo || 'Mis módulos', 'list="predef-grupos"')}${campoTexto('ayuda', 'Nota (la ves al usarlo)', p?.ayuda, 'maxlength="300"').replace('maxlength="80" ', '')}</div>
        <datalist id="predef-grupos">${[...new Set(lista.modulos.map((q) => q.grupo))].map((g) => `<option value="${esc(g)}">`).join('')}</datalist>
        ${Object.entries(MEDIDAS).map(([k, n]) => `<p class="sub">${n}</p><div class="ed-campos tres">${campoCm(`${k}_de`, 'De partida', med(k).de)}${campoCm(`${k}_min`, 'Mínimo', med(k).min)}${campoCm(`${k}_max`, 'Máximo', med(k).max)}</div>`).join('')}
        <div class="ed-campos">${campoTexto('anchos', 'Anchos rápidos (cm, separados por espacio)', (p?.anchos || []).join(' '))}</div></div>
      <p class="sub">Qué no cambia cuando cambia el mueble</p>
      <p class="ed-ayuda">Lo marcado mantiene su medida; lo demás se reparte lo que queda.</p>
      ${x.columnas.map((c, i) => `<div class="ed-predef-col">${x.columnas.length > 1 ? `<label class="ed-check"><input type="checkbox" name="c${i}"${c.fijo ? ' checked' : ''}${+c.ancho > 0 ? '' : ' disabled'}> <b>Columna ${i + 1}</b>${+c.ancho > 1 ? ` · ${cm(+c.ancho)} cm de ancho: no cambia` : ''}</label>` : ''}${filasFijas(`c${i}`, c.frentes)}</div>`).join('')}
      ${!m && p.variantes?.length ? `<p class="sub">Modificaciones</p>${p.variantes.map((v, i) => `<label class="ed-check"><input type="checkbox" name="v${i}" checked> ${esc(v.nombre)}</label>`).join('')}<p class="ed-ayuda">Desmarca una para quitarla. Para sumar otra: pon el módulo, cámbialo y usa «Guardar como predefinido».</p>` : ''}
      <p class="ed-predef-msg" role="status"></p>
      <div class="ed-botones"><button type="submit" class="ed-primario">Guardar</button><button type="button" data-cerrar>Cancelar</button>${m ? '' : botonesQuitar(p)}</div>`);
    const f = d.querySelector('form'), como = () => f.elements.como?.value || (m ? 'nuevo' : 'este');
    f.elements.como?.addEventListener('change', () => { d.querySelector('[data-datos]').hidden = como() === 'var'; if (como() === 'este') f.elements.nombre.value = p.nombre; });
    if (!m) conQuitar(d, 'modulos', p);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const marcado = (n) => !!f.elements[n]?.checked, v = (n) => f.elements[n].value.trim(), nombre = v('nombre');
      const fijar = (o, si) => { const { fijo, ...r } = o; return si ? { ...r, fijo: true } : r; };
      const columnas = x.columnas.map((c, i) => ({ ...fijar(c, marcado(`c${i}`)), frentes: c.frentes.map((r, j) => fijar(r, marcado(`c${i}f${j}`))) }));
      let out, texto;
      if (como() === 'var') {
        const { deFabrica, propio, ...q } = p, va = { nombre, medidas: { ancho: real.ancho }, columnas, ...(x.artefactos ? { artefactos: x.artefactos } : {}) };
        out = { ...q, medidas: { ...q.medidas, ancho: { ...q.medidas.ancho, min: Math.min(q.medidas.ancho.min, real.ancho), max: Math.max(q.medidas.ancho.max, real.ancho) } }, variantes: [...(q.variantes || []).filter((y) => y.nombre !== nombre), va] };
        texto = `modificación «${nombre}» en «${p.nombre}»`;
      } else {
        const medidas = Object.fromEntries(Object.keys(MEDIDAS).map((k) => [k, { de: +v(`${k}_de`), min: +v(`${k}_min`), max: +v(`${k}_max`) }]));
        const { deFabrica, propio, ...q } = m ? { ...x, ...(como() === 'este' ? { variantes: p.variantes, iguala: p.iguala } : {}) } : p;
        const anchos = v('anchos').replace(/,/g, '.').split(/[\s;]+/).map(Number).filter((n) => n > 0);
        out = { ...q, id: como() === 'este' ? p.id : idDe(nombre, new Set([...lista.modulos, ...(propios?.modulos || [])].map((y) => y.id))), nombre, grupo: v('grupo') || 'Mis módulos', ayuda: v('ayuda'), medidas, anchos, columnas };
        if (!m && out.variantes) out.variantes = out.variantes.filter((_, i) => marcado(`v${i}`));
        texto = `«${nombre}» guardado`;
      }
      const no = nombre ? problemaDe(out) : 'Ponle un nombre.'; if (no) { d.querySelector('.ed-predef-msg').textContent = no; return; }
      guardar(d, 'modulos', JSON.parse(JSON.stringify(out)), texto);
    });
  }
  // filas: guardar esa columna como sección nueva. Con s: editar un set (de partida o propio).
  function dialogoSeccion(s, filas = null) {
    const x = s ? (s.propio ? (propios?.secciones || []).find((y) => y.id === s.id) : comoSeccion(s)) : { filas };
    const d = abrir(s ? `Editar «${s.nombre}»` : 'Guardar como set', `
      <div class="ed-campos">${campoTexto('nombre', 'Nombre', s?.nombre, 'required')}${campoTexto('grupo', 'Grupo', s?.grupo || 'Mis secciones')}</div>
      <p class="sub">Dónde cabe (vacío = sin límite)</p>
      <div class="ed-campos">${x.largo ? campoCm('ancho', 'Ancho de la columna nueva', x.ancho) : `${campoCm('ancho_min', 'Ancho mínimo', x.medidas?.ancho?.min)}${campoCm('ancho_max', 'Ancho máximo', x.medidas?.ancho?.max)}`}${campoCm('alto_min', 'Alto mínimo', x.medidas?.alto?.min)}${x.largo ? '' : campoCm('alto_max', 'Alto máximo', x.medidas?.alto?.max)}</div>
      <p class="sub">Filas, de arriba hacia abajo</p><p class="ed-ayuda">La marcada mantiene su alto en cualquier mueble; las demás se reparten lo que queda.</p>
      ${x.filas.map((f, j) => `<div class="ed-campos">${campoCm(`h${j}`, `${j + 1}. ${TIPO[f.tipo] || f.tipo}`, f.alto)}<label class="ed-check"><input type="checkbox" name="f${j}"${f.fijo ? ' checked' : ''}> No cambia</label></div>`).join('')}
      <p class="ed-predef-msg" role="status"></p>
      <div class="ed-botones"><button type="submit" class="ed-primario">Guardar</button><button type="button" data-cerrar>Cancelar</button>${botonesQuitar(s)}</div>`);
    if (s) conQuitar(d, 'secciones', s);
    d.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target.elements, n = (k) => +(f[k]?.value || 0), msg = d.querySelector('.ed-predef-msg'), nombre = f.nombre.value.trim();
      const nuevas = x.filas.map(({ fijo, alto, ...r }, j) => ({ ...r, ...(n(`h${j}`) > 0 ? { alto: n(`h${j}`) } : {}), ...(f[`f${j}`].checked ? { fijo: true } : {}) }));
      if (nuevas.some((r) => r.fijo && !(r.alto >= 10))) { msg.textContent = 'Una fila que no cambia necesita su alto: 10 cm o más.'; return; }
      if (x.largo && !(n('ancho') >= 10)) { msg.textContent = 'La columna nueva mide al menos 10 cm.'; return; }
      const rango = (k) => { const a = n(`${k}_min`), b = n(`${k}_max`); return a || b ? { [k]: { ...(a ? { min: a } : {}), ...(b ? { max: b } : {}) } } : {}; };
      const medidas = { ...rango('ancho'), ...rango('alto') };
      if (Object.values(medidas).some((r) => r.min && r.max && r.min > r.max)) { msg.textContent = 'El mínimo es mayor que el máximo.'; return; }
      const { deFabrica, propio, ...q } = x;
      guardar(d, 'secciones', { ...q, id: s?.id || idDe(nombre, new Set(sets.map((y) => y.id))), nombre, grupo: f.grupo.value.trim() || 'Mis secciones', filas: nuevas, medidas, ...(x.largo ? { ancho: n('ancho') } : {}) }, `«${nombre}» guardado`);
    });
  }
  async function mostrarEscondidos(clase) { // vuelve a mostrar todo lo escondido
    try { propios = await ed.escribir((o) => escondidos(clase).reduce((a, x) => quitarDe(a, clase, x.id), o), 'Predefinidos: volver a mostrar los escondidos'); armar(); ed.aviso('Los escondidos volvieron a la biblioteca.'); } catch (e) { ed.aviso(`No se pudo guardar. ${e.message}`); }
  }
  pintar();
  ed.leer().then((o) => { if (o) { propios = o; armar(); } }).catch((e) => ed.aviso(`No pude leer tus predefinidos: ${e.message} Se muestran los de partida.`));
  return { bloque, accion, dialogoSeccion, mostrarEscondidos, sets: () => sets, set: (id) => sets.find((s) => s.id === id), editable: setEditable, botonEscondidos };
}
