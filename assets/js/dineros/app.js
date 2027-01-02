// Dineros y compras de cada proyecto (/admin/dineros/). Los datos están en la base del Worker (D1) y solo se entregan con la
// sesión del estudio; aquí se muestran y se anotan. Las cuentas están en calculo.js.
import { saldos, resumen, avisos, MIO } from './calculo.js';

const $ = (s, r = document) => r.querySelector(s), caja = $('#din'), dlg = $('#din-dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clp = (v) => `${v < 0 ? '−' : ''}$${Math.abs(Math.round(+v || 0)).toLocaleString('es-CL')}`;
const num = (v) => (+v || 0).toLocaleString('es-CL', { maximumFractionDigits: 2 });
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fecha = (f) => f.split('-').reverse().join('-');
const montoDe = (t) => { const s = String(t ?? '').replace(/[\s$.]/g, ''); return /^-?\d+$/.test(s) ? +s : NaN; }; // «$150.000» → 150000
const nuevoId = () => crypto.randomUUID();
const TIPOS = { abono: 'Me pagaron', gasto: 'Gasté', pago_mio: 'Pagarme a mí', traspaso: 'Entre mis cuentas', aporte: 'Puse plata mía', ajuste: 'Cuadre con el banco' };
const CATEGORIAS = { materiales: 'Materiales', cubierta: 'Cubierta', despacho: 'Despacho', luz: 'Luz del taller', ayudantes: 'Ayudantes o terceros', herramientas: 'Herramientas', impuestos: 'Impuestos', otros: 'Otros' };

const ORDEN = ['Tableros', 'Tapacanto', 'Herrajes']; // lo primero que se compra

let D = null; // { cuentas, movimientos, proyectos }
const marcados = new Map(); // compras elegidas del proyecto abierto: clave → cantidad
const token = () => { try { return JSON.parse(localStorage.getItem('decap-cms-user') || 'null')?.token || ''; } catch { return ''; } };

async function api(ruta = '', { method = 'GET', body, p } = {}) {
  const u = new URL(`${(window.DM.worker || '').replace(/\/$/, '')}/api/portal/dinero${ruta}`);
  if (p) u.searchParams.set('p', p);
  let r;
  try { r = await fetch(u, { method, headers: { 'Content-Type': 'application/json', 'X-DM-Owner': token() }, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('No hay conexión con el servidor. Lo que escribiste sigue aquí: inténtalo de nuevo.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('Tu sesión de GitHub expiró. Recarga la página y vuelve a entrar.');
  // el Worker anterior no conoce esta ruta y responde 404 a la lista
  if (r.status === 404 && !ruta) throw new Error('Falta activar esta página: pega la versión nueva del Worker en Cloudflare y presiona Deploy.');
  if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
  return d;
}
let apagar = 0;
function decir(t) { const a = $('#din-aviso'); a.textContent = t; a.hidden = false; clearTimeout(apagar); apagar = setTimeout(() => { a.hidden = true; }, 5000); }
const cuenta = (id) => D.cuentas.find((c) => c.id === id)?.nombre || id;
const proyecto = (id) => D.proyectos.find((p) => p.id === id);
const titulo = (id) => (id === MIO ? 'Mío' : proyecto(id)?.titulo || id);
const abierto = () => { try { return proyecto(decodeURIComponent(location.hash.slice(1))); } catch { return null; } };
const conPlata = (p) => p.aprobacion || p.estado === 'manual' || D.movimientos.some((m) => m.proyecto === p.id && !m.anulado);

async function cargar() { D = await api(); pintar(); }
// ---------- vista general ----------
function pintarGeneral() {
  const s = saldos(D.movimientos), total = D.cuentas.reduce((t, c) => t + (s.porCuenta[c.id]?.total || 0), 0);
  const vivos = D.proyectos.filter((p) => conPlata(p) && !p.datos.cerrado), cerrados = D.proyectos.filter((p) => p.datos.cerrado), otros = D.proyectos.filter((p) => !conPlata(p) && !p.datos.cerrado);
  const al = avisos(D.proyectos, D.cuentas, D.movimientos, clp);
  caja.innerHTML = `
    <div class="din-fila"><div><h1>Dineros y compras</h1><p class="tenue">En tus cuentas hay <b class="m">${clp(total)}</b> según lo anotado, y <b class="m">${clp(s.porProyecto[MIO]?.total || 0)}</b> son tuyos.</p></div>
      <div class="din-bot"><button class="pri" data-a="mov:abono">Me pagaron</button><button class="pri" data-a="mov:gasto">Gasté</button><button data-a="mov:traspaso">Otro movimiento</button></div></div>
    ${al.length ? `<section class="din-alertas" aria-label="Avisos">${al.map((a) => (a.proyecto ? `<button class="${a.grave ? 'grave' : ''}" data-a="abrir" data-id="${esc(a.proyecto)}">${esc(a.texto)}</button>` : `<p class="${a.grave ? 'grave' : ''}">${esc(a.texto)}</p>`)).join('')}</section>` : ''}
    <section><h2>De quién es la plata de cada cuenta</h2><div class="din-cuentas">${D.cuentas.map((c) => {
      const x = s.porCuenta[c.id] || { total: 0, por: {} }, filas = Object.entries(x.por).filter(([, v]) => v).sort((a, b) => (a[0] === MIO) - (b[0] === MIO) || b[1] - a[1]);
      return `<article class="din-cuenta"><div class="din-fila"><h3>${esc(c.nombre)}</h3><button class="link" data-a="nombre" data-id="${esc(c.id)}">Cambiar nombre</button></div>
        <p class="m grande">${clp(x.total)}</p>
        ${filas.length ? `<ul>${filas.map(([id, v]) => `<li><span>${esc(titulo(id))}</span><span class="m${v < 0 ? ' mal' : ''}">${clp(v)}</span></li>`).join('')}</ul>` : '<p class="tenue">Todavía no hay movimientos en esta cuenta.</p>'}
        <div class="din-bot"><button data-a="cuadrar" data-id="${esc(c.id)}">Cuadrar con el banco</button></div></article>`; }).join('')}</div></section>
    <section><div class="din-fila" style="margin-bottom:12px"><h2 style="margin:0">Proyectos en curso</h2><button data-a="manual">+ Proyecto fuera del portal</button></div>
      <div class="din-proy">${vivos.map(tarjeta).join('') || '<p class="tenue">Aparecen aquí cuando un cliente aprueba o cuando anotas el primer pago.</p>'}</div>
      ${otros.length ? `<details><summary>Sin aprobar ni pagos (${otros.length})</summary><div class="din-proy">${otros.map(tarjeta).join('')}</div></details>` : ''}
      ${cerrados.length ? `<details><summary>Cerrados (${cerrados.length})</summary><div class="din-proy">${cerrados.map(tarjeta).join('')}</div></details>` : ''}</section>
    <section><div class="din-fila" style="margin-bottom:12px"><h2 style="margin:0">Movimientos</h2><button data-a="csv">Descargar para Excel</button></div>${listaMovs(D.movimientos, true)}</section>`;
}
const dato = (t, v, clase = '') => `<span class="din-dato"><small>${t}</small><span class="m ${clase}">${v}</span></span>`;
function tarjeta(p) {
  const r = resumen(p, D.movimientos), listo = p.presupuesto || p.datos.previstos?.length || p.estado === 'manual';
  return `<button class="din-p" data-a="abrir" data-id="${esc(p.id)}"><span><b>${esc(p.titulo)}</b>${p.cliente ? `<br><span class="tenue">${esc(p.cliente)}</span>` : ''}</span>
    ${dato('Recibido', `${clp(r.recibido)}`)}${dato('Falta comprar', listo ? clp(r.por_comprar) : 'Calculando…')}
    ${dato('Libre para ti', !r.con_movimientos || !listo ? '·' : clp(r.libre), r.con_movimientos && listo ? (r.libre < 0 ? 'mal' : 'bien') : '')}${dato('Ganancia estimada', listo && r.total ? clp(r.ganancia) : '·', r.ganancia < 0 && listo ? 'mal' : '')}</button>`;
}
function listaMovs(movs, conProyecto) {
  if (!movs.length) return '<p class="tenue">Todavía no hay movimientos.</p>';
  const fila = (m) => {
    const sale = m.tipo === 'gasto' || (m.tipo === 'ajuste' && m.monto < 0), entra = m.tipo === 'abono' || (m.tipo === 'ajuste' && m.monto > 0);
    const donde = m.tipo === 'traspaso' ? `${cuenta(m.cuenta)} a ${cuenta(m.destino)}` : cuenta(m.cuenta);
    const que = [m.tipo === 'gasto' ? CATEGORIAS[m.categoria] || 'Gasto' : TIPOS[m.tipo], conProyecto && m.tipo !== 'ajuste' ? titulo(m.proyecto) : '', m.detalle].filter(Boolean).map(esc).join(' · ');
    return `<li><span class="m tenue fecha">${fecha(m.fecha)}</span><span class="${m.anulado ? 'anulado' : ''}">${que}<br><span class="tenue">${esc(donde)}${m.items?.length ? ` · ${esc(m.items.map((x) => `${num(x.cantidad)} ${x.nombre}`).join(', '))}` : ''}</span></span>
      <span class="m ${m.anulado ? 'anulado' : entra ? 'bien' : ''}">${!m.monto ? '' : entra ? '+' : sale ? '−' : ''}${clp(Math.abs(m.monto))}</span>${m.anulado ? '<span class="tenue">Anulado</span>' : `<button class="link" data-a="anular" data-id="${esc(m.id)}">Anular</button>`}</li>`;
  };
  return `<ul class="din-movs">${movs.slice(0, 15).map(fila).join('')}</ul>${movs.length > 15 ? `<details><summary>Ver ${movs.length - 15} más</summary><ul class="din-movs">${movs.slice(15).map(fila).join('')}</ul></details>` : ''}`;
}
// ---------- un proyecto ----------
function pintarProyecto(p) {
  const r = resumen(p, D.movimientos), pre = p.presupuesto, movs = D.movimientos.filter((m) => m.proyecto === p.id);
  const grupos = new Map(ORDEN.filter((g) => r.lista.some((x) => x.grupo === g)).map((g) => [g, []])); for (const x of r.lista) (grupos.get(x.grupo) || grupos.set(x.grupo, []).get(x.grupo)).push(x);
  for (const k of [...marcados.keys()]) if (!r.lista.some((x) => x.clave === k && x.falta > 0)) marcados.delete(k);
  const casilla = (t, v, nota = '', clase = '', valor = '') => `<div class="${clase}"><span class="tenue">${t}</span><span class="m ${valor}">${v}</span>${nota ? `<span class="tenue">${nota}</span>` : ''}</div>`;
  const origen = p.datos.total ? 'valor acordado que escribiste' : p.aprobacion ? `aprobado por el cliente, versión ${p.aprobacion.version}` : pre ? 'cotización actual, sin aprobar' : '';
  caja.innerHTML = `
    <div><button class="link" data-a="volver">‹ Todos los proyectos</button>
      <div class="din-fila"><div><h1>${esc(p.titulo)}</h1><p class="tenue">${esc([p.cliente, origen].filter(Boolean).join(' · '))}</p></div>
      <div class="din-bot"><button class="pri" data-a="mov:abono">Me pagaron</button><button class="pri" data-a="mov:gasto">Gasté</button><button data-a="mov:pago_mio">Pagarme a mí</button></div></div></div>
    ${p.aprobacion && p.version !== p.aprobacion.version ? `<p class="tenue">Ojo: hay una versión ${p.version} publicada y el cliente aprobó la ${p.aprobacion.version}. La lista de compras es de la versión ${p.version}.</p>` : ''}
    <section class="din-res">
      ${casilla('Libre para ti ahora', r.con_movimientos ? clp(r.libre) : '·', !r.con_movimientos ? 'Se calcula al anotar el primer pago.' : r.libre < 0 ? 'No alcanza para lo que falta comprar.' : `Después de apartar ${clp(r.apartado)} para compras y luz.`, 'destaca', r.con_movimientos ? (r.libre < 0 ? 'mal' : 'bien') : '')}
      ${casilla('Valor del proyecto', clp(r.total), '<button class="link" data-a="total">Cambiar valor acordado</button>')}
      ${casilla('Recibido', clp(r.recibido), r.por_cobrar ? `Falta cobrar ${clp(r.por_cobrar)}${r.recibido ? '' : ` (anticipo ${clp(r.anticipo)})`}.` : 'Pagado completo.')}
      ${casilla('Gastado', clp(r.gastado), `Queda ${clp(r.saldo)} de este proyecto en tus cuentas.`)}
      ${casilla('Falta comprar', clp(r.por_comprar), `${r.luz ? `Más ${clp(r.luz)} de luz. ` : ''}${r.al_instalar ? `Al instalar: ${clp(r.al_instalar)} de cubierta y despacho.` : ''}`)}
      ${casilla('Ganancia estimada', clp(r.ganancia), `Ya te pagaste ${clp(r.pagado_mio)}.`, '', r.ganancia < 0 ? 'mal' : '')}
    </section>
    <section><div class="din-fila"><h2 style="margin:0">Lista de compras</h2><button data-a="previsto">+ Agregar a la lista</button></div>
      ${p.portal ? `<p class="tenue" style="margin-top:6px">${pre ? `Sale del despiece de la versión ${pre.version}, con los precios de hoy. Marca lo que compraste y anota la boleta.` : 'Calculando la lista…'}</p>` : ''}
      ${pre?.sin_detalle ? '<p class="tenue">Este proyecto no tiene su despiece publicado: pásalo de nuevo al estudio y publícalo para ver sus materiales.</p>' : ''}
      ${r.sin_marcar ? `<p class="tenue">Anotaste ${clp(r.sin_marcar)} en materiales sin marcar qué compraste. Eso sigue contando como pendiente hasta que lo marques: anula ese gasto y anótalo desde la lista.</p>` : ''}
      ${r.lista.length ? `<table class="din-tabla"><thead><tr><th><span class="sr-only">Comprar</span></th><th>Material</th><th class="n">Cantidad</th><th class="n op">Ya comprado</th><th class="n">Falta pagar</th></tr></thead><tbody>${[...grupos].map(([g, l]) => `<tr class="grupo"><td colspan="5">${esc(g)}</td></tr>${l.map(filaCompra).join('')}`).join('')}</tbody></table>
      <div class="din-barra din-fila" id="din-barra" hidden><span></span><div class="din-bot"><button class="pri" data-a="comprar">Anotar compra</button><button data-a="tengo">Ya lo tenía</button></div></div>` : !p.portal ? '<p class="tenue" style="margin-top:6px">Agrega lo que tienes que comprar para saber cuánto puedes usar.</p>' : ''}</section>
    <section><h2>Movimientos de este proyecto</h2>${listaMovs(movs, false)}</section>
    <div class="din-bot"><button data-a="cerrar">${p.datos.cerrado ? 'Reabrir proyecto' : 'Cerrar proyecto terminado'}</button></div>`;
  barra();
}
const unidad = (x, n) => (!x.unidad || x.unidad === 'total' ? '' : ['m', 'm²', 'un'].includes(x.unidad) || n === 1 ? x.unidad : x.unidad === 'par' ? 'pares' : `${x.unidad}s`);
function filaCompra(x) {
  const on = marcados.has(x.clave), nombre = x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.nombre)}</a>` : esc(x.nombre);
  return `<tr class="${x.falta ? '' : 'listo'}"><td>${x.falta ? `<input type="checkbox" data-c="${esc(x.clave)}" aria-label="Comprar ${esc(x.nombre)}"${on ? ' checked' : ''}>` : '✓'}</td>
    <td>${nombre}${x.previsto && !x.comprado ? ` <button class="link" data-a="quitar-previsto" data-id="${esc(x.previsto)}">Quitar</button>` : ''}</td>
    <td class="n m">${on ? `<input type="number" min="0.01" max="${x.falta}" step="any" value="${marcados.get(x.clave)}" data-n="${esc(x.clave)}" aria-label="Cantidad comprada">` : num(x.falta || x.cantidad || x.comprado)} ${esc(unidad(x, on ? marcados.get(x.clave) : x.falta || x.cantidad))}</td>
    <td class="n m op">${x.comprado ? num(x.comprado) : ''}</td><td class="n m">${!x.falta ? '' : x.costo > 0 ? clp(x.costo_falta) : 'sin precio'}</td></tr>`;
}
function elegidas() {
  const l = resumen(abierto(), D.movimientos).lista;
  return [...marcados].map(([k, n]) => { const x = l.find((y) => y.clave === k); return { clave: k, nombre: x.nombre, cantidad: n, estimado: Math.round(x.cantidad ? x.costo * n / x.cantidad : 0) }; });
}
function barra() {
  const b = $('#din-barra'); if (!b) return;
  b.hidden = !marcados.size; if (!marcados.size) return;
  const l = elegidas(); b.firstElementChild.innerHTML = `${l.length} ${l.length === 1 ? 'marcado' : 'marcados'} · estimado <b class="m">${clp(l.reduce((s, x) => s + x.estimado, 0))}</b>`;
}
let refrescado = ''; // proyecto cuyo presupuesto ya se recalculó en esta visita
function pintar() {
  const p = abierto();
  if (!p) { marcados.clear(); refrescado = ''; pintarGeneral(); completar(); return; }
  pintarProyecto(p);
  if (p.portal && refrescado !== p.id) { refrescado = p.id; calcular(p).then(() => { if (abierto() === p) pintarProyecto(p); }).catch((e) => decir(`No se pudo actualizar la lista de compras: ${e.message}`)); }
}
async function calcular(p) { p.presupuesto = (await api('/presupuesto', { method: 'POST', p: p.id })).presupuesto; }
let completando = false;
async function completar() { // los proyectos en curso que nunca se han calculado, de a uno
  if (completando) return; completando = true;
  try { for (const p of D.proyectos.filter((x) => x.portal && conPlata(x) && !x.presupuesto)) { await calcular(p); if (!abierto() && !dlg.open) pintarGeneral(); } }
  catch (e) { decir(`No se pudieron calcular las compras: ${e.message}`); } finally { completando = false; }
}
// ---------- formularios ----------
function dialogo(html, alGuardar) {
  dlg.innerHTML = `<form>${html}<p class="mal" role="alert" hidden></p><div class="din-bot"><button class="pri" type="submit">Guardar</button><button type="button" data-a="cancelar">Cancelar</button></div></form>`;
  const f = $('form', dlg), err = $('[role="alert"]', f), ok = $('[type="submit"]', f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); err.hidden = true; ok.disabled = true;
    try { const msg = await alGuardar(Object.fromEntries(new FormData(f)), f); dlg.close(); if (msg) decir(msg); await cargar(); }
    catch (x) { err.textContent = x.message; err.hidden = false; ok.disabled = false; }
  });
  if (!dlg.open) dlg.showModal();
  return f;
}
const opciones = (l, sel) => l.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
const campoMonto = (v = '', t = 'Monto') => `<label>${t}<input name="monto" type="text" inputmode="numeric" autocomplete="off" required placeholder="$150.000" value="${v === '' ? '' : clp(v)}"></label>`;
const exigir = (v, t = 'Escribe el monto en pesos, por ejemplo 150.000.') => { const n = montoDe(v); if (!Number.isFinite(n) || n < 0) throw new Error(t); return n; };

function formMovimiento(tipo, items = null) {
  const aqui = abierto(), id = nuevoId(), r = aqui && resumen(aqui, D.movimientos);
  const propios = ['gasto', 'traspaso'].includes(tipo); // solo estos pueden ser míos
  const proys = D.proyectos.filter((p) => !p.datos.cerrado || p === aqui).sort((a, b) => !!conPlata(b) - !!conPlata(a) || a.titulo.localeCompare(b.titulo)).map((p) => [p.id, p.titulo]);
  const falta = r && tipo === 'abono' ? (r.recibido < r.anticipo ? r.anticipo - r.recibido : r.por_cobrar) : 0;
  // de partida, la cuenta donde está la plata de este proyecto; si no, la última usada
  const con = aqui && Object.entries(saldos(D.movimientos).porProyecto[aqui.id]?.por || {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1])[0]?.[0];
  const previo = items ? items.reduce((s, x) => s + x.estimado, 0) : falta || (r && tipo === 'pago_mio' && r.libre > 0 ? r.libre : '');
  const ayuda = { abono: 'El cliente te pagó el anticipo, el saldo u otra parte.', gasto: items ? `${items.length} ${items.length === 1 ? 'material marcado' : 'materiales marcados'}. Cambia el monto por el total de la boleta.` : 'Salió plata de la cuenta.', pago_mio: 'La plata deja de ser del proyecto y pasa a ser tuya, en la misma cuenta.', traspaso: 'Pasaste plata de una de tus cuentas a la otra.', aporte: 'Plata tuya que pasa a ser del proyecto, en la misma cuenta.' }[tipo];
  dialogo(`<h2 style="margin:0">${items ? 'Anotar compra' : TIPOS[tipo]}</h2>
    ${items ? '' : `<div class="din-tipos">${['abono', 'gasto', 'pago_mio', 'traspaso', 'aporte'].map((t) => `<button type="button" data-a="mov:${t}" aria-pressed="${t === tipo}">${TIPOS[t]}</button>`).join('')}</div>`}
    <p class="tenue">${ayuda}</p>
    ${items ? '' : `<label>${propios ? 'De quién es la plata' : 'Proyecto'}<select name="proyecto" required>${aqui ? '' : '<option value="" disabled selected>Elige…</option>'}${opciones(proys, aqui?.id)}${propios ? '<option value="*mio">Mío, no es de un proyecto</option>' : ''}</select></label>`}
    ${campoMonto(previo)}
    <label>${tipo === 'traspaso' ? 'Desde' : 'Cuenta'}<select name="cuenta">${opciones(D.cuentas.map((c) => [c.id, c.nombre]), con || localStorage.getItem('dm-din-cuenta') || '')}</select></label>
    ${tipo === 'traspaso' ? `<label>Hacia<select name="destino">${opciones(D.cuentas.map((c) => [c.id, c.nombre]), D.cuentas[1]?.id)}</select></label>` : ''}
    ${tipo === 'gasto' && !items ? `<label>En qué<select name="categoria">${opciones(Object.entries(CATEGORIAS), 'otros')}</select></label><p class="tenue">Para materiales de la lista, mejor márcalos dentro del proyecto: así se descuentan de lo que falta comprar.</p>` : ''}
    <label>Fecha<input name="fecha" type="date" required value="${hoy()}" max="${hoy()}"></label>
    <label>Detalle (opcional)<input name="detalle" type="text" maxlength="200" placeholder="${tipo === 'gasto' ? 'Tienda y número de boleta' : tipo === 'abono' ? 'Anticipo, transferencia…' : ''}"></label>`,
  async (v) => {
    const monto = exigir(v.monto);
    if (!monto) throw new Error('El monto tiene que ser mayor que cero.');
    if (tipo === 'traspaso' && v.cuenta === v.destino) throw new Error('Elige dos cuentas distintas.');
    await api('/movimiento', { method: 'POST', body: { id, tipo, proyecto: items ? aqui.id : v.proyecto === '*mio' ? '' : v.proyecto, monto, cuenta: v.cuenta, destino: v.destino, categoria: items ? 'materiales' : v.categoria, fecha: v.fecha, detalle: v.detalle, items } });
    localStorage.setItem('dm-din-cuenta', v.cuenta); if (items) marcados.clear();
    return 'Anotado.';
  });
}
const acciones = {
  abrir: (id) => { location.hash = encodeURIComponent(id); scrollTo(0, 0); },
  volver: () => { location.hash = ''; },
  cancelar: () => dlg.close(),
  nombre: (id) => dialogo(`<h2 style="margin:0">Nombre de la cuenta</h2><p class="tenue">Un nombre para reconocerla, sin el número de cuenta.</p><label>Nombre<input name="nombre" type="text" maxlength="40" required value="${esc(cuenta(id))}"></label>`,
    (v) => api('/cuenta', { method: 'PUT', body: { id, nombre: v.nombre } }).then(() => 'Nombre cambiado.')),
  cuadrar: (id) => {
    const s = saldos(D.movimientos).porCuenta[id]?.total || 0, mid = nuevoId();
    dialogo(`<h2 style="margin:0">Cuadrar ${esc(cuenta(id))}</h2><p class="tenue">Según lo anotado hay ${clp(s)}. Escribe el saldo que muestra tu banco: la diferencia se suma o se resta de lo tuyo, nunca de un proyecto. Antes, anota los pagos y gastos de proyectos que falten.</p>${campoMonto('', 'Saldo del banco hoy')}`, async (v) => {
      const dif = exigir(v.monto) - s; if (!dif) return 'Ya estaba cuadrada.';
      await api('/movimiento', { method: 'POST', body: { id: mid, tipo: 'ajuste', monto: dif, cuenta: id, fecha: hoy(), detalle: '' } });
      return `Cuadrada: ${dif > 0 ? 'se sumaron' : 'se restaron'} ${clp(Math.abs(dif))} ${dif > 0 ? 'a' : 'de'} lo tuyo.`;
    });
  },
  manual: () => dialogo(`<h2 style="margin:0">Proyecto fuera del portal</h2><p class="tenue">Para un trabajo que no cotizaste con el editor.</p><label>Nombre<input name="nombre" type="text" maxlength="80" required></label>${campoMonto('', 'Valor acordado con el cliente')}`,
    async (v) => { const { id } = await api('/proyecto', { method: 'POST', body: { nombre: v.nombre, total: exigir(v.monto) } }); location.hash = id; return 'Proyecto creado.'; }),
  total: () => {
    const p = abierto();
    dialogo(`<h2 style="margin:0">Valor acordado</h2><p class="tenue">Úsalo si el precio cambió después de la visita técnica. Déjalo vacío para volver al valor de la cotización. El cliente no ve este cambio.</p><label>Valor total<input name="monto" type="text" inputmode="numeric" value="${p.datos.total ? clp(p.datos.total) : ''}"></label>`,
      (v) => api('/proyecto', { method: 'PUT', p: p.id, body: { total: v.monto.trim() ? exigir(v.monto) : null } }).then(() => 'Valor guardado.'));
  },
  previsto: () => {
    const p = abierto(), antes = p.datos.previstos || [];
    dialogo(`<h2 style="margin:0">Agregar a la lista</h2><p class="tenue">Algo que tendrás que comprar o pagar y no sale del despiece. No cambia el precio del cliente.</p><label>Qué es<input name="nombre" type="text" maxlength="100" required></label><label>Cantidad<input name="cantidad" type="number" min="0.01" step="any" value="1" required></label>${campoMonto('', 'Costo total estimado')}`,
      (v) => api('/proyecto', { method: 'PUT', p: p.id, body: { previstos: [...antes, { id: nuevoId(), nombre: v.nombre, cantidad: +v.cantidad, costo: exigir(v.monto) }] } }).then(() => 'Agregado a la lista.'));
  },
  'quitar-previsto': async (id) => { const p = abierto(); await api('/proyecto', { method: 'PUT', p: p.id, body: { previstos: p.datos.previstos.filter((x) => x.id !== id) } }); await cargar(); },
  comprar: () => formMovimiento('gasto', elegidas()),
  tengo: async () => { // materiales que ya estaban en el taller: se descuentan de la lista sin gastar
    const l = elegidas();
    await api('/movimiento', { method: 'POST', body: { id: nuevoId(), tipo: 'gasto', proyecto: abierto().id, monto: 0, cuenta: D.cuentas[0].id, categoria: 'materiales', fecha: hoy(), detalle: 'Ya lo tenía en el taller', items: l } });
    marcados.clear(); decir('Descontado de la lista, sin gasto.'); await cargar();
  },
  anular: (id) => {
    const m = D.movimientos.find((x) => x.id === id);
    dialogo(`<h2 style="margin:0">Anular movimiento</h2><p>${esc(m.tipo === 'gasto' ? CATEGORIAS[m.categoria] : TIPOS[m.tipo])} de ${clp(m.monto)} del ${fecha(m.fecha)}.</p><p class="tenue">Deja de contar, pero queda tachado en la lista. Si tenía materiales, vuelven a quedar pendientes.</p>`,
      () => api('/anular', { method: 'POST', body: { id } }).then(() => 'Movimiento anulado.'));
    $('[type="submit"]', dlg).textContent = 'Anular';
  },
  cerrar: () => {
    const p = abierto(), r = resumen(p, D.movimientos);
    if (p.datos.cerrado) return api('/proyecto', { method: 'PUT', p: p.id, body: { cerrado: false } }).then(cargar);
    dialogo(`<h2 style="margin:0">Cerrar proyecto</h2><p class="tenue">Deja de apartar plata para compras pendientes.${r.por_cobrar ? ` Todavía falta cobrar ${clp(r.por_cobrar)}.` : ''}${r.saldo ? ` Quedan ${clp(r.saldo)} a su nombre en tus cuentas: pásalos a ti con «Pagarme a mí» si corresponde.` : ''} Lo puedes reabrir.</p>`,
      () => api('/proyecto', { method: 'PUT', p: p.id, body: { cerrado: true } }).then(() => 'Proyecto cerrado.'));
    $('[type="submit"]', dlg).textContent = 'Cerrar proyecto';
    return null;
  },
  csv: () => {
    const t = (v) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`; // Excel no debe leer un texto como fórmula
    const filas = D.movimientos.map((m) => [m.fecha, t(TIPOS[m.tipo]), t(m.tipo === 'gasto' ? CATEGORIAS[m.categoria] : ''), t(titulo(m.proyecto)), t(cuenta(m.cuenta)), t(m.destino ? cuenta(m.destino) : ''), m.tipo === 'gasto' ? -m.monto : m.monto, t(m.detalle), t((m.items || []).map((x) => `${num(x.cantidad)} ${x.nombre}`).join(', ')), m.anulado ? 'sí' : ''].join(';'));
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([`\ufeff${['Fecha;Tipo;Categoría;Proyecto;Cuenta;Hacia;Monto;Detalle;Materiales;Anulado', ...filas].join('\r\n')}`], { type: 'text/csv' })), download: `dineros-${hoy()}.csv` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const [a, x] = b.dataset.a.split(':');
  if (a === 'mov') { formMovimiento(x); return; }
  const r = acciones[a]?.(b.dataset.id);
  if (r?.then) { b.disabled = true; try { await r; } catch (err) { decir(err.message); } finally { b.disabled = false; } }
});
caja.addEventListener('change', (e) => {
  const { c, n } = e.target.dataset, p = abierto(); if (!p) return;
  if (c) { const x = resumen(p, D.movimientos).lista.find((y) => y.clave === c); if (e.target.checked) marcados.set(c, x.falta); else marcados.delete(c); e.target.closest('tr').outerHTML = filaCompra(x); [...caja.querySelectorAll('[data-c]')].find((i) => i.dataset.c === c)?.focus(); barra(); }
  if (n) { const v = Math.min(+e.target.max, Math.max(.01, Math.round(+e.target.value * 100) / 100 || +e.target.max)); e.target.value = v; marcados.set(n, v); barra(); }
});
addEventListener('hashchange', () => { marcados.clear(); if (D) pintar(); });
if (token()) cargar().catch((e) => { caja.innerHTML = `<h1>Dineros y compras</h1><p class="mal">${esc(e.message)}</p>`; });
