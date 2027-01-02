// Editor de modelos CSS 3D por capas (zócalo → cuerpo → frentes → tiradores).
// Vista 3D para revisar y vista Frente (ortogonal, a escala) para dibujar, dividir y medir en cm.
import { crearEscenario } from '../css3d/motor.js';
import { SOL, solDeMuro, MATS_LAMINA, usarLamina } from '../css3d/lamina.js';
import { PATRONES, normalizar as normalizarAcab, fondoAcabado, colorValido, mosaico } from '../css3d/acabados.js';
import { bolsillos, esEscondida, BOLSILLO, TIRA, esTablas, esEspeciero, esExtraible, nivelesEspeciero, TRAVESANO, divisionesV, filasDe, nivelesRepisa, esAbatible, repartirPuertas, GAP, MAX_HOJA, MAX_HOJA_BRAZO, ladoRincon, hojasDe, artefactosDe, zonasCubierta, moverArtefacto, centroArtefacto, cubiertaDe, CT, hojasMin, marcoZocalo, tablero, fondoTotal, vuelosDe, tapaSube, pistonDe, conservadorasBajo, TONOS_LUZ, LADOS_LUZ, CARAS_LUZ, POSICIONES_LUZ, ejesLuz } from './modelo.js';
import { esSub, frenteDe, ubicar, nombreFila, rutaDe, reindexar, leerDivision, idParte, MAX_PARTES, filaQueCambia, altoMinimoFila } from './secciones.js';
import { ARTEFACTOS, DE_CUBIERTA, caladosLavaplatos, agujeroDe } from './artefactos.js';
import { OBJETOS } from './objetos.js';
import { sitiosDe, cercanos, ubicarEn, noCabe, sitioDe, centrarEn } from './sitios.js';
import { despiece, medidaFrente, cantosPorColor } from './despiece.js';
import { PALETA, colorDe, matsColores, aMelamina, sinColoresViejos, BLANCA, RETIRADAS, fondoCub } from './colores.js';
import { resumenInsumos, gastosQueFaltan } from './insumos.js';
import { crearCubo } from './cubo.js';
import { CAMPOS_TAPA, ponerCampoTapa, resumenPiston } from './pistones.js';
import { huella, centro, girar, metaMuro, murosContorno, partesCostado, bordesCostado, rectParte, repisaFija, divisionesH, zonasMuro, metaMuroLeer, grosorCostado, traseraMelamina, traseraMelaminaEn, colorCholguan, unionesL, zocaloL, claveDePieza, claveCanto, LADO_CARA, cuerpoDe, nombrePlaca, PLACA, BORDES_CARA, admiteRecorte, margenPieza, recorteDe } from './modelo.js';
import { iniciarCotas3d, NOMBRE_LADO_COTA } from './cotas3d.js';
import { iniciarCotasMuros } from './cotas-muros.js';
import { iniciarExtrusion } from './extruir3d.js';
import { manejadores } from './manejadores.js';
import { bloquePiezas, ladosLibres, NOMBRE_BORDE } from './piezas-panel.js';
import { dibujar, celdas, limites, nuevoModulo, uid, TIRADORES, TIPOS_FRENTE, muros as murosDe, rotarEnCentro, ejeMuro, vanosDe, VANOS, tiradorDef, modeloCatalogo, tiradoresCliente, puertaAlta } from './modelo.js';
import { REBORDE_MIN, rebordeDe, espesorCub, sinterizada, regruesoDe, respaldoAlto, arribaFrentes, desfasesDe, REGRUESO_MIN, RESPALDO_MIN, RESPALDO_STD, PLANCHA_SIN, CT_SIN } from './modelo.js';
import { crearPlanta } from './planta.js';
import { SETS, filasDeSet, altoMinimo, silueta, MIN_FILA } from './sets.js';
import { revisarSolucion, textoCondiciones, largoEn, setPorId } from './soluciones.js';
import { rincones, igualarRincon, columnasPuerta, puertasRincon, puertaDe, esRincon, PLACA_MIN, PUERTA_MAX, BORDE_LATERAL, CORREDERAS_LATERAL } from './rincon.js';
import { crearReferencias } from './referencia.js';
import { PLANTILLAS, ETIQUETAS, generar, parametrosIniciales, leerPlantilla, CERO_OK, SELECTS } from './plantillas.js';
import { unirModulos } from './unir.js';
import { revisarAgrupar, sacarDelGrupo, separarGrupo } from './agrupar.js';
import { iniciarProyectos, aModelo, conBorrador, leerProyecto, api, tokenGitHub, leerPrecios as leerPreciosBase, leerCatalogo, aplicarCliente, incorporada, soloNuevo, textoCambios } from './proyecto.js';
import { evaluarCocina, sugerirOrden } from './reglas-cocina.js';
import { revisarRecorrido } from './recorrido.js';
import { revisarModulo, textoFalla, fisicaDe, nombreContra } from './fisica.js';
import { pegarAlEsquinero, repegar, anchoEsquinero, cambiarTipoConVecinos, ajustarEsquineroConVecinos, aplicarEsquinerosCliente, limpiarAnexos, agregarSeccion, armarBrazo, admiteBrazo, puertaDelRincon, sincronizarBrazo, esquineroDelRincon } from './vecinos.js';
import { candidatosUnion, unirCompartimentos, separarCompartimentos, sincronizarUniones, anchoPuertaCentral, nombreLado } from './union.js';
import { evaluarCubierta } from './cubiertas.js';
import { optimizarDespiece, optimizarCholguan, optimizarTerciado, svgPlancha, vetaLibre } from './optimizador.js';
import { descargarImperial, skuDe, bajoMinimo } from './imperial.js';
import { hayRollos, colorTapacanto, elegirTapacanto, comprarRollos, textoRollos, estadoTapacanto } from './tapacantos.js';
import { bloqueElemento, nombreElemento, aplicarElemento } from './elemento.js';
import { ubicacionesTirador, margenTirador, PUERTA_ALTA } from './tirador-auto.js';
import { cantoGeneral, claveCantoPrecio, textoMm } from './herrajes.js';
import { planoHTML } from './plano.js';
import { planchasDe, cantosDe, usados as coloresUsados, conReglaNueva, completarCantos, aplicarMedida, rolloPara, conCatalogo, claseMm, ESPESOR_ESTANDAR } from './catalogo-imperial.js';
import { elegirMedidas } from './medidas-dialogo.js';
import { vistaZocaloEsq, extremosZocaloEsq, frentesEsquinero, vuelosEsquinero, puntaLibre } from './esquinero.js';
import { materialCaraZocalo, fijarCaraZocalo, pinturaZocalo, esCholguanZocalo, CARAS_ZOCALO, CARAS_ZOCALO_L, NOMBRES_ZOCALO } from './zocalo.js';
import { SOLUCIONES, ORDEN_SOLUCIONES, ORDEN_AEREO, geoEsquinero, nuevoEsquinero, medidasSugeridas, luzRincon, cajonSpaceCorner, hojasEditables, bandejaGiratoria, holgurasBandeja, partesInterior, repisasL, repisasTrap, PASA_BANDEJA, tapasFijas } from './esquinero.js';
const CORREDERAS_LARGOS = [25, 30, 35, 40, 45, 50, 55, 60];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = (v) => Math.round(v * 10) / 10;            // redondeo a 1 mm
const snap = (v, paso = .5) => Math.round(v / paso) * paso;
const cm = (v) => `${r1(v)}`.replace('.', ',');       // 12.5 → "12,5"
const SVG = 'http://www.w3.org/2000/svg';
const CLAVE = 'dm-editor-modelo';

const lienzo = $('#lienzo'), escena = $('#escena'), plano = $('#plano'), estadoEl = $('#estado');
const INCLINA = 35; // grados que la cámara 3D puede mirar desde abajo
const st = crearEscenario(escena, { rx: -20, ry: -30, minRx: -70, maxRx: 35 });
st.ortho(true); // sin perspectiva en todas las vistas

// ===================== estado =====================
let modelo = cargar() || ejemplo();
let sel = null;            // { tipo: 'modulo'|'zocalo'|'cuerpo'|'frente'|'tirador'|'cubierta', m, col, fila, t }
let vista = '3d';          // '3d' | 'frente' | 'planta'
let herr = 'sel';          // 'sel' | 'dibujar' | 'div-v' | 'div-h' | 'muros' | 'medir'
let medF = null, cursorF = null; // huincha en Frente: primer punto y cursor
let cotasMuros = null; // largo de cada paño de muro, por fuera y a ras de piso (cotas-muros.js)
let cotas3d = null; // cotas sobre la trasera o placa elegida (cotas3d.js)
let flechas = null; // flechas de extrusión sobre lo elegido (extruir3d.js)
let ultimoMuroSel = ''; // muro o suelo elegido (la pestaña Materiales cambia sola a «Muros y suelo»)
let aisladoG = false; // «Ver solo este grupo» (dueño, 2026-11-28): con el mueble aislado se ve todo su grupo
let aislado = null; // «Ver solo este mueble» (dueño, 2026-11-25): id del mueble que se ve solo (en 3D desde sus 4 lados, o en Frente para editarlo)
let v34 = null; // vista fija 3/4 del interior de un esquinero: { id, abiertos: [claves] }
let zoom = 1;
const pan2d = { planta: [0, 0], frente: [0, 0] }; // desplazamiento de la vista en Planta y Frente (cm)
let pad2d = null; // flechas para mover la vista (se crean más abajo)
const capas = { zocalo: true, cuerpo: true, frentes: true, tiradores: true, cubierta: true, muros: true, cotas_muros: true, acabados: true, repisas: false, luces: true, noche: false, cliente: true };
let proyActual = null;     // { id, sha, raw } cuando se edita un proyecto de cliente
let catalogoCub = [];      // cubiertas (color + material) de la Configuración de precios, como las ve el cliente
let materialesCub = [];    // materiales de cubierta de la Configuración de precios (reglas físicas: vuelo, largo, lavaplatos bajo cubierta)
let catalogoTir = [];      // tiradores de la Configuración de precios (nombre, forma, color, largo, grosor, precio)
let pines = [];            // comentarios del cliente con posición en el modelo
let pinFoco = null;
const hist = [], fut = [];

function ejemplo() {
  const m = nuevoModulo({ x: 0, ancho: 120, alto: 88 });
  m.nombre = 'Cajonera + puerta';
  m.columnas = [
    { ancho: 60, frentes: [{ tipo: 'cajon', alto: 18 }, { tipo: 'cajon', alto: 30 }, { tipo: 'cajon', alto: 30 }] },
    { ancho: 60, frentes: [{ tipo: 'puerta', alto: 78, bisagra: 'derecha' }] },
  ];
  m.tiradores = [
    { id: uid('t'), modelo: 'barra-128', color: 'negro', col: 0, fila: 0, dx: 0, dy: 0, rot: 0 },
    { id: uid('t'), modelo: 'barra-128', color: 'negro', col: 0, fila: 1, dx: 0, dy: 8, rot: 0 },
    { id: uid('t'), modelo: 'barra-128', color: 'negro', col: 0, fila: 2, dx: 0, dy: 8, rot: 0 },
    { id: uid('t'), modelo: 'barra-192', color: 'negro', col: 1, fila: 0, dx: -25, dy: 22, rot: 90 },
  ];
  m.x = 30;
  const espacio = {
    alto: 240, cerrado: true,
    puntos: [{ x: 0, z: 0 }, { x: 320, z: 0 }, { x: 320, z: 260 }, { x: 0, z: 260 }],
    muros: [{ etiqueta: 'Muro ladrillo princesa', espesor: 15 }, { etiqueta: 'Tabique', espesor: 10 }, { etiqueta: '', espesor: 15 }, { etiqueta: 'Tabique', espesor: 10 }],
  };
  return { nombre: 'Mueble de ejemplo', frente: (window.MELAMINAS || [])[0]?.id || '', espacio, modulos: [m] };
}
function cargar() {
  try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d?.modulos ? d : null; } catch (e) { return null; }
}
// Borrador local: el modelo suelto, o uno por proyecto (ligado a la versión del repo que se abrió).
const claveProy = (id) => `dm-editor:${id}`;
// Respaldos: antes de reemplazar un borrador distinto se guarda una copia (las últimas 8 por proyecto).
// Así un cambio hecho en el administrador o un «No recuperar» nunca borra el trabajo sin publicar.
const claveResp = (id) => `dm-editor-respaldos:${id || 'local'}`;
function respaldos(id) { try { return JSON.parse(localStorage.getItem(claveResp(id))) || []; } catch (e) { return []; } }
function respaldar(id, m, motivo) {
  if (!m?.modulos?.length) return;
  const lista = respaldos(id);
  if (lista[0] && JSON.stringify(lista[0].modelo.modulos) === JSON.stringify(m.modulos)) return; // ya está
  lista.unshift({ fecha: Date.now(), motivo, modelo: m });
  try { localStorage.setItem(claveResp(id), JSON.stringify(lista.slice(0, 8))); } catch (e) {}
}
function guardar() {
  try {
    if (proyActual) localStorage.setItem(claveProy(proyActual.id), JSON.stringify({ sha: proyActual.sha, modelo, cliente: proyActual.cliente?.firma })); // cliente: su elección ya incluida
    else localStorage.setItem(CLAVE, JSON.stringify(modelo));
  } catch (e) {}
}

const modulo = (id) => modelo.modulos.find((m) => m.id === id);
const Zde = (m) => (m.tipo === 'aereo' ? 0 : (+m.zocalo || 0));
const ZOCALO_MAX = 10; // el zócalo de pino solo se agranda hasta 10 cm (dueño, 2026-12-28)
const cubiertaDeAlto = (m) => (m.cubierta && !m.artefacto && m.tipo !== 'aereo' ? espesorCub(m) : 0); // espesor de la cubierta que va sobre el mueble

// Cambia el modelo dejando un paso en el historial (deshacer).
function cambiar(fn) {
  hist.push(vivoSnap ?? JSON.stringify(modelo)); vivoSnap = null; if (hist.length > 150) hist.shift(); // (vivoSnap: color probado en vivo)
  fut.length = 0;
  fn(modelo);
  const avAnexos = [...limpiarAnexos(modelo), ...sincronizarUniones(modelo)]; if (avAnexos.length) setTimeout(() => aviso(avAnexos.join('; ') + '.'), 0); // secciones del space corner al día
  modelo.modulos.forEach(normalizar);
  guardar(); render();
}
function deshacer() { if (!hist.length) return; fut.push(JSON.stringify(modelo)); modelo = JSON.parse(hist.pop()); validarSel(); guardar(); render(); }
function rehacer() { if (!fut.length) return; hist.push(JSON.stringify(modelo)); modelo = JSON.parse(fut.pop()); validarSel(); guardar(); render(); }
function validarSel() {
  if (sel?.tipo === 'multi') { sel.ids = sel.ids.filter((id) => modulo(id)); if (sel.ids.length < 2) sel = sel.ids.length ? { tipo: 'modulo', m: sel.ids[0] } : null; }
  else if (sel?.tipo === 'muro') { const w = murosDe(modelo.espacio)[sel.i]; if (!w) sel = null; else if (sel.z != null && !(metaMuroLeer(modelo.espacio, sel.i).zonas || [])[sel.z]) sel = { tipo: 'muro', i: sel.i }; }
  else if (sel?.tipo === 'suelo') { if (!murosDe(modelo.espacio).length) sel = null; }
  else if (sel?.tipo === 'medida') { if (!(modelo.medidas || []).some((x) => x.id === sel.id)) sel = null; }
  else if (sel?.tipo === 'vano') { if (!vanoSel()) sel = null; }
  else if (sel?.tipo === 'repisa') { const c = modulo(sel.m) && celdas(modulo(sel.m)).find((k) => k.col === sel.col && k.fila === sel.fila); if (!c || sel.i >= c.repisas) sel = c ? { tipo: 'frente', m: sel.m, col: sel.col, fila: sel.fila } : null; }
  else if (sel?.tipo === 'pieza') { if (!modulo(sel.m)) sel = null; }
  else if (sel?.tipo === 'objeto') { if (!objeto(sel.o)) sel = null; }
  else if (sel?.tipo === 'artefacto') { if (!modulo(sel.m)?.artefactos?.some((a) => a.id === sel.a)) sel = sel.m && modulo(sel.m) ? { tipo: 'modulo', m: sel.m } : null; }
  else if (sel?.tipo === 'div') {
    const m = modulo(sel.m), u = m && sel.dir === 'h' && ubicar(m, sel.col, sel.fila);
    const sigue = m && (sel.dir === 's' ? divisionesV(m).some((d) => d.code === sel.col) : sel.dir === 'v' ? sel.col < m.columnas.length - 1 : u && u.i < u.frentes.length - 1);
    if (!sigue) sel = m ? { tipo: 'modulo', m: m.id } : null;
  }
  else if (sel && !modulo(sel.m)) sel = null;
}
// Termina un gesto de arrastre: si cambió algo, queda un paso en el historial.
function registrar(antes) {
  if (JSON.stringify(modelo) !== antes) { hist.push(antes); fut.length = 0; modelo.modulos.forEach(normalizar); guardar(); }
  render();
}

// Las columnas suman el ancho del módulo y los frentes de cada columna, su alto útil.
function normalizar(m) {
  // lo que venga con una blanca retirada (proyectos, borradores, respaldos o la elección del cliente) pasa a la Clásica
  if (modelo.frente) modelo.frente = aMelamina(modelo.frente);
  if (m.materiales) m.materiales = sinColoresViejos(m.materiales);
  if (m.anexo) { const e = modelo.modulos.find((x) => x.id === m.anexo.esq); if (e) { m.alto = e.alto; m.zocalo = e.zocalo; /* la sección va dentro del esquinero: mismo alto y zócalo (si se cambió el del esquinero, la sección lo sigue) */ m.anexo.bajo_cubierta = !!e.cubierta && !e.aereo; m.anexo.sin_regrueso = sinterizada(e) && !e.aereo ? regruesoDe(e) : 0; } }
  if (m.tipo === 'esquinero') { // sus frentes salen de la solución elegida; los tiradores, con el modelo general
    m.columnas = []; if (!(m.tiradores || []).some((t) => t?.esq && tiradorDef(t.modelo))) m.tiradores = [{ id: 'esq', esq: true, modelo: 'barra-128', color: 'negro' }];
    if (m.aereo) { m.cubierta = false; m.zocalo = 0; if (m.solucion && !ORDEN_AEREO.includes(m.solucion)) m.solucion = ''; } // esquinero aéreo: reglas de un aéreo, solo 2a y 2b
    return;
  }
  if (!m.columnas?.length) m.columnas = [{ ancho: +m.ancho, frentes: [{ tipo: 'puerta', alto: +m.alto - Zde(m) }] }];
  const cu = cuerpoDe(m).m, W = +cu.ancho, HU = +cu.alto - Zde(m); // con placas agregadas, columnas y puertas van en el cuerpo
  const sw = m.columnas.reduce((a, c) => a + +c.ancho, 0) || 1;
  m.columnas.forEach((c) => {
    c.ancho = Math.round(+c.ancho * W / sw * 1000) / 1000; // 3 decimales: «Repartir en puertas iguales» necesita columnas exactas
    if (!c.frentes?.length) c.frentes = [{ tipo: 'puerta', alto: HU }];
    ajustarFilas(c.frentes, HU, c.ancho);
  });
  const rincon = m.anexo?.brazo ? puertaDelRincon(modelo, m) : null; // space corner: 1 puerta junto al rincón
  if (rincon != null) {
    sincronizarBrazo(modelo, modelo.modulos.find((x) => x.id === m.anexo.esq), m); // cambió lo que queda abierto
    if ((m.tiradores || []).length) rehacerTiradores(m, rincon, 0);
    if (sel?.m === m.id && sel.col != null && !ubicar(m, sel.col, sel.fila)) sel = { tipo: 'modulo', m: m.id };
    setTimeout(() => aviso(`«${m.nombre}»: en un space corner la parte junto al rincón es una sola puerta de todo el alto, sin divisiones, para llegar al trapecio. Ctrl+Z deshace tu último cambio.`), 0);
  }
  const b = m === cu ? m : cuerpoDe(m).m;
  seguirRincon(b); // placa y puerta del rincón siempre iguales: la que se cambia manda y la otra la sigue
  igualarPuertas(b); // todas las hojas del mueble iguales, salvo que se haya puesto una medida a mano
  const cambios = limitarPuertas(b);
  if (cambios.length) aviso(`Una hoja de puerta no pasa de ${MAX_HOJA} cm (bisagras): ${cambios.join('; ')}.`);
  m.tiradores = (m.tiradores || []).filter((t) => { const f = frenteDe(m, t.col, t.fila); return f && !esSub(f) && f.tipo !== 'abierto'; });
  // Cada tirador se mantiene dentro de su frente (si el frente se achica, el tirador lo acompaña)
  const cs = celdas(m);
  // Puerta alta (sobre 140 cm del piso, o de más de 100 cm de alto): el tirador que estaba en su lugar de siempre (esquina de
  // arriba) pasa abajo o a altura de mano según las reglas de tirador-auto.js; uno movido a mano se respeta (dueño, 2026-12-25)
  for (const t of m.tiradores) {
    const c = cs.find((k) => k.col === t.col && k.fila === t.fila), def = tiradorDef(t.modelo), f = frenteDe(m, t.col, t.fila);
    if (!c || !def || !f || (f.tipo !== 'puerta' && f.tipo !== 'puerta_doble') || esAbatible(f) || !(puertaAlta(m, c) || c.h > PUERTA_ALTA)) continue;
    const forma = /^boton/.test(t.modelo) ? 'boton' : /perfil/.test(t.modelo) ? 'perfil' : 'barra';
    const u = ubicacionesTirador({ c, f, forma, largo: def.largo, grosor: forma === 'boton' ? def.largo : def.piezas?.[0]?.h || 1, margen: margenTirador(m, f), alta: puertaAlta(m, c), piso: (+m.elevacion || 0) + c.y0 })[0];
    const L = forma === 'barra' ? def.largo / 2 : 0, viejas = [6, 4].map((k) => snap(c.h / 2 - L - k, .5)); // donde los dejaban las reglas anteriores
    if (u && viejas.some((v) => v > 0 && (Math.abs((+t.dy || 0) - v) < .6 || Math.abs((+t.dy || 0) + v) < .6)) && Math.abs((+t.dy || 0) - u.dy) > .05) t.dy = snap(u.dy, .5);
  }
  for (const t of m.tiradores) {
    const c = cs.find((k) => k.col === t.col && k.fila === t.fila), def = tiradorDef(t.modelo);
    if (!c || !def) continue;
    const a = ((+t.rot || 0) % 180 + 180) % 180, rad = a * Math.PI / 180;
    const ex = Math.abs(Math.cos(rad)) * def.largo / 2 + 1, ey = Math.abs(Math.sin(rad)) * def.largo / 2 + 1; // medio largo proyectado
    const mx = Math.max(0, c.w / 2 - ex), my = Math.max(0, c.h / 2 - ey);
    t.dx = r1(Math.max(-mx, Math.min(mx, +t.dx || 0)));
    t.dy = r1(Math.max(-my, Math.min(my, +t.dy || 0)));
  }
}

// Las filas de una lista suman su alto; las partes de una fila dividida, su ancho
function ajustarFilas(frentes, alto, ancho) {
  const sh = frentes.reduce((a, f) => a + +f.alto, 0) || 1;
  for (const f of frentes) {
    f.alto = r1(+f.alto * alto / sh);
    if (f.tipo !== 'sub') continue;
    if (!f.columnas?.length) { f.tipo = 'abierto'; delete f.columnas; continue; }
    const sw = f.columnas.reduce((a, c) => a + +c.ancho, 0) || 1;
    for (const c of f.columnas) {
      c.ancho = Math.round(+c.ancho * ancho / sw * 1000) / 1000;
      if (!c.frentes?.length) c.frentes = [{ tipo: 'puerta', alto: f.alto }];
      ajustarFilas(c.frentes, f.alto, c.ancho);
    }
  }
}

// Puertas iguales automáticas (dueño, 2026-11-25): las columnas que solo tienen puertas se reparten para que todas las
// hojas del mueble midan lo mismo (ej. 150 cm con 2 secciones de 2 hojas → 4 × 37,2); las columnas de cajones o mixtas
// mantienen su ancho. Si se pone una medida a mano (cota de una puerta, ancho de columna o arrastrando una división), el
// mueble queda en «medida manual» (m.puertas_manual) y respeta ese número hasta que se vuelva a igualar en su panel.
function bordesColumna(m, i, k, fila = 0) { // lo que no es hoja dentro de una columna de k hojas: luces, divisiones y costados
  const n = m.columnas.length, izq = i === 0, der = i === n - 1;
  if (m.tipo === 'isla') {
    const T = tablero(m), G = grosorCostado(m), sin = new Set((m.columnas[i]?.frentes?.[fila]?.sin_div || []).map(Number));
    let e = (izq ? G + GAP : T / 2 + GAP) + (der ? G + GAP : T / 2 + GAP);
    for (let j = 1; j < k; j++) e += sin.has(j) ? GAP : T + 2 * GAP;
    return e;
  }
  return (k - 1) * GAP + (izq ? 0 : GAP / 2) + (der ? 0 : GAP / 2);
}
function igualarPuertas(m) {
  if (m.puertas_manual || m.tipo === 'esquinero' || m.artefacto || !(m.columnas?.length > 1)) return;
  const info = m.columnas.map((c, i) => {
    const fs = c.frentes || [];
    // Puertas y cajones normales se igualan juntos (dueño, 2026-12-30: la división del medio queda justo al medio); los cajones
    // especiales (tablas, especiero, basurero…), las secciones abiertas, las partes y la placa del rincón conservan su ancho
    const igualable = (f) => f.tipo === 'puerta' || f.tipo === 'puerta_doble' || (f.tipo === 'cajon' && !f.caja);
    if (!fs.length || !fs.every((f) => igualable(f) && !f.rincon && !f.panel)) return null; // otras secciones: quedan como están
    const ks = [...new Set(fs.map((f) => (f.tipo === 'puerta_doble' ? hojasDe(f, +c.ancho) : 1)))];
    return ks.length === 1 ? { k: ks[0], e: bordesColumna(m, i, ks[0]) } : null;
  });
  const ps = info.filter(Boolean); if (ps.length < 2) return;
  const libre = +m.ancho - m.columnas.reduce((s, c, i) => s + (info[i] ? 0 : +c.ancho), 0);
  const h = (libre - ps.reduce((s, p) => s + p.e, 0)) / ps.reduce((s, p) => s + p.k, 0);
  if (!(h > 5)) return;
  m.columnas.forEach((c, i) => { if (info[i]) c.ancho = Math.round((info[i].k * h + info[i].e) * 1000) / 1000; });
}
function medidaManual(m) { // una medida puesta a mano: desde ahora el mueble respeta ese número
  if (m.puertas_manual || m.tipo === 'esquinero') return;
  m.puertas_manual = true;
  aviso(`Medida a mano en «${m.nombre}»: sus puertas ya no se igualan solas. En el panel del mueble puedes volver a igualarlas.`);
}

// Repartir el mueble en n puertas de la misma medida final (cantidad y divisiones elegidas en el panel del mueble)
function bloquePuertas(m) {
  if (m.artefacto) return '';
  const actuales = celdas(m).reduce((s, c) => s + (c.tipo === 'puerta' ? 1 : c.tipo === 'puerta_doble' ? c.hojas : 0), 0);
  const n = actuales || hojasMin(+m.ancho);
  return `<div class="ed-plantilla"><p class="sub">Puertas iguales</p>
    <div class="ed-campos">
      <label class="ed-campo">Cantidad<span class="u" data-u="un."><input type="number" id="rp-n" min="1" max="12" step="1" value="${n}"></span></label>
      <label class="ed-campo ancho2">Divisiones<select id="rp-div"><option value="cada">Una entre cada puerta</option><option value="pares">Cada 2 puertas (abren de a pares)</option></select></label>
    </div>
    <div class="ed-botones"><button data-a="repartir-puertas" class="ed-primario">Repartir en puertas iguales</button></div>
    <label class="ed-check"><input type="checkbox" data-k="puertas_auto"${m.puertas_manual ? '' : ' checked'}> Las puertas se igualan solas${m.puertas_manual ? ' <small>(hoy: medida a mano)</small>' : ''}</label>
    <p class="ed-ayuda">Todas quedan con la misma medida final: descuenta 3 mm de luz entre hojas (a ras en los costados) y el tapacanto en el corte. Después elige hacia dónde abre cada puerta seleccionándola.</p></div>`;
}
// Tiradores después de repartir: uno por puerta, del mismo modelo y color que el primero que tenía el mueble
function tiradoresPuertas(m, t0) {
  const out = [];
  for (const c of celdas(m)) {
    if (c.tipo === 'puerta') { out.push({ ...ubicarTirador(m, c.col, c.fila, t0.modelo), color: t0.color }); continue; }
    if (c.tipo !== 'puerta_doble') continue;
    const base = ubicarTirador(m, c.col, c.fila, t0.modelo), n = c.hojas, lw = (c.w - (n - 1) * GAP) / n;
    for (let i = 0; i < n; i++) { // cada hoja con su tirador en el canto que abre (hacia el centro de la sección)
      const cx = -c.w / 2 + lw / 2 + i * (lw + GAP), s = i <= (n - 1) / 2 ? 1 : -1;
      out.push({ ...base, id: uid('t'), color: t0.color, dx: snap(cx + s * (lw / 2 - 4), .5) });
    }
  }
  return out;
}

// Puertas: una hoja no pasa de 45 cm. Una puerta más ancha pasa a una sección de varias hojas
// (puerta_doble con f.hojas): 2 hasta 90 cm, 3 hasta 135 cm, etc. La sección no se divide, así se
// pueden borrar divisiones y repartir las puertas como se quiera.
function limitarPuertas(m) {
  const out = [];
  const revisar = (frentes, w) => {
    const min = hojasMin(w);
    for (const f of frentes) {
      if (esSub(f)) { for (const c of f.columnas) revisar(c.frentes, +c.ancho); continue; }
      if (f.escondida && w > 2 * MAX_HOJA + .35) { delete f.escondida; out.push(`una sección de ${cm(w)} cm dejó de ser escondida (máximo 2 puertas)`); }
      // la puerta mide la columna menos hasta 3 mm de luz: se pasa a varias hojas solo si la puerta supera los 45 cm
      const una = m.anexo?.brazo && f.una && w <= MAX_HOJA_BRAZO + .35; // brazo de esquinero: 1 sola puerta pedida (dueño, 2026-11-29)
      if (f.tipo === 'puerta' && w > MAX_HOJA + .35 && !una) { f.tipo = 'puerta_doble'; f.hojas = min; out.push(`la puerta de ${cm(w)} cm pasó a ${min} hojas`); }
      else if (f.tipo === 'puerta_doble') {
        const n = Math.round(+f.hojas || 0);
        if (n < min) { if (n >= 2) out.push(`la sección de ${cm(w)} cm pasó a ${min} hojas`); f.hojas = min; }
        else if (n > Math.max(min, Math.floor(w / 15))) f.hojas = Math.max(min, Math.floor(w / 15)); // hojas de al menos 15 cm
      }
    }
  };
  const rinc = puertasRincon(m); // la puerta de un rincón va en 1 hoja (hasta MAX_HOJA_BRAZO)
  m.columnas.forEach((c, i) => { if (!(rinc.has(i) && c.frentes[0].tipo === 'puerta')) revisar(c.frentes, +c.ancho); });
  return out;
}

// ===================== materiales =====================
const MEL = window.MELAMINAS || [];
function mats() {
  const f = MEL.find((x) => x.id === modelo.frente);
  const frente = f ? (f.imagen ? `url(${window.DM.base}${f.imagen}) center / 60em 60em, ${f.hex}` : f.hex) : '#cfc6b8';
  const cli = capas.cliente ? proyActual?.cliente : null, s = cli?.sel; // cubierta y borde que eligió el cliente
  // color de la cubierta de cada mueble (dueño, 2026-12-03): la del cliente si la cambió; si no, la de ese mueble o la general del editor
  const cubiertaDe = (m) => { if (s?.cubierta_propia) return null; const id = m?.cubierta_mat || modelo.cubierta_inicial; return (id && fondoCub(catalogoCub.find((x) => slugCub(x.nombre) === id))) || null; };
  return { ...matsColores(modelo.colores, frente), cubierta: (s && fondoCub(cli.cubiertas.find((c) => c.id === s.cubierta))) || '#cfc9bc', cubiertaDe,
    ...(s?.borde ? { borde: cli.bordes.find((b) => b.id === s.borde)?.perfil || 'recto' } : {}), material: fondoMaterial, ...(vista === '3d' ? MATS_LAMINA : {}) };
}
// ===================== elección del cliente (portal) =====================
// Muebles que el cliente no cotiza (desmarcados en su portal): se ven atenuados
function fueraCliente() {
  const s = capas.cliente ? proyActual?.cliente?.sel : null;
  if (!Array.isArray(s?.modulos) || !s.modulos.length) return new Set();
  return new Set(modelo.modulos.filter((m) => !m.artefacto && !s.modulos.includes(m.anexo?.brazo ? m.anexo.esq : m.id)).map((m) => m.id)); // un brazo va con su esquinero
}
// Tiradores con el modelo y color que eligió el cliente (en las mismas posiciones; «sin tirador» los oculta)
function conCliente(mv) {
  const cli = capas.cliente ? proyActual?.cliente : null, tir = cli?.sel?.tirador && cli.tiradores.find((t) => t.id === cli.sel.tirador);
  if (!tir) return mv;
  return { ...mv, modulos: mv.modulos.map((m) => (m.artefacto || !m.tiradores?.length ? m : { ...m, tiradores: tiradoresCliente(m, tir) })) };
}
// Aviso con botón cuando el cliente cambia materiales con el editor abierto
function avisoCliente(c, s, cli) {
  document.querySelector('.ed-cliente-aviso')?.remove();
  const b = document.createElement('div');
  b.className = 'ed-version ed-cliente-aviso';
  b.innerHTML = `El cliente cambió en su portal: ${esc(textoCambios(c))}. <button data-si>Aplicar</button><button data-no class="sec">Ahora no</button>`;
  b.addEventListener('click', (e) => {
    if (e.target.closest('[data-si]')) { cambiar((d) => aplicarCliente(d, s)); cli.base = cli.firma; aviso('Apliqué lo que eligió el cliente (Ctrl+Z deshace).'); }
    if (e.target.closest('button')) b.remove();
  });
  document.body.append(b);
}
// ===================== materiales por pieza (como Shapr3D: arrastrar una esfera sobre la pieza) =====================
// Un material es una melamina del catálogo (su id) o un color ('color:#rrggbb'). Se guarda en m.materiales[pieza].
// Colores: solo referencia visual (dueño, 2026-11-30). Los tableros se eligen entre las melaminas con plancha.
const BASICOS = [['color:#a97d4d', 'Madera natural'], ['color:#6b4a2e', 'Madera oscura']];
// Pinturas y tintes (dueño, 2026-12-10): pintura acrílica en los tonos de las melaminas lisas y tinte en los de las
// maderas, con el mismo nombre. Una sola por nombre; las blancas retiradas no van (queda el blanco de la Clásica).
const unaPorNombre = (xs) => [...new Map(xs.map((x) => [x.nombre, x])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const tono = (x) => [`color:${x.hex.toLowerCase()}`, x.nombre];
const PINTURAS_TONOS = [['color:#f4f2ee', 'Blanco'], ...unaPorNombre(MEL.filter((x) => x.tipo === 'unicolor' && !x.marca && !RETIRADAS.has(x.id))).map(tono)];
const TINTES_TONOS = unaPorNombre(MEL.filter((x) => x.tipo === 'madera' && !x.marca)).map(tono);
const NOMBRES_COLOR = { ...Object.fromEntries([...PINTURAS_TONOS.map(([id, n]) => [id, `Pintura ${n}`]), ...TINTES_TONOS.map(([id, n]) => [id, `Tinte ${n}`])]), 'color:#f2f0eb': 'Blanco', 'color:#d9d6cf': 'Hueso', 'color:#8d8a85': 'Gris', 'color:#3a3836': 'Gris grafito', 'color:#1d1c1b': 'Negro', 'color:#b4b7b9': 'Aluminio', ...Object.fromEntries(BASICOS) };
// Melaminas que se pueden elegir: las que tienen plancha en la Configuración de precios (sin plancha = sin stock, no se
// muestran). Sin la sesión de GitHub no se sabe: se muestran todas. Lo que el modelo ya usa no desaparece.
let conPlancha = null;
let cfgTapa = null;          // Configuración de precios (rollos de tapacanto y melaminas) cuando hay sesión de GitHub
let stockPlancha = null;     // { código de plancha: true si alguna tienda la tiene } leído por el Worker
// Por qué una melamina no se puede elegir (para el pop-up al pasar el mouse): sin link, sin stock de la plancha o sin tapacanto
let catImperial = null;      // catálogo de Imperial: planchas y rollos de cada color (con sesión de GitHub)
const seVende = (id) => planchasDe(catImperial, cfgTapa, id).filter((x) => x.sirve); // planchas de 15 y 18 mm de ese color
function razonesBloqueo(id) {
  if (!cfgTapa) return [];
  const ps = catImperial ? seVende(id) : [];
  if (ps.length) return [...(ps.some((x) => x.stock > 0) ? [] : ['Sin stock de la plancha en Imperial.']), ...(cantosDe(catImperial, cfgTapa, id).some((c) => c.hay) ? [] : ['Imperial no tiene hoy su tapacanto.'])];
  const r = [], e = (cfgTapa.planchas || []).filter((x) => x?.codigo === id);
  if (e.length && !e.some((x) => x.url_imperial || x.url_sodimac)) r.push('La plancha no tiene link de Imperial ni de Homecenter en la configuración de precios.');
  if (stockPlancha && id in stockPlancha && !stockPlancha[id]) r.push('Sin stock de la plancha en las tiendas.');
  const t = estadoTapacanto(cfgTapa, id);
  if (t && !t.ok) r.push(`Tapacanto: ${t.motivo}.`);
  return r;
}
async function leerStockPlanchas() {
  try {
    const { filas } = await api('precios'), st = {};
    for (const f of filas || []) if (f.lista === 'planchas') st[f.clave] = st[f.clave] || (f.stock === 1 && !f.error);
    stockPlancha = st; if (!$('#tab-mat').hidden) pintarMateriales();
  } catch (e) { /* sin Worker o sin sesión: solo se muestran las razones de la configuración */ }
}
function enVenta() {
  const vigentes = MEL.filter((x) => !RETIRADAS.has(x.id)); // una sola blanca: la Clásica
  if (!conPlancha) return vigentes;
  const usadas = new Set([modelo.frente, ...(modelo.modulos || []).flatMap((m) => Object.values(m.materiales || {}))].map((v) => String(v || '').replace(/^(liston|durolac):/, '')));
  return vigentes.filter((x) => conPlancha.has(x.id) || usadas.has(x.id) || (catImperial && seVende(x.id).length > 0));
}
const RANURA = 'repeating-linear-gradient(90deg, rgba(0, 0, 0, .32) 0 .4em, rgba(0, 0, 0, .06) .4em .9em, transparent .9em 4.2em)';
function fondoMaterial(mid) {
  if (!mid) return null;
  if (mid.startsWith('liston:')) { const b = fondoMaterial(mid.slice(7)); return b ? `${RANURA}, ${b}` : null; } // panel de listones
  if (mid.startsWith('color:')) return mid.slice(6);
  const f = MEL.find((x) => x.id === mid);
  return f ? (f.imagen ? `url(${window.DM.base}${f.imagen}) center / 60em 60em, ${f.hex}` : f.hex) : null;
}
const nombreMaterial = (mid) => (mid?.startsWith('durolac:') ? nombreMaterial(mid.slice(8)) : mid?.startsWith('liston:') ? `Listones · ${nombreMaterial(mid.slice(7))}` : mid?.startsWith('color:') ? (NOMBRES_COLOR[mid] || `Color ${mid.slice(6)}`) : MEL.find((x) => x.id === mid)?.nombre || mid);
// Esfera de muestra: textura del material con brillo y sombra
function esfera(mid) {
  if (mid?.startsWith('durolac:')) mid = mid.slice(8);
  if (mid?.startsWith('liston:')) return esfera(mid.slice(7)).replace('background: ', `background: ${RANURA.replace(/em/g, 'px')}, `);
  const f = !mid?.startsWith('color:') && MEL.find((x) => x.id === mid);
  const base = f ? (f.imagen ? `url(${window.DM.base}${f.imagen}) center / 180% auto, ${f.hex}` : f.hex) : mid?.slice(6) || '#ccc';
  return `background: radial-gradient(circle at 32% 28%, rgba(255,255,255,.55), rgba(255,255,255,0) 38%), ${base};`;
}
// Clave de la pieza de un ref ("id|f|0|1", "id|cuerpo|piso"…) o de la selección actual
const claveDeRef = (ref) => {
  const [mid, ...r] = ref.split('|');
  // (dueño, 2026-11-25) cualquier pieza de melamina toma el material que se le suelta encima y va a la hoja de corte de ese
  // material: el ref del 3D se traduce a la clave que leen el dibujo y el despiece
  const k = claveDePieza(r.join('|'));
  if (mid === 'vano') return { vano: { i: +r[0], v: r[1] } }; // puerta o ventana del muro
  if (!modulo(mid) || modulo(mid).artefacto || /^(t|a)\|/.test(k) || /^esq\|giro/.test(k)) return null;
  return { m: mid, k };
};
// ----- soltar sobre un canto o sobre una cara del zócalo (dueño, 2026-11-28)
const NOMBRE_CANTO = { sup: 'de arriba', inf: 'de abajo', izq: 'izquierdo', der: 'derecho', frente: 'del frente', atras: 'de atrás' };
// Piezas que llevan tapacanto: las de melamina (no la cubierta, el cholguán, el pino ni los tiradores)
function llevaCanto(m, k) {
  if (/^(cubierta|zocalo|frentes)$|^(t|a)\|/.test(k)) return false;
  if (/^cuerpo\|fondo(_b)?$/.test(k)) return !!m.anexo || traseraMelaminaEn(m, k);
  if (/^soporte_/.test(k)) return !!m.materiales?.[k];
  return true;
}
// ¿El cursor está sobre un canto? La cara delgada de la pieza, o muy cerca del borde de una cara grande.
// Devuelve { k, lado, el (cara a marcar), borde (0-3, o null si es la cara delgada) } o null.
function cantoBajo(ev, ref, d) {
  if (vista !== '3d') return null;
  const m = modulo(d.m); if (!m || !llevaCanto(m, d.k)) return null;
  const p = st.pick(ev.clientX, ev.clientY); if (!p?.cara || p.ref !== ref) return null;
  let k = claveCanto(ref.split('|').slice(1).join('|'));
  const min = Math.min(p.w, p.h), max = Math.max(p.w, p.h), sec = /^f\|(\d+)\|(\d+)$/.exec(k);
  const c = sec && celdas(m).find((x) => x.col === +sec[1] && x.fila === +sec[2]);
  if (c?.tipo === 'puerta_doble') { // puerta doble cerrada: cuál de las hojas se toca (cada una lleva sus tapacantos)
    const [lx] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0)), n = c.hojas, paso = c.w / n;
    k = `${k}|h${Math.max(0, Math.min(n - 1, Math.floor((lx - cuerpoDe(m).dx - c.x0) / paso)))}`;
  }
  if (min <= 2.1 && max > 2.1) return { k, lado: LADO_CARA[p.cara], el: p.el, borde: null };
  const tol = Math.min(Math.max(.8, 12 / st.scale), min / 5), dist = [p.u, p.w - p.u, p.v, p.h - p.v], i = dist.indexOf(Math.min(...dist));
  return dist[i] <= tol ? { k, lado: BORDES_CARA[p.cara][i], el: p.el, borde: i } : null;
}
// ----- zócalo por caras (dueño, 2026-11-29): cada cara lleva su propia placa, de melamina 15 mm o cholguán 3 mm
// Qué zócalo tiene un mueble: de quién es (en 2 muebles unidos en L lo lleva el de la esquina), sus caras y sus nombres
function zocaloDe(m) {
  const us = unionesL(modelo), d = us.find((u) => u.B === m)?.A || m, u = us.find((x) => x.A === d);
  const forma = d.tipo === 'esquinero' ? 'esquinero' : u ? 'union' : 'recto';
  return { m: d, u, forma, caras: forma === 'recto' ? CARAS_ZOCALO : CARAS_ZOCALO_L, nombres: NOMBRES_ZOCALO[forma] };
}
const conArticulo = (n) => (/^atrás/.test(n) ? `la parte de ${n}` : `el ${n}`);
// Cara del zócalo bajo el cursor, según el lado que se ve (y, en un zócalo en L, la punta donde se toca)
function caraZocalo(ev, ref) {
  const m = modulo(ref.split('|')[0]), p = st.pick(ev.clientX, ev.clientY); if (!m || !p?.cara) return 'frente';
  const z = zocaloDe(m);
  if (z.forma === 'recto') return { left: 'izq', right: 'der', back: 'atras' }[p.cara] || 'frente';
  const cu = cuerpoDe(z.m), [ox, oz] = girar(p.x - +z.m.x, p.z - +z.m.z, -(+z.m.rotacion || 0));
  let v, T, xn, lz, espejo;
  if (z.forma === 'esquinero') { const g = geoEsquinero(cu.m); v = vistaZocaloEsq(g, cu.m); T = g.T; xn = g.X(ox - cu.dx); lz = oz - cu.dz; espejo = !!g.izq; }
  else { const zl = zocaloL(z.u, 2); v = zl.vis; T = tablero(z.m); espejo = zl.espejo; xn = espejo ? +z.m.ancho - ox : ox; lz = oz; }
  const cara = espejo ? { left: 'right', right: 'left' }[p.cara] || p.cara : p.cara;
  if (cara === 'left') return xn < v.xa + T * 2 + 1 ? 'a' : 'frenteb';
  if (cara === 'right') return 'atrasb';
  if (cara === 'back') return 'atras';
  return lz > v.zend - T * 2 - 1 ? 'b' : 'frente';
}
// Pone o quita la placa de una cara. Un color básico pinta el pino (y la cara donde se suelta vuelve a quedar a la vista)
function aplicarZocalo(dest, mid, cara) {
  const origen = modulo(dest.m); if (!origen || origen.artefacto) return;
  const z = zocaloDe(origen), m = z.m, color = !!mid?.startsWith('color:'), c = cara || (color ? null : 'frente');
  if (c && !z.caras.includes(c)) return;
  const habia = c ? materialCaraZocalo(m, c) : null;
  cambiar(() => {
    fijarCaraZocalo(m, c || 'frente', color ? (c ? null : materialCaraZocalo(m, 'frente')) : mid, z.caras);
    if (color) m.materiales = { ...m.materiales, zocalo: mid };
  });
  if (color) aviso(`Pino del zócalo pintado ${nombreMaterial(mid).toLowerCase()}${habia ? `: se quitó la placa de ${conArticulo(z.nombres[c])}` : ''}. Ctrl+Z deshace.`);
  else if (!mid) aviso(`Sin placa en ${conArticulo(z.nombres[c])} del zócalo: queda el pino. Ctrl+Z deshace.`);
  else aviso(`${esCholguanZocalo(mid) ? 'Cholguán' : 'Melamina'} ${nombreMaterial(mid)} de ${esCholguanZocalo(mid) ? '3' : '15'} mm en ${conArticulo(z.nombres[c])} del zócalo. El pino se retrae ${esCholguanZocalo(mid) ? '3 mm' : '1,5 cm'} en esa cara; la medida no cambia. Ctrl+Z deshace.`);
  if (!$('#tab-mat').hidden) pintarMateriales();
}
// Las caras del zócalo en el panel: material de cada una (se toca para elegirlo) y «Quitar»
function bloqueCarasZocalo(m) {
  const z = zocaloDe(m), d = z.m, pintura = pinturaZocalo(d);
  const fila = (clave, nombre, mid, detalle, quitar) => `<div class="ed-zcara${sel?.cara === clave ? ' sel' : ''}"><button type="button" class="ed-zcara-mat" data-zocm="${clave}" title="Elegir el material"><i class="ed-esfera" style="${esfera(mid)}"></i></button>
    <span><b>${esc(nombre[0].toUpperCase() + nombre.slice(1))}</b><small>${esc(detalle)}</small></span>${quitar ? `<button type="button" data-zocq="${clave}" title="Quitar">Quitar</button>` : ''}</div>`;
  const caras = z.caras.map((c) => { const v = materialCaraZocalo(d, c); return fila(c, z.nombres[c], v || pintura || 'color:#c8a878', v ? `${nombreMaterial(v)} · ${esCholguanZocalo(v) ? 'cholguán 3 mm' : 'melamina 15 mm'}` : 'Sin placa: pino a la vista', !!v); }).join('');
  return `<div class="ed-zcaras"><p class="sub">Caras del zócalo${d !== m ? ` · en L con ${esc(d.nombre)}` : ''}</p>
    ${fila('pino', 'pino (estructura)', pintura || 'color:#c8a878', pintura ? `Pintado ${nombreMaterial(pintura).toLowerCase()}` : 'Pino tapa a la vista', !!pintura)}${caras}
    <p class="ed-ayuda">Cada cara lleva su propio material: melamina 15 mm o cholguán 3 mm. Arrastra la esfera sobre la cara o tócala aquí. La cara queda en el retiro y el pino se corre hacia adentro; la medida del mueble no cambia.</p></div>`;
}
// ----- placas de 15 mm (dueño, 2026-11-28): al soltar sobre la cara de afuera de un mueble se pregunta si cambia el
// color o si agrega una placa. La medida del mueble es la definitiva: la placa le quita espacio hacia adentro.
function ladoPlaca(ev, ref) {
  if (vista !== '3d') return null;
  const p = st.pick(ev.clientX, ev.clientY), [mid, k, a] = ref.split('|'), m = modulo(mid);
  if (!p?.cara || !m || m.artefacto || m.anexo) return null;
  const izq = m.esquina === 'izq', afuera = m.tipo === 'esquinero' ? { a: izq ? 'right' : 'left', b: 'front', atras: 'back', atras_b: izq ? 'left' : 'right' } : { izq: 'left', der: 'right', atras: 'back', sup: 'top', inf: 'bottom' }; // cara de afuera de cada lado
  if (k === 'placa') { const l = m.placas?.find((x) => x.id === a)?.lado; return l && afuera[l] === p.cara ? l : null; } // otra encima
  if (k !== 'cuerpo') return null;
  if (m.tipo === 'esquinero') { const l = { izq: 'a', der: 'b', fondo: 'atras', fondo_b: 'atras_b' }[a]; return l && afuera[l] === p.cara ? l : null; }
  const lado = { 'izq|left': 'izq', 'der|right': 'der', 'fondo|back': 'atras', 'techo|top': 'sup' }[`${a}|${p.cara}`];
  return lado || (a === 'piso' && p.cara === 'bottom' && m.tipo === 'aereo' ? 'inf' : null);
}
let popMat = null;
function cerrarPopMat() { popMat?.remove(); popMat = null; }
function preguntarPlaca(ev, d, mid) {
  cerrarPopMat();
  const m = modulo(d.m), div = document.createElement('div');
  div.className = 'ed-popmat';
  div.innerHTML = `<p><i class="ed-esfera" style="${esfera(mid)}"></i><span><b>${esc(nombreMaterial(mid))}</b> en «${esc(m.nombre)}»</span></p>
    <button type="button" data-p="color" class="ed-primario">${/^cuerpo\|fondo(_b)?$/.test(d.k) && !traseraMelaminaEn(m, d.k) ? 'Cambiar la trasera a melamina 15 mm' : 'Cambiar color'}</button>
    <button type="button" data-p="placa">Agregar placa de 15 mm (${esc(nombrePlaca(m, d.placa))})</button>
    <button type="button" data-p="no">Cancelar</button>
    <small>La placa queda dentro de la medida: el mueble se achica 1,5 cm hacia adentro.</small>`;
  document.body.append(div); popMat = div;
  const r = div.getBoundingClientRect();
  div.style.left = `${Math.max(8, Math.min(ev.clientX + 8, innerWidth - r.width - 8))}px`;
  div.style.top = `${Math.max(8, Math.min(ev.clientY + 8, innerHeight - r.height - 8))}px`;
  div.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    cerrarPopMat();
    if (b.dataset.p === 'color') aplicarMaterial(d, mid);
    if (b.dataset.p === 'placa') agregarPlaca(d.m, d.placa, mid);
  });
  aviso('Elige: cambiar el color de esa pieza o agregar una placa de 15 mm.');
}
window.addEventListener('pointerdown', (e) => { if (popMat && !popMat.contains(e.target)) cerrarPopMat(); }, { capture: true });
window.addEventListener('keydown', (e) => { if (popMat && e.key === 'Escape') { e.stopImmediatePropagation(); cerrarPopMat(); } }, { capture: true });
function agregarPlaca(idMod, lado, mid) {
  const m = modulo(idMod); if (!m) return;
  const c = cuerpoDe(m).m, ge = m.tipo === 'esquinero' ? geoEsquinero(c) : null;
  const queda = (ge ? { a: ge.W - ge.fb, b: ge.L - ge.fa, atras: ge.fa, atras_b: ge.fb }[lado] : { izq: c.ancho, der: c.ancho, atras: c.profundidad, sup: c.alto - Zde(m), inf: c.alto - Zde(m) }[lado]) - PLACA;
  if (queda < (ge ? 20 : 15)) { aviso('No cabe otra placa: el cuerpo quedaría demasiado angosto por ese lado.'); return; }
  const id = uid('p');
  cambiar(() => { m.placas = [...(m.placas || []), { id, lado }]; m.materiales = { ...(m.materiales || {}), [`placa|${id}`]: mid }; seccionesPorPlaca(m, lado, -PLACA); });
  sel = { tipo: 'placa', m: m.id, id }; render();
  aviso(`Placa de 15 mm de ${nombreMaterial(mid)} en ${nombrePlaca(m, lado)} de «${m.nombre}»: el cuerpo se achicó 1,5 cm y la medida sigue igual. Supr la quita.`);
}
// Esquinero con secciones en sus lados: una trasera agregada les quita fondo y todas se vuelven a ubicar
function seccionesPorPlaca(m, lado, d) {
  if (m.tipo !== 'esquinero') return;
  const l = { atras: 'a', atras_b: 'b' }[lado];
  if (l) for (const x of modelo.modulos) if (x.anexo?.esq === m.id && x.anexo.lado === l) x.profundidad = r1(+x.profundidad + d);
  repegar(modelo, m);
}
function quitarPlaca(idMod, id) {
  const m = modulo(idMod); if (!m) return;
  cambiar(() => {
    const lado = m.placas?.find((p) => p.id === id)?.lado;
    m.placas = (m.placas || []).filter((p) => p.id !== id); if (!m.placas.length) delete m.placas;
    for (const k of Object.keys(m.materiales || {})) if (k === `placa|${id}` || k.startsWith(`placa|${id}|`)) delete m.materiales[k];
    if (m.recortes) { delete m.recortes[`placa|${id}`]; if (!Object.keys(m.recortes).length) delete m.recortes; }
    if (lado) seccionesPorPlaca(m, lado, PLACA);
  });
  sel = { tipo: 'modulo', m: m.id }; render(); aviso('Placa quitada: el cuerpo recupera su espacio. Ctrl+Z la trae de vuelta.');
}
// ----- cotas sobre una trasera o una placa (dueño, 2026-11-28)
function placaElegida() {
  if (vista !== '3d' || v34 || !sel) return null;
  const k = sel.tipo === 'placa' ? `placa|${sel.id}` : sel.tipo === 'pieza' ? `cuerpo|${sel.p}` : null, m = k && modulo(sel.m);
  return m && admiteRecorte(k) ? { m, k, ref: `${m.id}|${k}` } : null;
}
function escribirRecorte(m, k, campo, v, antes) {
  let lado = campo, nuevo = v;
  const hay = (l) => recorteDe(m, k)?.[l] || 0;
  const margen = margenPieza(m, k), minimo = (l) => -margen[l]; // con signo menos crece, hasta la medida del mueble (2026-11-28)
  const rechazar = (t) => { aviso(t); render(); };
  if (campo.includes(':')) { // se escribió el ancho o el alto: la diferencia se quita (o se agrega) por su lado libre
    lado = campo.split(':')[1]; nuevo = Math.round((hay(lado) + antes - v) * 10) / 10;
    if (nuevo < minimo(lado) - .01) return rechazar(`Como máximo puede medir ${cm(antes + hay(lado) - minimo(lado))} cm: más se saldría de la medida del mueble.`);
    if (v < 2) return rechazar('La placa no puede quedar bajo 2 cm.');
  } else if (v < minimo(lado) - .01) { return rechazar(margen[lado] > 0 ? `Por ese lado puede crecer como máximo ${cm(margen[lado])} cm (hasta la medida del mueble): escribe -${cm(margen[lado])}.` : 'Por ese lado no puede crecer: ya llega a la medida del mueble o topa con otra pieza.');
  } else { // se escribió el espacio de un lado: la placa debe seguir midiendo al menos 2 cm
    const cara = [...st.rig.querySelectorAll(`.c3-f[data-ref="${m.id}|${k}"]`)].find((f) => BORDES_CARA[f.dataset.cara]?.includes(lado) && Math.min(parseFloat(f.style.width), parseFloat(f.style.height)) >= 1.9);
    if (cara) { const largo = BORDES_CARA[cara.dataset.cara].indexOf(lado) < 2 ? parseFloat(cara.style.width) : parseFloat(cara.style.height); if (largo + antes - v < 2) { aviso(`Con ${cm(v)} cm la placa quedaría sin medida (hoy mide ${cm(largo)}).`); cotas3d.pintar(); return; } }
  }
  cambiar(() => {
    const r = { ...(m.recortes?.[k] || {}), [lado]: nuevo };
    for (const x of Object.keys(r)) if (!+r[x]) delete r[x];
    m.recortes = { ...(m.recortes || {}), [k]: r };
    if (!Object.keys(r).length) delete m.recortes[k];
    if (!Object.keys(m.recortes).length) delete m.recortes;
  });
  aviso(nuevo < 0 ? (k === 'cuerpo|fondo' && lado === 'inf' && m.trasera === 'melamina' ? `La trasera baja ${cm(-nuevo)} cm bajo la base, por delante del zócalo. Ctrl+Z deshace.` : `La pieza crece ${cm(-nuevo)} cm ${NOMBRE_LADO_COTA[lado]}: se corta a la medida nueva. Ctrl+Z deshace.`) : nuevo ? `${cm(nuevo)} cm libres ${NOMBRE_LADO_COTA[lado]}: la pieza se corta a la medida nueva. Ctrl+Z deshace.` : `La pieza vuelve a llegar hasta el borde ${NOMBRE_LADO_COTA[lado]}.`);
}
// ----- lista de piezas del panel (dueño, 2026-11-28): material y cantos se cambian desde ahí
let despiecePanel = [];
function bloqueListaPiezas(m) {
  try { despiecePanel = despiece(modelo).piezas; } catch (e) { console.error(e); return ''; }
  return bloquePiezas(m, despiecePanel, { esc, esfera, nombre: nombrePieza, general: cantoGeneral(modelo), elegida: claveDeSel()?.k });
}
const nombrePieza = (mid) => (mid === 'frente' ? 'Melamina general' : /^blanc/.test(mid || '') ? 'Blanco' : nombreMaterial(mid) || mid);
// ----- sección «Elemento» del panel izquierdo (dueño, 2026-11-29): las características de la puerta o cajón elegido
let elementoVisto = null; // la sección que se está mostrando: al elegir otra, el panel se despliega
function mostrarElemento(m, f, html) {
  const sec = $('#sec-elemento'), k = `${m.id}|${sel.col}|${sel.fila}`, nombre = nombreElemento(f);
  let extra = ''; try { extra = bloqueElemento(m, sel.col, sel.fila, f, { esc, esfera, nombre: nombrePieza, catalogo: catalogoTir, modelo, despiece: despiece(modelo), espesores: espesoresCanto }); } catch (e) { console.error(e); }
  sec.hidden = false; sec.querySelector('summary').textContent = nombre;
  $('#elemento').innerHTML = `<div class="ed-props"><p class="tit">${esc(nombreFrente(f))}</p><p class="sub">${esc(m.nombre)} · columna ${sel.col + 1} · ${nombreFila(sel.fila)}</p>${html}${extra}</div>`;
  if (k !== elementoVisto) { elementoVisto = k; sec.open = true; $('.ed-izq').scrollTop = 0; }
  const b = $('#elem-abrir'); b.textContent = `${nombre} ›`; b.hidden = !$('.ed-main').classList.contains('izq-cerrado');
}
function ocultarElemento() { $('#sec-elemento').hidden = true; $('#elemento').innerHTML = ''; $('#elem-abrir').hidden = true; }
function abrirElemento() { // despliega el panel izquierdo (sin cambiar lo recordado) y deja la sección a la vista
  plegarIzquierda(false); $('#sec-elemento').open = true; $('.ed-izq').scrollTop = 0;
  setTimeout(() => { render({ panel: false }); encuadrar(true); dibujarPlano(); }, 260);
}
// Medidas del mueble cuando se tiene elegida una de sus partes (en el panel del mueble ya están)
function bloqueMedidas(m) {
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Medidas del mueble · ${esc(m.nombre)}</p><div class="ed-campos">
    ${num('ancho', 'Ancho', m.ancho)}${num('alto', 'Alto', m.alto)}${num('profundidad', 'Profundidad', m.profundidad)}${num('zocalo', 'Zócalo', m.zocalo)}
    ${num('x', 'Posición X', m.x, { min: -9999 })}${num('z', 'Posición Z (fondo)', m.z, { min: -9999 })}${num('elevacion', 'Altura del piso', m.elevacion)}</div></div>`;
}
function elegirMaterialPieza(ev, m, clave) {
  cerrarPopMat();
  const zoc = /^zocalo(?:\|([a-z]+))?$/.exec(clave), z = zoc && zocaloDe(m), cara = zoc?.[1]; // zócalo: una cara, o el pino
  const canto = clave.includes('|canto:'), div = document.createElement('div');
  const propio = cara ? !!materialCaraZocalo(z.m, cara) : zoc ? !!pinturaZocalo(z.m) : !!m.materiales?.[clave];
  div.className = 'ed-popmat ed-popgrid';
  const bola = ([mid, n]) => `<button type="button" data-mid="${esc(mid)}" title="${esc(n)}" aria-label="${esc(n)}"><i class="ed-esfera" style="${esfera(mid)}"></i></button>`;
  const titulo = canto ? `Tapacanto ${NOMBRE_BORDE[clave.split('|canto:')[1]]}` : cara ? `Zócalo, ${z.nombres[cara]}` : zoc ? 'Color del pino del zócalo' : 'Material de la pieza';
  const soloPino = zoc && !cara, pinoSop = /^soporte_(atras|anclaje)$/.test(clave); // piezas de pino: también se pintan o tiñen
  const colores = soloPino ? BASICOS : enVenta().map((x) => [x.id, x.nombre]);
  div.innerHTML = `<p><span><b>${esc(titulo)}</b> · ${esc(m.nombre)}</span></p>
    ${!canto && admiteCholguan(m, clave) && listaCholguan.length ? `<small>Cholguán / Durolac · 3 mm</small><div class="ed-bolas">${listaCholguan.map((c) => bola([`durolac:${idCholguan(c.codigo)}`, nombreCholguan(c.codigo)])).join('')}</div><small>Melamina · 15 mm</small>` : ''}
    <div class="ed-bolas">${colores.map(bola).join('')}</div>
    ${soloPino || pinoSop ? `<small>Pinturas</small><div class="ed-bolas">${PINTURAS_TONOS.map(bola).join('')}</div><small>Tintes</small><div class="ed-bolas">${TINTES_TONOS.map(bola).join('')}</div>` : ''}
    ${zoc && !cara ? '<p class="ed-ayuda">El pino solo se pinta. Para forrar una cara, elígela en «Caras del zócalo».</p>' : ''}
    ${propio ? `<button type="button" data-mid="">${canto ? 'Quitar este tapacanto' : cara ? 'Quitar la placa (queda el pino)' : zoc ? 'Pino sin pintar' : 'Volver al material general'}</button>` : ''}
    <button type="button" data-cerrar>Cancelar</button>`;
  document.body.append(div); popMat = div;
  const r = div.getBoundingClientRect();
  div.style.left = `${Math.max(8, Math.min(ev.clientX - r.width - 12, innerWidth - r.width - 8))}px`;
  div.style.top = `${Math.max(8, Math.min(ev.clientY - 60, innerHeight - r.height - 8))}px`;
  div.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar]')) return cerrarPopMat();
    const b = e.target.closest('[data-mid]'); if (!b) return;
    cerrarPopMat();
    if (b.dataset.mid) aplicarMaterial({ m: m.id, k: clave }, b.dataset.mid);
    else if (zoc) quitarDelZocalo(m, cara || 'pino');
    else { cambiar(() => { delete m.materiales[clave]; }); aviso('Listo: la pieza vuelve a lo general. Ctrl+Z deshace.'); }
  });
}
function quitarDelZocalo(m, cara) {
  if (cara !== 'pino') return aplicarZocalo({ m: m.id }, '', cara);
  const d = zocaloDe(m).m; cambiar(() => { delete d.materiales.zocalo; }); aviso('Pino del zócalo sin pintar. Ctrl+Z deshace.');
}
$('#props').addEventListener('click', (e) => { // caras del zócalo
  const t = e.target.closest('[data-zocm], [data-zocq]'), m = t && sel?.m && modulo(sel.m); if (!m) return;
  const c = t.dataset.zocm ?? t.dataset.zocq;
  if (t.dataset.zocm != null) elegirMaterialPieza(e, m, c === 'pino' ? 'zocalo' : `zocalo|${c}`);
  else quitarDelZocalo(m, c);
});
$('#props').addEventListener('click', (e) => {
  const t = e.target.closest('[data-pzm], [data-pzc], [data-pzs]'); if (!t || !sel?.m) return;
  const m = modulo(sel.m); if (!m) return;
  if (t.dataset.pzm != null) return elegirMaterialPieza(e, m, t.dataset.pzm);
  if (t.dataset.pzc != null) return elegirMaterialPieza(e, m, t.dataset.pzc);
  const k = t.dataset.pzs, ref = /^div\|\d+$/.test(k) ? `cuerpo|dv${k.slice(4)}` : k, s = /^(cuerpo\||f\||placa\||zocalo(\||$)|soporte\|)/.test(ref) ? desdeRef(`${m.id}|${ref}`) : null; // tocar la fila: elige la pieza en el dibujo
  if (s && ['pieza', 'frente', 'repisa', 'zocalo', 'soporte', 'div', 'placa'].includes(s.tipo)) { sel = s; render(); }
});
$('#props').addEventListener('change', (e) => {
  const i = e.target.closest('[data-pzd]'); if (!i || !sel?.m) return;
  const m = modulo(sel.m), p = { k: i.dataset.pzk, nombre: '' }, v = parseFloat(i.value); if (!m || !isFinite(v)) return;
  escribirRecorte(m, i.dataset.pzk, `${i.dataset.pzd}:${ladosLibres(m, p)[i.dataset.pzd]}`, v, +i.dataset.antes);
});
function claveDeSel() {
  if (sel?.tipo === 'placa') return { m: sel.m, k: `placa|${sel.id}` };
  if (sel?.tipo === 'vano') return { vano: { i: sel.i, v: sel.v } };
  if (!sel?.m || !modulo(sel.m) || modulo(sel.m).artefacto) return null;
  const k = { frente: `f|${sel.col}|${sel.fila}`, cuerpo: 'cuerpo', pieza: `cuerpo|${sel.p}`, repisa: `f|${sel.col}|${sel.fila}|rep|${sel.i}`,
    zocalo: sel.cara ? `zocalo|${sel.cara}` : 'zocalo', cubierta: 'cubierta', modulo: 'frentes', soporte: 'soporte', div: sel.dir === 'h' ? `f|${sel.col}|${sel.fila}|div` : `div|${sel.col}`, divhoja: `f|${sel.col}|${sel.fila}|dh${sel.i}` }[sel.tipo];
  return k ? { m: sel.m, k } : null;
}
const NOMBRE_PIEZA = { izq: 'Costado izquierdo', der: 'Costado derecho', piso: 'Base', techo: 'Techo', fondo: 'Fondo', fondo_b: 'Trasera del lado 2', soporte: 'Soporte delantero' };
// Opciones de melamina para los selectores del panel (vacío = la opción por defecto)
const opcionesMelamina = (vacio) => ({ '': vacio, ...Object.fromEntries(enVenta().map((x) => [x.id, `${x.nombre}${x.linea ? ` · ${x.linea}` : ''}`])) });
// Techo y soporte delantero del mueble: se muestra al tocar el mueble o cualquiera de sus partes (sección, pieza, soporte)
function bloqueTechoSoportes(m) {
  const basal = (m.tipo || 'base') === 'base' || m.tipo === 'isla';
  const lleva = m.techo === 'si' || (m.techo !== 'no' && !basal);
  const sinSoporte = (m.quitar || []).includes('soporte');
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Techo y soportes · ${esc(m.nombre)}</p>
    <div class="ed-campos">
      ${opciones('techo', 'Techo de melamina', m.techo || '', { '': `Automático (${basal ? 'sin techo' : 'con techo'})`, si: 'Con techo', no: 'Sin techo' }, 'ancho2')}
      ${opciones('mat|cuerpo|techo', 'Color del techo', m.materiales?.['cuerpo|techo'] || '', opcionesMelamina('Como el cuerpo'), 'ancho2')}
      ${opciones('sin_soporte', 'Soporte delantero (barra de 10 cm)', sinSoporte ? 'si' : '', { '': 'Con soporte', si: 'Sin soporte' }, 'ancho2')}
      ${opciones('mat|soporte', 'Color del soporte', m.materiales?.soporte || '', opcionesMelamina('Como el cuerpo'), 'ancho2')}
    </div>${bloqueTrasera(m)}
    <p class="ed-ayuda">El techo es una placa de melamina arriba del mueble (ej. sobre el nicho del microondas o una torre).${lleva && m.cubierta ? ' <b>Este mueble lleva cubierta: el techo queda debajo de ella</b> (desmarca «Lleva cubierta» si quieres verlo).' : ''} Se guardan en este mueble y se cotizan en su melamina.</p></div>`;
}
// Trasera (dueño, 2026-11-28): cholguán 3 mm por detrás (tapa los cantos y el soporte de pino; solo colores de cholguán)
// o melamina 15 mm, también por detrás (cualquier color, va a la plancha de esa melamina; el interior pierde 1,5 cm)
function bloqueTrasera(m) {
  if (m.tipo === 'isla' || m.tipo === 'esquinero' || m.anexo) return '';
  // placa trasera fija (dueño, 2026-12-29): una melamina de 15 mm sobre los cantos de atrás, a ras con la trasera de los muebles vecinos;
  // sirve también cuando el fondo está quitado (ej. el mueble sobre la conservadora)
  const pa = (m.placas || []).find((p) => p.lado === 'atras');
  const placaAtras = `<div class="ed-botones" style="margin-top:6px">${pa ? `<button type="button" data-a="placa-atras-quitar">Quitar la placa trasera</button>` : `<button type="button" data-a="placa-atras">Agregar placa trasera fija de 15 mm</button>`}</div><p class="ed-ayuda">Placa trasera fija: una melamina de 15 mm por detrás, sobre los bordes, del piso a la cubierta y de costado a costado. Queda dentro de la medida del mueble (el cuerpo pierde 1,5 cm de fondo). Su color se cambia en «Materiales» o soltándolo sobre ella.</p>`;
  return placaAtras + `<div class="ed-campos">${opciones('trasera', 'Trasera', m.trasera === 'melamina' ? 'melamina' : '', { '': 'Cholguán 3 mm (por detrás)', melamina: 'Melamina 15 mm (por detrás)' }, 'ancho2')}</div>
    <p class="ed-ayuda">${m.trasera === 'melamina' ? 'Melamina: acepta cualquier color y se cotiza en la plancha de esa melamina. Va como un costado, sobre la base y por dentro de los costados: base, techo y costados llegan hasta el muro. No lleva tapacanto (suelta un material sobre un canto si alguno queda a la vista).' : 'Cholguán: se atornilla por detrás de los costados, desde abajo del cuerpo hasta arriba, y tapa el soporte de pino. Solo acepta colores que existen en cholguán (blanco, carvalo, cerezo, nogal amazónico…).'} En 3D, los números sobre la trasera son sus medidas: tócalos para dejar espacio por un lado.</p>`;
}
// Repisas de cada sección del mueble (sin cajones), con − y + (también se cambian tocando la sección)
function bloqueRepisas(m) {
  const cs = celdas(m).filter((c) => c.tipo !== 'cajon');
  if (!cs.length) return '<p class="ed-ayuda" style="margin-top:10px">Este mueble solo tiene cajones: no lleva repisas.</p>';
  const nom = { puerta: 'Puerta', puerta_doble: 'Puertas', panel: 'Panel', abierto: 'Abierta' };
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Repisas</p>
    ${cs.map((c) => { const r = esquineroDelRincon(modelo, m, c.col, c.fila); return `<div class="ed-repisas"><span>${r ? 'Rincón (trapecio)' : nom[c.tipo] || 'Sección'} · c${c.col + 1}·f${cortoFila(c.fila)}</span><button data-a="rep-@${c.col}@${c.fila}" title="Quitar una repisa">−</button><b>${r ? repisasTrap(r) : c.repisas}</b><button data-a="rep+@${c.col}@${c.fila}" title="Agregar una repisa">+</button></div>`; }).join('')}
    <p class="ed-ayuda">Detrás de puertas se ven punteadas con Capas → Repisas.</p></div>`;
}
function nombreClave(k) {
  if (k === 'frentes') return 'todos los frentes del mueble';
  if (k === 'cuerpo') return 'todo el cuerpo';
  if (k === 'zocalo') return 'el zócalo'; if (k === 'cubierta') return 'la cubierta';
  if (/^zocalo\|[a-z]+$/.test(k)) { const c = k.slice(7), m = modulo(sel?.m), n = (m ? zocaloDe(m).nombres : NOMBRES_ZOCALO.recto)[c] || c; return `${conArticulo(n)} del zócalo`; }
  if (k === 'soporte') return 'el soporte delantero';
  if (k === 'cuerpo|fondo_b') return 'la trasera del lado 2'; // esquinero
  if (k === 'soporte_atras') return 'el soporte trasero'; if (k === 'soporte_anclaje') return 'el soporte de anclaje';
  if (k === 'esq|bandeja') return 'las bandejas de la puerta giratoria';
  if (/^f\|\d+\|\d+\|caja$/.test(k)) return 'la caja del cajón'; if (/^f\|\d+\|\d+\|fondo$/.test(k)) return 'el fondo del cajón';
  if (k.endsWith('|canto')) return `el canto de ${nombreClave(k.slice(0, -6))}`;
  if (/^div\|\d+$/.test(k)) return leerDivision(+k.slice(4)) ? 'la división vertical corta' : `la división vertical ${+k.slice(4) + 1}`;
  if (/\|dh\d+$/.test(k)) return 'la división entre puertas';
  if (k === 'esq|repisa') return 'las repisas del esquinero'; if (k === 'esq|div') return 'las divisiones del esquinero';
  const p = k.split('|');
  if (k.includes('|canto:')) { const [base, lado] = k.split('|canto:'); return `el canto ${NOMBRE_CANTO[lado] || lado} de ${nombreClave(claveDePieza(base))}`; }
  if (p[0] === 'placa') return 'la placa agregada';
  if (p[0] === 'cuerpo') return (NOMBRE_PIEZA[p[1]] || p[1]).toLowerCase();
  if (p[0] === 'f') return p[3] === 'rep' ? `la repisa ${+p[4] + 1} (c${+p[1] + 1}·f${cortoFila(+p[2])})` : p[3] === 'div' ? 'las divisiones de la sección' : `el frente c${+p[1] + 1}·f${cortoFila(+p[2])}`;
  return k;
}
// Registro guardado de una ventana o puerta (para leer o cambiar su material)
const vanoRaw = (d, { i, v }) => (d.espacio ? metaMuro(d.espacio, i) : {}).vanos?.find((x) => x.id === v);
// ----- productos (dueño, 2026-11-28): como en la tienda, primero el producto y después sus colores. Un color arrastrado
// desde Cholguán / Durolac llega como «durolac:<id>»; desde melamina o colores, como su id de siempre.
let listaCholguan = []; // cholguanes de la configuración de precios: [{ codigo, formato }]
const idCholguan = (codigo) => (codigo === 'blanco' ? BLANCA : codigo);
const esTrasera = (k) => k === 'cuerpo|fondo' || k === 'cuerpo|fondo_b';
// ¿Esta pieza puede ser de cholguán de 3 mm? Traseras (no la de la isla ni las secciones), fondos de cajón y las caras del zócalo
const admiteCholguan = (m, k) => (esTrasera(k) && !m.anexo && m.tipo !== 'isla') || /^f\|\d+\|\d+\|fondo$/.test(k) || /^zocalo\|[a-z]+$/.test(k);
function aplicarCholguan(dest, mid) {
  const m = !dest.vano && modulo(dest.m);
  if (!m || !admiteCholguan(m, dest.k)) { aviso('El Durolac / cholguán es de 3 mm: va en las traseras, los fondos de cajón y las caras del zócalo. Para esta pieza elige una melamina.'); return; }
  const fondoCj = !esTrasera(dest.k) ? dest.k.slice(0, -6) : null;
  cambiar(() => {
    m.materiales = { ...(m.materiales || {}), [dest.k]: mid };
    if (fondoCj) { m.fondos_melamina = (m.fondos_melamina || []).filter((x) => x !== fondoCj); if (!m.fondos_melamina.length) delete m.fondos_melamina; }
    else if (m.tipo === 'esquinero') delete m[dest.k === 'cuerpo|fondo_b' ? 'trasera_b' : 'trasera_a'];
    else delete m.trasera;
  });
  aviso(`Durolac ${nombreMaterial(mid)} de 3 mm en ${fondoCj ? 'el fondo del cajón' : 'la trasera'} de «${m.nombre}». Ctrl+Z deshace.`);
  if (!$('#tab-mat').hidden) pintarMateriales();
}
// Medidas de un color (dueño, 2027-01-02): al aplicar una melamina se muestran las planchas y los tapacantos que vende Imperial
const espesoresCanto = (color) => (catImperial && cfgTapa ? cantosDe(catImperial, cfgTapa, color).filter((c) => c.hay).map((c) => c.mm) : null);
const nuevoCanto = () => completarCantos(modelo, catImperial, cfgTapa); // proyecto nuevo: cada color con un tapacanto que existe
const medidasVistas = new Set(); // colores ya preguntados en esta sesión
async function pedirMedidas(mat, { m = null, canto = null } = {}) {
  if (!catImperial || !cfgTapa) return;
  const u = coloresUsados(modelo), ids = m ? [m.id] : [...(u.get(mat)?.muebles || [])];
  const espesores = Object.fromEntries([...u].map(([c, x]) => [c, [...x.espesores].sort((a, b) => a - b)]));
  if (m) espesores[mat] = [+m.tablero || ESPESOR_ESTANDAR];
  const r = await elegirMedidas({ modelo, cat: catImperial, cfg: cfgTapa, mats: [mat], espesores, soloCanto: !!canto, nombre: nombreMaterial, donde: m ? `«${m.nombre}»` : '' });
  if (!r) return;
  cambiar(() => {
    if (canto && r.canto) { const x = modulo(m.id); if (x) x.cantos = { ...(x.cantos || {}), [canto]: r.canto }; }
    if (!canto || !conReglaNueva(modelo, cfgTapa, mat)) aplicarMedida(modelo, catImperial, cfgTapa, { ...r, canto: canto && coloresUsados(modelo).get(mat)?.espesores.size ? 0 : r.canto, ids });
    nuevoCanto();
  });
  aviso(`${nombreMaterial(mat)}: ${[r.plancha && `plancha de ${r.plancha.espesor} mm`, r.canto && `tapacanto de ${textoMm(r.canto)} mm`].filter(Boolean).join(' y ')}. El corte ya lo descuenta. Ctrl+Z deshace.`);
  if (!$('#tab-mat').hidden) pintarMateriales();
}
// Se pregunta la primera vez que el color entra al proyecto; después se cambia con «Medidas» en «Materiales usados»
function trasColor(antes, mid, o) {
  const mat = String(mid || '').replace(/^liston:/, ''); if (!mat || /^(color|durolac):/.test(mat)) return;
  const u = coloresUsados(modelo); if (!u.has(mat)) return;
  const k = `${proyActual?.id || ''}|${mat}`, preguntar = (o?.canto ? !antes.has(mat) : !antes.get(mat)?.espesores.size) || (!modelo.canto_de?.[mat] && !medidasVistas.has(k));
  medidasVistas.add(k); if (nuevoCanto()) { guardar(); render(); }
  if (preguntar) pedirMedidas(mat, o);
}
function aplicarMaterial(dest, mid) {
  const antes = coloresUsados(modelo), m = !dest.vano && modulo(dest.m);
  ponerMaterial(dest, mid);
  if (m && dest.k !== 'cubierta') trasColor(antes, mid, { m: modulo(dest.m), canto: dest.k?.includes('|canto:') ? dest.k : null });
}
function ponerMaterial(dest, mid) {
  const zoc = !dest.vano && /^zocalo(?:\|(frente|frenteb|izq|der|atras|atrasb|a|b))?$/.exec(dest.k || ''); // zócalo: placa por cara
  if (zoc) { aplicarZocalo(dest, mid, dest.lado || zoc[1]); return; }
  if (mid.startsWith('durolac:')) { aplicarCholguan(dest, mid.slice(8)); return; }
  if (dest.vano) {
    const r = vanoRaw(modelo, dest.vano); if (!r) return;
    cambiar((d) => { vanoRaw(d, dest.vano).material = mid; });
    aviso(`${nombreMaterial(mid)} aplicado en ${(VANOS[r.tipo]?.puerta ? 'la puerta' : 'el marco de la ventana')}. Ctrl+Z deshace.`);
    if (!$('#tab-mat').hidden) pintarMateriales();
    return;
  }
  const m = modulo(dest.m); if (!m) return;
  if (/color:/.test(mid) && dest.k !== 'cubierta' && !/^soporte_(atras|anclaje)$/.test(dest.k)) { aviso('Las pinturas y tintes van en la madera (zócalo y soportes de pino, puertas y ventanas). Esta pieza se corta en tablero: elige una melamina.'); return; }
  if (dest.k.includes('|canto:')) { // tapacanto en un borde (dueño, 2026-11-28)
    const color = mid.replace(/^liston:/, ''), lado = dest.k.split('|canto:')[1];
    cambiar(() => { m.materiales = { ...(m.materiales || {}), [dest.k]: color }; });
    aviso(`Tapacanto ${nombreMaterial(color)} en el canto ${NOMBRE_CANTO[lado] || lado} de «${m.nombre}». Ctrl+Z deshace.`);
    if (!$('#tab-mat').hidden) pintarMateriales();
    return;
  }
  // Una melamina o un color sobre una trasera de cholguán o un fondo de cajón: la pieza pasa a melamina 15 mm (dueño,
  // 2026-11-28: manda el producto elegido; para volver al cholguán se arrastra desde Cholguán / Durolac)
  const aMel = esTrasera(dest.k) && !m.anexo && !traseraMelaminaEn(m, dest.k);
  const fondoCj = /^f\|\d+\|\d+\|fondo$/.test(dest.k) ? dest.k.slice(0, -6) : null; // fondo del cajón
  cambiar(() => {
    m.materiales = { ...(m.materiales || {}), [dest.k]: mid };
    if (fondoCj) m.fondos_melamina = [...(m.fondos_melamina || []).filter((x) => x !== fondoCj), fondoCj];
    if (aMel) { if (m.tipo === 'esquinero') m[dest.k === 'cuerpo|fondo_b' ? 'trasera_b' : 'trasera_a'] = 'melamina'; else m.trasera = 'melamina'; }
  });
  if (fondoCj) { aviso(`Fondo del cajón en melamina ${nombreMaterial(mid)} de 15 mm (atornillado bajo la caja). Ctrl+Z deshace.`); if (!$('#tab-mat').hidden) pintarMateriales(); return; }
  if (aMel) { aviso(`La trasera de «${m.nombre}» pasa a melamina 15 mm ${nombreMaterial(mid)} (se cotiza en esa plancha). Ctrl+Z deshace.`); if (!$('#tab-mat').hidden) pintarMateriales(); return; }
  aviso(`${nombreMaterial(mid)} aplicado en ${nombreClave(dest.k)} de «${m.nombre}». Ctrl+Z deshace.`);
  if (!$('#tab-mat').hidden) pintarMateriales();
}
function pintarMateriales() {
  const usados = new Map();
  for (const m of modelo.modulos) for (const mid of Object.values(m.materiales || {})) usados.set(mid, (usados.get(mid) || 0) + 1);
  for (const w of [...(modelo.espacio?.muros || []), ...(modelo.espacio?.tramos || [])]) for (const v of w?.vanos || []) if (v.material) usados.set(v.material, (usados.get(v.material) || 0) + 1);
  const q = ($('#mat-buscar')?.value || '').toLowerCase();
  const tarjeta = (mid, nombre, linea = '') => { const raz = /^(durolac|liston|color):/.test(mid) ? [] : razonesBloqueo(mid); return raz.length ? `<div class="ed-mat ed-mat-off" data-bloq="${esc(raz.join(' '))}" data-mat="${esc(mid)}" tabindex="0"><i class="ed-esfera" style="${esfera(mid)}"></i><span>${esc(nombre)}${linea ? `<br><small>${esc(linea)}</small>` : ''}</span><em class="ed-mat-razon" role="tooltip"><b>No disponible</b> ${esc(raz.join(' '))}</em></div>` : `<div class="ed-mat" data-mat="${esc(mid)}" title="Arrastra sobre una pieza, o haz clic para aplicarlo a la pieza seleccionada"><i class="ed-esfera" style="${esfera(mid)}"></i><span>${esc(nombre)}${linea ? `<br><small>${esc(linea)}</small>` : ''}</span></div>`; };
  const grupoMel = (x) => `${x.marca || 'Masisa'} · ${x.linea || 'Melaminas'}`;
  const medidas = (mid) => (catImperial && cfgTapa && seVende(String(mid || '').replace(/^liston:/, '')).length ? `<button data-medidas="${esc(String(mid).replace(/^liston:/, ''))}" title="Plancha y tapacanto de este color">Medidas</button>` : '');
  const venta = enVenta(), lineas = [...new Set(venta.map(grupoMel))];
  const filtra = (n) => !q || n.toLowerCase().includes(q);
  $('#materiales').innerHTML = `
    <p class="ed-mat-ayuda"><b>Arrastra</b> un material y suéltalo en lo que quieras cambiar: sobre una <b>cara</b> cambia esa pieza; sobre un <b>canto</b> (se marca en rojo) pone ese tapacanto; sobre una cara del <b>zócalo</b> le pone una placa (melamina de 15 mm o cholguán de 3 mm) solo en esa cara. Con una pieza seleccionada también puedes hacer <b>clic</b> en el material. Lo general (melamina de frentes y colores) está en el panel izquierdo.</p>
    <div class="ed-mat-grupo">Materiales usados</div>
    <div class="ed-mat-usados">
      <div class="ed-mat-usado"><i class="ed-esfera" style="${esfera(modelo.frente || 'color:#cfc6b8')}"></i><span>${esc(nombreMaterial(modelo.frente) || 'Sin elegir')}<small>Melamina general de frentes</small></span>${medidas(modelo.frente)}</div>
      ${[...usados].map(([mid, n]) => `<div class="ed-mat-usado"><i class="ed-esfera" style="${esfera(mid)}"></i><span>${esc(nombreMaterial(mid))}<small>${n} pieza${n > 1 ? 's' : ''} con este material</small></span>${medidas(mid)}<button data-quitar-mat="${esc(mid)}" title="Volver al material general en esas piezas">Quitar</button></div>`).join('')}
    </div>
    <p class="ed-mat-ayuda" style="margin:12px 0 6px"><b>1. Elige el producto</b> · 2. Elige su color</p>
    <div class="ed-productos" role="tablist">${[['melamina', 'Melamina', '15 y 18 mm'], ['durolac', 'Cholguán / Durolac', '3 mm'], ['colores', 'Pinturas y tintes', 'zócalo y detalles'], ['muros', 'Muros y suelo', 'la habitación'], ['cubiertas', 'Cubiertas', 'material de la cubierta']]
      .map(([id, n, d]) => `<button type="button" data-producto="${id}" aria-pressed="${matProducto === id}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    ${matProducto === 'melamina' ? `<input type="search" id="mat-buscar" class="ed-mat-buscar" placeholder="Buscar color de melamina…" value="${esc(q)}">
    <label class="ed-check ed-mat-liston"><input type="checkbox" id="mat-liston"${matListon ? ' checked' : ''}> Aplicar como <b>listones</b> (panel ranurado, ej. el lado de las sillas de una isla)</label>
    ${lineas.map((l) => { const xs = venta.filter((x) => grupoMel(x) === l && filtra(x.nombre)); return xs.length ? `<div class="ed-mat-grupo">${esc(l)}</div><div class="ed-mat-grid">${xs.map((x) => tarjeta(x.id, x.nombre)).join('')}</div>` : ''; }).join('')}` : ''}
    ${matProducto === 'durolac' ? `<p class="ed-mat-ayuda">Plancha de <b>3 mm</b> para <b>traseras</b> y <b>fondos de cajón</b>. Estos son los colores cargados en la configuración de precios.</p>
    ${listaCholguan.length ? `<div class="ed-mat-grid">${listaCholguan.map((c) => tarjeta(`durolac:${idCholguan(c.codigo)}`, nombreCholguan(c.codigo), formatoCholguan(c.formato))).join('')}</div>`
      : `<p class="ed-mat-ayuda">${tokenGitHub() ? 'Cargando los colores de Durolac…' : 'Entra con GitHub para ver los colores de Durolac de la configuración de precios.'}</p>`}` : ''}
    ${matProducto === 'cubiertas' ? fichasCubiertas() : ''}
    ${matProducto === 'colores' ? `<p class="ed-mat-ayuda">Sobre las piezas de <b>pino</b> (zócalo y soportes traseros) la pintura o el tinte <b>se cobran</b>, por envases enteros. En puertas y ventanas son de referencia, igual que «Madera natural» y «Madera oscura». Los tableros se eligen en <b>Melamina</b>.</p>
    <div class="ed-mat-grid">${BASICOS.map(([mid, n]) => tarjeta(mid, n)).join('')}</div>
    <div class="ed-mat-grupo">Pinturas · acrílica</div>
    <div class="ed-mat-grid">${PINTURAS_TONOS.filter(([, n]) => filtra(n)).map(([mid, n]) => tarjeta(mid, n)).join('')}</div>
    <div class="ed-mat-grupo">Tintes</div>
    <div class="ed-mat-grid">${TINTES_TONOS.filter(([, n]) => filtra(n)).map(([mid, n]) => tarjeta(mid, n)).join('')}</div>
    <label class="ed-mat-color">Color específico <input type="color" id="mat-color" value="#b4322e"> <span class="ed-mat" data-mat="color:#b4322e" id="mat-color-muestra" style="padding:4px 8px"><i class="ed-esfera" style="width:26px;height:26px;${esfera('color:#b4322e')}"></i></span></label>` : ''}`;
  const acab = $('#mat-acab'); if (acab) { acab.hidden = matProducto !== 'muros'; if (!acab.hidden) pintarAcabTab(); }
}
let matListon = false, matProducto = 'melamina';
// Producto «Cubiertas» de Materiales (dueño, 2026-12-03): los materiales de cubierta de la Configuración de precios con su ficha
// y sus reglas físicas. El cliente elige el material en su portal; aquí se ve cuáles hay y qué exige cada uno (sin costos).
// mismo id que arma el Worker con el nombre de la cubierta
const slugCub = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Material de cubierta (dueño, 2026-12-03): sin nada elegido, la cubierta cambia en TODO el modelo (cubierta_inicial; borra
// las de cada mueble); con un mueble o su cubierta elegida, o arrastrada sobre una cubierta, solo en ese mueble
// (m.cubierta_mat). El cliente puede cambiar cualquiera en su portal. Cada cubierta se cotiza con su material.
function aplicarCubiertaMat(id, idMueble = null) {
  const c = catalogoCub.find((x) => slugCub(x.nombre) === id), nom = c?.nombre || id, m = idMueble ? modulo(idMueble) : null;
  if (m) {
    if (!m.cubierta || m.artefacto) { aviso(`«${m.nombre}» no tiene cubierta. Márcala en el panel del mueble («Lleva cubierta»).`); return; }
    const quitar = m.cubierta_mat === id;
    cambiar(() => { if (quitar) delete modulo(idMueble).cubierta_mat; else modulo(idMueble).cubierta_mat = id; });
    aviso(quitar ? `«${m.nombre}» vuelve a la cubierta general.` : `Cubierta ${nom} en «${m.nombre}». Se cotiza con su material. Ctrl+Z deshace.`);
  } else {
    const quitar = modelo.cubierta_inicial === id && !modelo.modulos.some((x) => x.cubierta_mat);
    cambiar((d) => { if (quitar) delete d.cubierta_inicial; else d.cubierta_inicial = id; for (const x of d.modulos) delete x.cubierta_mat; });
    aviso(quitar ? 'Cubierta general quitada: el portal parte con la primera disponible.' : `Cubierta ${nom} en todo el modelo. Al publicar, el portal parte con ella y su precio. Ctrl+Z deshace.`);
  }
  pintarMateriales();
}
let sinClicCub = false; // tras arrastrar una cubierta no se debe contar también como clic
$('#materiales').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cub]'); if (!b) return;
  if (sinClicCub) { sinClicCub = false; return; }
  const m = sel?.m && modulo(sel.m) && !modulo(sel.m).artefacto ? sel.m : null;
  aplicarCubiertaMat(b.dataset.cub, m);
});
// arrastrar una cubierta sobre la cubierta de un mueble (3D o Frente)
$('#materiales').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-cub]'); if (!b || e.button > 0) return;
  const x0 = e.clientX, y0 = e.clientY, id = b.dataset.cub, color = b.querySelector('i')?.style.background || '#cfc9bc';
  let fantasma = null;
  const mueble = (ev) => { const r = st.bajo(ev.clientX, ev.clientY)?.closest?.('[data-ref]'); const k = r && lienzo.contains(r) ? r.dataset.ref.split('|') : null; return k && k[1] === 'cubierta' ? k[0] : null; };
  const mover = (ev) => {
    if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 5) { fantasma = document.createElement('div'); fantasma.className = 'ed-fantasma-mat ed-esfera'; fantasma.style.background = color; document.body.append(fantasma); }
    if (!fantasma) return;
    fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px';
    const mid = mueble(ev); estadoEl.textContent = mid ? `Soltar: cubierta de «${modulo(mid)?.nombre}»` : 'Suelta la cubierta sobre la cubierta de un mueble';
  };
  const soltar = (ev) => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
    if (!fantasma) return; // fue un clic: lo maneja el de arriba
    fantasma.remove(); sinClicCub = true; setTimeout(() => { sinClicCub = false; }, 0);
    const mid = mueble(ev); if (mid) aplicarCubiertaMat(id, mid); else aviso('Suelta la cubierta sobre la cubierta de un mueble.');
  };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
});
const cubAbiertos = new Set(); // materiales de cubierta desplegados
let cubQ = '', cubMatF = '';
$('#materiales').addEventListener('input', (e) => {
  if (e.target.id !== 'cub-buscar') return;
  cubQ = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; pintarMateriales(); const i = $('#cub-buscar'); i.focus(); i.setSelectionRange(pos, pos);
});
$('#materiales').addEventListener('toggle', (e) => { const g = e.target?.dataset?.g; if (e.target?.classList?.contains('ed-cub-grupo') && g !== undefined) e.target.open ? cubAbiertos.add(g) : cubAbiertos.delete(g); }, true);
$('#materiales').addEventListener('change', (e) => { if (e.target.id === 'cub-mat') { cubMatF = e.target.value; pintarMateriales(); } });
function fichasCubiertas() {
  if (!catalogoCub.length) return `<p class="ed-mat-ayuda">${tokenGitHub() ? 'Cargando las cubiertas…' : 'Entra con GitHub para ver las cubiertas de la configuración de precios.'}</p>`;
  const NIVEL = { baja: 'baja', media: 'media', alta: 'alta' };
  const mSel = sel?.m && modulo(sel.m) && !modulo(sel.m).artefacto ? modulo(sel.m) : null, activa = mSel?.cubierta_mat || modelo.cubierta_inicial;
  // hay más de 100 colores (laminados Arredondo): se filtran por material y por texto (nombre, código o terminación)
  const lista = catalogoCub.filter((c) => (!cubMatF || c.material === cubMatF) && (!cubQ || `${c.nombre} ${c.codigo || ''} ${c.terminacion || ''}`.toLowerCase().includes(cubQ)));
  const filtros = `<div class="ed-cub-filtros"><input type="search" id="cub-buscar" placeholder="Buscar color, código o terminación…" value="${esc(cubQ)}">
    <select id="cub-mat"><option value="">Todos los materiales</option>${materialesCub.filter((x) => catalogoCub.some((c) => c.material === x.id)).map((x) => `<option value="${esc(x.id)}"${x.id === cubMatF ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
    <small>${lista.length} de ${catalogoCub.length} colores</small></div>`;
  return `<p class="ed-mat-ayuda">Así ve el cliente las cubiertas en su portal: cada color con su material. <b>Sin nada elegido, toca una</b> y cambia la cubierta de <b>todo el modelo</b>; con un mueble o su cubierta elegida, solo la de <b>«${esc(mSel?.nombre || 'ese mueble')}»</b>. También puedes <b>arrastrarla</b> sobre la cubierta de un mueble (ej. postformado en una y granito en las otras). Cada cubierta se cotiza con su material; al publicar, el portal parte con esas cubiertas (el cliente puede cambiarlas). Para ver cuáles sirven con una cubierta en particular, tócala en el dibujo.</p>
  ${favoritasCliente(activa)}${filtros}<div class="ed-cub-portal">${[...new Set(lista.map((c) => c.material || ''))].map((g) => {
    // como las melaminas: cada color en una esfera y, al comienzo de cada material, lo que comparten sus colores
    const mt = materialesCub.find((x) => x.id === g), cs = lista.filter((c) => (c.material || '') === g);
    const nivel = mt && (mt.resiste_calor || mt.resiste_manchas) ? [mt.resiste_calor && 'Calor: ' + (NIVEL[mt.resiste_calor] || mt.resiste_calor), mt.resiste_manchas && 'Manchas: ' + (NIVEL[mt.resiste_manchas] || mt.resiste_manchas)].filter(Boolean).join(' · ') : '';
    const abre = cubAbiertos.has(g) || cubQ || cubMatF || cs.some((c) => slugCub(c.nombre) === activa) ? ' open' : '';
    return `<details class="ed-cub-grupo" data-g="${esc(g)}"${abre}><summary><h4>${esc(mt?.nombre || g || 'Otras')}</h4>${mt?.fabricante ? `<em class="ed-cub-fab">${esc(mt.fabricante)}</em>` : ''}<small>${cs.length} colores</small></summary>${nivel ? `<p>${esc(nivel)}</p>` : ''}${mt?.caracteristicas ? `<p class="ed-cub-carac">${esc(mt.caracteristicas)}</p>` : ''}
      <div class="ed-mat-grid">${cs.map((c) => { const id = slugCub(c.nombre), det = [c.codigo, c.terminacion, c.formato, c.descripcion].filter(Boolean).join(' · ');
        const off = c.sin_stock === true;
        return `<button type="button" class="ed-mat ed-cub-esfera${off ? ' ed-cub-off' : ''}" data-cub="${esc(id)}" aria-pressed="${activa === id}" title="${esc(c.nombre)}${det ? ' · ' + esc(det) : ''}${off ? ' · SIN STOCK: el cliente no la puede elegir' : ''}. Toca para elegirla (todo el modelo o el mueble elegido) o arrástrala sobre una cubierta"><i class="ed-esfera" style="background:${esc(fondoCub(c, 'cover'))}"></i><span>${esc(c.nombre)}</span></button>`; }).join('')}</div></details>`; }).join('')}</div>`;
}
// Las cubiertas que el cliente dejó en «Cubiertas a cotizar»: tocarlas las prueba en el modelo, como cualquier color
function favoritasCliente(activa) {
  const cs = (proyActual?.cliente?.cotizar || []).map((id) => catalogoCub.find((c) => slugCub(c.nombre) === id)).filter(Boolean);
  if (!cs.length) return '';
  return `<h4>Quiere cotizar el cliente</h4><div class="ed-mat-grid">${cs.map((c) => `<button type="button" class="ed-mat ed-cub-esfera" data-cub="${esc(slugCub(c.nombre))}" aria-pressed="${activa === slugCub(c.nombre)}" title="${esc(c.nombre)}"><i class="ed-esfera" style="background:${esc(fondoCub(c, 'cover'))}"></i><span>${esc(c.nombre)}</span></button>`).join('')}</div>`;
}
const nombreCholguan = (c) => { const n = MEL.find((x) => x.id === idCholguan(c))?.nombre || c.replace(/-/g, ' '), fin = /(natural-matt|ultra-mate|alto-brillo|soft)$/.exec(c)?.[1]; return c === 'blanco' ? 'Blanco' : fin ? `${n} ${fin.replace(/-/g, ' ')}` : n; };
const formatoCholguan = (f) => { const [a, b] = String(f || '').split('x').map(Number); return a && b ? `${(a / 1000).toFixed(2).replace('.', ',')} × ${(b / 1000).toFixed(2).replace('.', ',')} m` : ''; };
$('#materiales').addEventListener('click', (e) => { const p = e.target.closest('[data-producto]'); if (p) { matProducto = p.dataset.producto; pintarMateriales(); } });
$('#materiales').addEventListener('change', (e) => { if (e.target.id === 'mat-liston') matListon = e.target.checked; });
$('#materiales').addEventListener('input', (e) => {
  if (e.target.id === 'mat-buscar') { const pos = e.target.selectionStart; pintarMateriales(); const i = $('#mat-buscar'); i.focus(); i.setSelectionRange(pos, pos); }
  if (e.target.id === 'mat-color') { const m = $('#mat-color-muestra'); m.dataset.mat = `color:${e.target.value}`; m.querySelector('i').style.cssText = `width:26px;height:26px;${esfera(m.dataset.mat)}`; }
});
$('#materiales').addEventListener('click', (e) => {
  const md = e.target.closest('[data-medidas]')?.dataset.medidas; if (md) { pedirMedidas(md); return; }
  const q = e.target.closest('[data-quitar-mat]')?.dataset.quitarMat;
  if (q) {
    cambiar(() => {
      modelo.modulos.forEach((m) => { for (const [k, v] of Object.entries(m.materiales || {})) if (v === q) delete m.materiales[k]; });
      for (const w of [...(modelo.espacio?.muros || []), ...(modelo.espacio?.tramos || [])]) for (const v of w?.vanos || []) if (v.material === q) delete v.material;
    });
    pintarMateriales();
  }
});
// Arrastrar una esfera: al soltar sobre una pieza se le aplica; un clic la aplica a la pieza seleccionada
$('#materiales').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-mat]'); if (!b) return;
  e.preventDefault();
  if (b.dataset.bloq) { aviso(`Esta melamina no se puede usar: ${b.dataset.bloq}`); return; }
  const mid = (matListon && !/^(liston|durolac):/.test(b.dataset.mat) ? 'liston:' : '') + b.dataset.mat, x0 = e.clientX, y0 = e.clientY;
  let marcado = null;
  const marcar = (c) => { // resalta el canto donde caerá el tapacanto
    if (marcado) { marcado.style.boxShadow = ''; marcado = null; }
    if (!c) return;
    const lado = c.borde == null ? '0 0 0 .5em' : ['.8em 0 0 0', '-.8em 0 0 0', '0 .8em 0 0', '0 -.8em 0 0'][c.borde];
    c.el.style.boxShadow = `inset ${lado} #e0524d`; marcado = c.el;
  };
  let fantasma = null;
  const destino = (ev) => {
    const bajo = st.bajo(ev.clientX, ev.clientY);
    const celda = bajo?.closest?.('[data-tipo="celda"]'), zoc = bajo?.closest?.('[data-tipo="zocalo"]'), cara = bajo?.closest?.('[data-ref]');
    if (celda) return { m: celda.dataset.m, k: `f|${celda.dataset.col}|${celda.dataset.fila}` };
    if (zoc) return { m: zoc.dataset.m, k: 'zocalo' };
    const vano = bajo?.closest?.('[data-tipo="vano"]'); // en Frente o en Planta
    if (vano?.dataset.v) return { vano: { i: +vano.dataset.i, v: vano.dataset.v } };
    if (cara && lienzo.contains(cara)) {
      const d = claveDeRef(cara.dataset.ref);
      if (!d?.k) return d;
      if (d.k === 'zocalo' || d.k.startsWith('zocalo|')) return { m: d.m, k: 'zocalo', lado: caraZocalo(ev, cara.dataset.ref) };
      if (mid.startsWith('durolac:')) return d; // el cholguán no lleva tapacanto ni placas: va directo a la pieza
      const c = cantoBajo(ev, cara.dataset.ref, d); // sobre un canto: tapacanto de ese borde
      if (c) return { m: d.m, k: `${c.k}|canto:${c.lado}`, canto: c };
      const placa = ladoPlaca(ev, cara.dataset.ref); // cara de afuera: se pregunta color o placa
      return placa ? { ...d, placa } : d;
    }
    return null;
  };
  const mover = (ev) => {
    if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 5) { fantasma = document.createElement('div'); fantasma.className = 'ed-fantasma-mat ed-esfera'; fantasma.style.cssText += esfera(mid); document.body.append(fantasma); }
    if (!fantasma) return;
    fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px';
    const d = destino(ev);
    marcar(d?.canto);
    estadoEl.textContent = d?.vano ? 'Soltar en esta puerta o ventana' : d?.canto ? `Soltar: tapacanto en el canto ${NOMBRE_CANTO[d.canto.lado]} de «${modulo(d.m).nombre}»` : d?.k === 'zocalo' ? (mid.startsWith('color:') ? 'Soltar: pintar el pino del zócalo' : `Soltar: placa de ${mid.startsWith('durolac:') ? 3 : 15} mm en ${conArticulo(zocaloDe(modulo(d.m)).nombres[d.lado || 'frente'])} del zócalo`) : d ? `Soltar en ${nombreClave(d.k)} de «${modulo(d.m).nombre}»` : 'Suelta el material sobre una pieza, un canto, una puerta o una ventana';
  };
  const soltar = (ev) => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
    if (!fantasma) { // fue un clic
      const d = claveDeSel();
      if (d) aplicarMaterial(d, mid); else aviso('Selecciona una pieza (puerta, costado, base, repisa…) o arrastra el material sobre ella.');
      return;
    }
    const d = destino(ev); marcar(null);
    fantasma.remove();
    if (d?.placa) preguntarPlaca(ev, d, mid); else if (d) aplicarMaterial(d, mid); else aviso('Suelta el material sobre una pieza del mueble.');
  };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
});
// ----- luces LED: se agregan según lo que está seleccionado (como en las apps de diseño: clic en la pieza → «+ Luz»)
//  · repisa  → luz bajo esa repisa (ilumina el espacio de abajo)
//  · sección → una luz en cada espacio entre repisas
//  · cubierta → bajo el vuelo (ej. lado de las sillas de una isla)
//  · mueble  → bajo el mueble, sobre él, detrás (halo) o a los costados
let tonoLuz = 'calida';
const LADOS_MUEBLE = { abajo: 'Bajo el mueble', arriba: 'Sobre el mueble', atras: 'Detrás (halo en el muro)', izq: 'Costado izq.', der: 'Costado der.' };
const LADOS_CUB = { atras: 'atrás', frente: 'frente', izq: 'izquierda', der: 'derecha' };
function lucesDeSel(m) {
  const sec = (sel.tipo === 'frente' || sel.tipo === 'repisa') ? `f|${sel.col}|${sel.fila}` : null;
  if (sel.tipo === 'repisa') return (m.luces || []).filter((L) => L.en === sec && +L.esp === sel.i);
  if (sec) return (m.luces || []).filter((L) => L.en === sec);
  if (sel.tipo === 'cubierta') return (m.luces || []).filter((L) => L.en === 'cubierta');
  return (m.luces || []).filter((L) => L.en === 'modulo' || String(L.en).startsWith('p:')); // el mueble completo y sus placas
}
const nombrePlacaLuz = (sub) => (/^cuerpo\|izq/.test(sub) ? 'Costado izquierdo' : /^cuerpo\|der/.test(sub) ? 'Costado derecho' : /^cuerpo\|piso/.test(sub) ? 'Base' : /^cuerpo\|techo/.test(sub) ? 'Techo' : /^cuerpo\|fondo/.test(sub) ? 'Trasera'
  : /^cuerpo\|dv|\|div$|\|dh\d+$|^esq\|div/.test(sub) ? 'División' : /\|rep\|/.test(sub) || sub === 'esq|int' ? 'Repisa' : /^placa\|/.test(sub) ? 'Placa agregada' : /^soporte/.test(sub) ? 'Soporte' : /^zocalo/.test(sub) ? 'Zócalo' : /^cubierta/.test(sub) ? 'Cubierta' : /^f\|/.test(sub) || /^esq\|\d/.test(sub) ? 'Frente' : 'Placa');
const nombreLuz = (L, m) => {
  if (String(L.en).startsWith('p:')) return `${nombrePlacaLuz(String(L.en).slice(2))} · cara ${(CARAS_LUZ[L.cara] || CARAS_LUZ.front)[0].toLowerCase()}`;
  if (L.en === 'modulo') return LADOS_MUEBLE[L.lado] || L.lado;
  if (L.en === 'cubierta') return `Bajo la cubierta (${LADOS_CUB[L.lado] || L.lado})`;
  const [, c, f] = L.en.split('|').map(Number), k = celdas(m).find((x) => x.col === c && x.fila === f), n = k?.repisas || 0;
  const e = L.esp == null ? n : +L.esp;
  return n ? (e === n ? 'Espacio de arriba' : `Bajo la repisa ${e + 1}`) : 'En la sección';
};
function ladoVuelo(m) { const v = cubiertaDe(m).v; return sel.cara && sel.cara in v ? sel.cara : ['atras', 'izq', 'der', 'frente'].reduce((a, b) => (v[b] > v[a] ? b : a), 'atras'); }
function bloqueLuces(m) {
  const k = (sel.tipo === 'frente' || sel.tipo === 'repisa') ? celdas(m).find((x) => x.col === sel.col && x.fila === sel.fila) : null;
  let acciones = '';
  if (sel.tipo === 'repisa') acciones = `<button data-a="luz+rep" class="ed-primario">+ Luz bajo esta repisa</button>`;
  else if (sel.tipo === 'frente') acciones = `<button data-a="luz+esp" class="ed-primario">+ Una luz en cada espacio (${(k?.repisas || 0) + 1})</button>${k?.tipo !== 'abierto' ? '' : ''}`;
  else if (sel.tipo === 'cubierta') acciones = `<button data-a="luz+cub" class="ed-primario">+ Luz bajo la cubierta (${LADOS_CUB[ladoVuelo(m)]})</button>`;
  else acciones = Object.entries(LADOS_MUEBLE).map(([l, n]) => `<button data-a="luz+:${l}">+ ${n}</button>`).join('');
  const esq = m.tipo === 'esquinero'; // en un esquinero, las del mueble completo van en L: bajo y sobre
  if (esq) acciones = ['abajo', 'arriba'].map((l) => `<button data-a="luz+:${l}">+ ${LADOS_MUEBLE[l]}</button>`).join('');
  const luces = esq ? (m.luces || []).filter((L) => L.en === 'modulo') : lucesDeSel(m);
  return `<div class="ed-luces"><p class="sub">Iluminación LED</p>
    <div class="ed-luz-tonos">${Object.entries(TONOS_LUZ).map(([t, [n, rgb]]) => `<button data-a="tono:${t}"${tonoLuz === t ? ' class="ed-primario"' : ''}><i style="background:rgb(${rgb})"></i>${n}</button>`).join('')}</div>
    <div class="ed-botones">${acciones}${luces.length > 1 ? '<button data-a="luces-quitar" class="peligro">Quitar estas luces</button>' : ''}</div>
    ${luces.map((L) => `<div class="ed-luz"><i style="background:rgb(${(TONOS_LUZ[L.tono] || TONOS_LUZ.calida)[1]})"></i><span>${esc(nombreLuz(L, m))}</span>
      <select data-luz="${L.id}" data-lk="tono">${Object.entries(TONOS_LUZ).map(([t, [n]]) => `<option value="${t}"${L.tono === t ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <input type="range" min="15" max="100" value="${Math.round((L.intensidad ?? .8) * 100)}" data-luz="${L.id}" data-lk="intensidad" title="Intensidad">
      <button data-a="luz-:${L.id}" title="Quitar">✕</button></div>`).join('')}
    <p class="ed-ayuda">${sel.tipo === 'modulo' || sel.tipo === 'cuerpo' ? 'Para luces en repisas, haz clic en una repisa o en la sección; para el lado de las sillas, en la cubierta.' : 'Capas → «Noche» oscurece la escena para ver cómo iluminan.'}</p></div>`;
}
function entradaLuz(e) { // intensidad y tono de una luz (sin rehacer todo el panel)
  const id = e.target.dataset?.luz; if (!id || !sel?.m) return;
  const m = modulo(sel.m), L = m?.luces?.find((x) => x.id === id); if (!L) return;
  if (e.target.dataset.lk === 'intensidad') { L.intensidad = Math.round(+e.target.value) / 100; render({ panel: false }); guardar(); }
  if (['tono', 'cara', 'pos'].includes(e.target.dataset.lk)) { cambiar(() => { L[e.target.dataset.lk] = e.target.value; }); }
}
$('#props').addEventListener('input', entradaLuz);
// ----- panel de luces a la izquierda (dueño, 2026-11-29): se abre al tocar la base de un mueble aéreo y se puede plegar
const tabLuces = $('#luces-tab'), abrirLuces = $('#luces-abrir');
let lucesPlegado = false; try { lucesPlegado = localStorage.getItem('dm-editor-luces') === 'cerrado'; } catch (e) {}
const PIEZAS_LUZ = ['pieza', 'repisa', 'placa', 'soporte', 'div', 'divhoja', 'zocalo', 'cubierta', 'frente', 'esq']; // placas
const tocada = () => (v34 ? v34.placa || {} : sel); // la placa elegida para la luz: en la vista 3/4, la tocada ahí
function muebleConLuz() { // el mueble cuya placa está elegida (dueño, 2026-11-29: él decide en cuál va la luz)
  if (v34) return vista === '3d' && v34.placa ? modulo(v34.id) : null;
  if ((vista !== '3d' && vista !== 'frente') || !sel?.m || !PIEZAS_LUZ.includes(sel.tipo)) return null;
  const m = modulo(sel.m); return m && !m.artefacto ? m : null;
}
let posLuz = 'fin', giroLuz = false; // dónde va la próxima tira
function bloqueLuzPlaca(m) {
  const t = tocada();
  if (!t.ref) return '<p class="ed-ayuda">Para poner luz en una placa, tócala en el 3D por la cara donde la quieres.</p>';
  const cara = t.cara3d || 'front', luces = (m.luces || []).filter((L) => L.en === `p:${t.ref}`);
  const opciones = (v, lista) => Object.entries(lista).map(([k, n]) => `<option value="${k}"${v === k ? ' selected' : ''}>${n}</option>`).join('');
  const posDe = (c, giro) => POSICIONES_LUZ[ejesLuz(tamanoPlaca(m, t.ref), c, giro).v];
  const carasN = Object.fromEntries(Object.entries(CARAS_LUZ).map(([k, [n]]) => [k, n]));
  return `<div class="ed-luces"><p class="sub">En esta placa · ${esc(nombrePlacaLuz(t.ref))}</p>
    <label class="ed-campo">Cara<select data-nueva="cara">${opciones(cara, carasN)}</select></label>
    <label class="ed-campo">La tira va<select data-nueva="pos">${opciones(posLuz, posDe(cara, giroLuz))}</select></label>
    <label class="ed-check"><input type="checkbox" data-nueva="giro"${giroLuz ? ' checked' : ''}> Girar la tira</label>
    <div class="ed-botones"><button data-a="luz-placa" class="ed-primario">+ Luz en esta cara</button></div>
    ${luces.map((L) => `<div class="ed-luz"><i style="background:rgb(${(TONOS_LUZ[L.tono] || TONOS_LUZ.calida)[1]})"></i><span>${esc((CARAS_LUZ[L.cara] || CARAS_LUZ.front)[0])}</span>
      <select data-luz="${L.id}" data-lk="cara" title="Cara">${opciones(L.cara || 'front', carasN)}</select>
      <select data-luz="${L.id}" data-lk="pos" title="La tira va">${opciones(L.pos || 'fin', posDe(L.cara || 'front', L.giro))}</select>
      <select data-luz="${L.id}" data-lk="tono" title="Tono">${Object.entries(TONOS_LUZ).map(([k, [n]]) => `<option value="${k}"${L.tono === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <input type="range" min="15" max="100" value="${Math.round((L.intensidad ?? .8) * 100)}" data-luz="${L.id}" data-lk="intensidad" title="Intensidad">
      <button data-a="luz-:${L.id}" title="Quitar">✕</button></div>`).join('')}</div>`;
}
// Medidas de la placa elegida, leídas del dibujo (para nombrar los bordes de la cara)
function tamanoPlaca(m, sub) {
  const caras = [...st.rig.querySelectorAll(`.c3-f[data-ref="${m.id}|${sub}"]`)], t = [1, 1, 1];
  for (const f of caras) { const w = parseFloat(f.style.width) || 0, h = parseFloat(f.style.height) || 0, c = f.dataset.cara, [a, b] = c === 'front' || c === 'back' ? [0, 1] : c === 'left' || c === 'right' ? [2, 1] : [0, 2]; t[a] = Math.max(t[a], w); t[b] = Math.max(t[b], h); }
  return t;
}
function panelLuces() {
  const m = muebleConLuz(), abierto = !!m && !lucesPlegado, antes = !tabLuces.hidden;
  tabLuces.hidden = !abierto; abrirLuces.hidden = !m || abierto; $('.ed-main').classList.toggle('con-luces', abierto);
  tabLuces.innerHTML = abierto ? `<div class="ed-sets-cab"><b>Luces</b><button type="button" data-luces-cerrar title="Plegar las luces">‹ Ocultar</button></div>
    <p class="ed-ayuda">${esc(m.nombre)}</p>${bloqueLuzPlaca(m)}${bloqueLuces(m)}` : '';
  if (antes !== abierto) setTimeout(() => { encuadrar(true); dibujarPlano(); flechas?.pintar(); }, 260); // el dibujo toma el espacio nuevo
}
function plegarLuces(si) { lucesPlegado = si; try { localStorage.setItem('dm-editor-luces', si ? 'cerrado' : 'abierto'); } catch (e) {} panelLuces(); }
abrirLuces.addEventListener('click', (e) => { e.stopPropagation(); plegarLuces(false); });
for (const ev of ['pointerdown', 'pointerup', 'wheel']) abrirLuces.addEventListener(ev, (e) => e.stopPropagation());
tabLuces.addEventListener('input', entradaLuz);
tabLuces.addEventListener('click', (e) => {
  if (e.target.closest('[data-luces-cerrar]')) { plegarLuces(true); return; }
  const a = e.target.closest('[data-a]')?.dataset.a, m = muebleConLuz(); if (a && m) accionLuz(a, m);
});
tabLuces.addEventListener('change', (e) => { // cara, posición y giro de la próxima tira
  const k = e.target.dataset?.nueva; if (!k) return;
  if (k === 'cara') tocada().cara3d = e.target.value; else if (k === 'pos') posLuz = e.target.value; else giroLuz = e.target.checked;
  panelLuces();
});
// Botones de las luces (panel derecho y panel de luces). Devuelve true si el botón era de luces
function accionLuz(a, m) {
  if (a.startsWith('tono:')) { tonoLuz = a.slice(5); props(); return true; }
  const nuevaLuz = (o) => ({ id: uid('l'), tono: tonoLuz, intensidad: .8, lado: 'arriba', ...o });
  if (a === 'luz-placa') { // tira sobre la cara elegida de la placa tocada
    const t = tocada(), en = `p:${t.ref}`, cara = t.cara3d || 'front';
    cambiar(() => { m.luces = [...(m.luces || []), nuevaLuz({ en, cara, pos: posLuz, ...(giroLuz ? { giro: true } : {}) })]; });
    aviso(`Luz en ${nombrePlacaLuz(t.ref).toLowerCase()}, cara ${CARAS_LUZ[cara][0].toLowerCase()}. Capas → «Noche» muestra cómo ilumina.`); return true;
  }
  if (a.startsWith('luz+:')) { cambiar(() => { m.luces = [...(m.luces || []), nuevaLuz({ en: 'modulo', lado: a.slice(5) })]; }); return true; }
  if (a === 'luz+rep') { // bajo esta repisa: ilumina el espacio que queda debajo
    const en = `f|${sel.col}|${sel.fila}`, i = sel.i;
    if ((m.luces || []).some((L) => L.en === en && +L.esp === i)) { aviso('Esta repisa ya tiene luz.'); return true; }
    cambiar(() => { m.luces = [...(m.luces || []), nuevaLuz({ en, esp: i })]; }); return true;
  }
  if (a === 'luz+esp') { // una luz en cada espacio de la sección (bajo cada repisa y bajo el techo de la sección)
    const en = `f|${sel.col}|${sel.fila}`, n = celdas(m).find((x) => x.col === sel.col && x.fila === sel.fila)?.repisas || 0;
    cambiar(() => { m.luces = [...(m.luces || []).filter((L) => L.en !== en), ...Array.from({ length: n + 1 }, (_, e) => nuevaLuz({ en, esp: e }))]; });
    aviso(`${n + 1} luces: una en cada espacio de la sección.`); return true;
  }
  if (a === 'luz+cub') { const lado = ladoVuelo(m); cambiar(() => { m.luces = [...(m.luces || []).filter((L) => !(L.en === 'cubierta' && L.lado === lado)), nuevaLuz({ en: 'cubierta', lado })]; }); return true; }
  if (a === 'luces-quitar') { const ids = lucesDeSel(m).map((L) => L.id); cambiar(() => { m.luces = (m.luces || []).filter((L) => !ids.includes(L.id)); }); return true; }
  if (a.startsWith('luz-:')) { const id = a.slice(5); cambiar(() => { m.luces = (m.luces || []).filter((L) => L.id !== id); }); return true; }
  return false;
}

// Bloque del panel de una pieza: su material propio (o el general) y cómo quitarlo
function bloqueMaterial() {
  const d = claveDeSel(); if (!d) return '';
  const mid = d.vano ? vanoRaw(modelo, d.vano)?.material : modulo(d.m).materiales?.[d.k];
  return `<div class="ed-material-pieza"><i class="ed-esfera" style="${esfera(mid || modelo.frente || 'color:#cfc6b8')}"></i>
    <span style="flex:1">${mid ? `<b>${esc(nombreMaterial(mid))}</b><br><small>material propio</small>` : `<small>${d.vano ? 'Color general (Colores y materiales)' : 'Material general'}</small>`}</span>
    ${mid ? '<button data-a="quitar-material">Quitar</button>' : ''}<button data-a="ver-materiales">Cambiar…</button></div>`;
}
// Panel «Colores y materiales»: una lista corta por parte del mueble y del espacio
function pintarColores() {
  const c = modelo.colores || {};
  $('#colores').innerHTML = Object.entries(PALETA).map(([k, p]) => `<label class="ed-campo ancho2">${p.titulo}
    <select data-color="${k}">${Object.entries(p.opciones).map(([v, [n]]) => `<option value="${v}"${colorDe(c, k) === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`).join('');
}
$('#colores').addEventListener('change', (e) => {
  const k = e.target.dataset.color; if (!k) return;
  cambiar((d) => { d.colores = { ...(d.colores || {}), [k]: e.target.value }; });
  pintarColores();
});
// ===================== Acabados de muros y suelo como esferas (dueño, 2026-11-25) =====================
// Igual que las melaminas: en la pestaña Materiales hay esferas de pinturas, azulejos, palmetas y baldosas (biblioteca
// en _data/acabados.yml, editable en /admin). Se selecciona un muro, una zona del muro (vista Frente) o el suelo y se
// hace clic en la esfera, o se arrastra la esfera y se suelta encima. Cada material aplicado tiene su rueda de color
// de las piezas y la del fragüe (con cuentagotas y los tonos del proyecto) y sus ajustes, que se despliegan al aplicarlo.
const BIBLIO_ACAB = (window.ACABADOS || []).filter((a) => a && a.id && PATRONES[a.patron]);
const PINTURAS = (window.PINTURAS || []).filter((p) => p && p.id && colorValido(p.color, null));
const CAMPOS_ACAB = ['patron', 'largo', 'ancho', 'junta', 'color', 'color2', 'color_junta', 'variacion', 'giro'];
const espAcab = (d = modelo) => ((d.espacio ||= {}).acabados ||= {});
let ajustesAbiertos = false, vivoSnap = null;
// Alcance: 'suelo' | 'muro:i' | 'muro:i:z' (zona de un muro dividido)
function alcanceSel() {
  if (sel?.tipo === 'suelo') return 'suelo';
  if (sel?.tipo === 'muro') return sel.z != null ? `muro:${sel.i}:${sel.z}` : `muro:${sel.i}`;
  return null;
}
const selDeAlcance = (s) => { if (s === 'suelo') return { tipo: 'suelo' }; const [, i, z] = s.split(':'); return z != null ? { tipo: 'muro', i: +i, z: +z } : { tipo: 'muro', i: +i }; };
function nombreAlcance(s) {
  if (s === 'suelo') return 'el suelo';
  const [, i, z] = s.split(':'), w = murosDe(modelo.espacio)[+i], n = w?.etiqueta || `muro ${+i + 1}`;
  return z != null ? `la zona ${+z + 1} del ${n}` : `el ${n}`;
}
// Acabados guardados en un alcance (un muro dividido sin zona elegida = todas sus zonas)
function acabadosEn(s, d = modelo, crear = false) {
  if (s === 'suelo') { const g = crear ? espAcab(d) : d.espacio?.acabados; return g?.suelo ? [g.suelo] : []; }
  const [, i, z] = s.split(':'), meta = crear ? metaMuro(d.espacio, +i) : metaMuroLeer(d.espacio, +i);
  if (Array.isArray(meta.zonas) && meta.zonas.length) return (z != null ? [meta.zonas[+z]] : meta.zonas).filter(Boolean).map((q) => q.acabado).filter(Boolean);
  return meta.acabado ? [meta.acabado] : [];
}
function ponerAcabado(s, a, d) { // dentro de cambiar()
  if (s === 'suelo') { espAcab(d).suelo = a; return; }
  const [, i, z] = s.split(':'), meta = metaMuro(d.espacio, +i);
  if (Array.isArray(meta.zonas) && meta.zonas.length) (z != null ? [meta.zonas[+z]] : meta.zonas).filter(Boolean).forEach((q) => { q.acabado = { ...a }; });
  else meta.acabado = a;
}
function quitarAcabado(s, d) {
  if (s === 'suelo') { delete espAcab(d).suelo; return; }
  const [, i, z] = s.split(':'), meta = metaMuro(d.espacio, +i);
  if (Array.isArray(meta.zonas) && meta.zonas.length) (z != null ? [meta.zonas[+z]] : meta.zonas).filter(Boolean).forEach((q) => { delete q.acabado; });
  else delete meta.acabado;
}
const deBiblio = (id) => { // 'a:<id>' azulejo/palmeta…, 'p:<id>' pintura
  if (id.startsWith('p:')) { const p = PINTURAS.find((x) => x.id === id.slice(2)); return p && { patron: 'liso', color: colorValido(p.color), nombre: p.nombre }; }
  const p = BIBLIO_ACAB.find((x) => x.id === id.slice(2)); if (!p) return null;
  const a = { nombre: p.nombre }; CAMPOS_ACAB.forEach((k) => { if (p[k] != null && p[k] !== '') a[k] = p[k]; }); return a;
};
function aplicarAcab(s, a) {
  cambiar((d) => ponerAcabado(s, { ...a }, d));
  sel = selDeAlcance(s); ajustesAbiertos = true; render(); pintarAcabTab(true);
  aviso(`${a.nombre || 'Material'} aplicado en ${nombreAlcance(s)}. Ajusta sus colores en la pestaña Materiales. Ctrl+Z deshace.`);
}
function guardarTono(hex, d = modelo) { // tonos del proyecto (los últimos 12 sacados o usados)
  const c = colorValido(hex, null); if (!c) return;
  const g = espAcab(d); g.paleta = [c, ...(g.paleta || []).filter((x) => x !== c)].slice(0, 12);
}
// Esfera de un acabado: el dibujo a escala dentro de la bola (unas 3 piezas de ancho)
function esferaAcab(a, px = 52) {
  const n = normalizarAcab(a), fs = n.patron === 'liso' ? 1 : Math.max(.08, Math.min(3, px / (3 * Math.max(n.largo, n.ancho))));
  return `font-size:${fs}px;background: radial-gradient(circle at 32% 28%, rgba(255,255,255,.5), rgba(255,255,255,0) 40%), ${fondoAcabado(n)};`;
}
const ICONO_GOTAS = '<svg class="ed-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>'; // cuentagotas (pipeta)
function campoColor(campo, nombre, v) {
  const tonos = modelo.espacio?.acabados?.paleta || [];
  return `<label class="ed-campo ancho2">${nombre}<span class="ed-color"><input type="color" data-ac="${campo}" value="${v}">
    <button type="button" class="ed-gotas" data-gotas title="Cuentagotas: toca este botón y luego cualquier punto de la pantalla (también la foto del cliente en otra ventana)">${ICONO_GOTAS}</button>
    ${tonos.map((t) => `<button type="button" class="ed-tono" data-tono="${t}" title="${t}" style="background:${t}"></button>`).join('')}</span></label>`;
}
// Bloque del material aplicado en lo seleccionado: ruedas de color y ajustes
function bloqueAcabSel(s) {
  const lista = acabadosEn(s), a0 = lista[0], a = a0 && normalizarAcab(a0), P = a && PATRONES[a.patron];
  if (!a) return `<div class="ed-acab-sel"><p class="sub">Seleccionado: ${esc(nombreAlcance(s))}</p><p class="ed-ayuda">Sin material todavía: haz clic en una esfera de abajo (o arrástrala y suéltala encima).</p></div>`;
  const num2 = (k, nombre, v, u, step = .5) => `<label class="ed-campo">${nombre}<span class="u" data-u="${u}"><input type="number" step="${step}" min="0" data-ac="${k}" value="${v}"></span></label>`;
  const liso = a.patron === 'liso';
  return `<div class="ed-acab-sel"><p class="sub">Seleccionado: ${esc(nombreAlcance(s))}${lista.length > 1 ? ` (${lista.length} zonas)` : ''}</p>
    <div class="ed-mat-usado"><i class="ed-esfera" style="${esferaAcab(a0, 32)}"></i><span>${esc(a0.nombre || P.nombre)}<small>${liso ? 'Pintura' : `${P.nombre}${P.medidas === false ? '' : ` · ${cm(a.largo)}${P.soloLargo ? '' : ` × ${cm(a.ancho)}`} cm`}`}</small></span><button data-acab-quitar title="Sin material (gris)">Quitar</button></div>
    <div class="ed-campos">${campoColor('color', liso ? 'Color' : P.color2 ? 'Color 1 de las piezas' : 'Color de las piezas', a.color)}
      ${P.color2 ? campoColor('color2', 'Color 2 de las piezas', a.color2) : ''}${liso ? '' : campoColor('color_junta', 'Fragüe (junta)', a.color_junta)}</div>
    ${liso ? '' : `<details class="ed-acab-ajustes"${ajustesAbiertos ? ' open' : ''}><summary>Ajustes de este material</summary><div class="ed-campos">
      <label class="ed-campo ancho2">Patrón<select data-ac="patron">${Object.entries(PATRONES).map(([k, p]) => `<option value="${k}"${k === a.patron ? ' selected' : ''}>${p.nombre}</option>`).join('')}</select></label>
      ${num2('largo', P.soloLargo ? 'Medida (cara a cara)' : 'Largo', a.largo, 'cm')}${P.soloLargo ? '' : num2('ancho', 'Ancho', a.ancho, 'cm')}
      ${num2('junta', 'Junta', a.junta, 'mm')}${num2('variacion', 'Variación de tono', a.variacion, '%', 1)}
      ${a.patron === 'hexagonal' || a.patron === 'espiga' ? '' : `<label class="ed-check" style="grid-column:span 2"><input type="checkbox" data-ac="giro"${a.giro === 90 ? ' checked' : ''}> Girar 90° (piezas paradas o tablas en el otro sentido)</label>`}
    </div></details>`}
    ${s.startsWith('muro:') ? '<div class="ed-botones"><button data-acab-todos>Usar este material en todos los muros</button></div>' : ''}</div>`;
}
function pintarAcabTab(forzar = false) {
  const box = $('#mat-acab'); if (!box || $('#tab-mat').hidden) return;
  const elegido = sel?.tipo === 'muro' || sel?.tipo === 'suelo' ? `${sel.tipo}|${sel.i ?? ''}` : '', nuevo = elegido && elegido !== ultimoMuroSel;
  ultimoMuroSel = elegido; if (nuevo && matProducto !== 'muros') { matProducto = 'muros'; pintarMateriales(); return; } // al elegir un muro o el suelo se muestra su producto
  const s = alcanceSel(), clave = JSON.stringify([s, s && acabadosEn(s), modelo.espacio?.acabados?.paleta, ajustesAbiertos]);
  // con un muro, una zona o el suelo elegido, sus materiales van arriba de la pestaña (si no, al final, bajo las melaminas)
  const mel = $('#materiales'); if (s && box.nextElementSibling !== mel) mel.before(box); else if (!s && mel.nextElementSibling !== box) mel.after(box);
  if (!forzar && box.dataset.clave === clave) return; box.dataset.clave = clave;
  const esfera1 = (id, a) => `<div class="ed-mat" data-acab-mat="${esc(id)}" title="Arrastra sobre un muro, una zona o el suelo, o selecciónalo y haz clic aquí"><i class="ed-esfera" style="${esferaAcab(a)}"></i><span>${esc(a.nombre)}</span></div>`;
  const grupos = [...new Set(BIBLIO_ACAB.map((a) => a.grupo || 'Otros'))];
  const g = modelo.espacio?.acabados || {};
  box.innerHTML = `<div class="ed-mat-grupo">Muros y suelo</div>
    <p class="ed-mat-ayuda">Toca un <b>muro</b>, una <b>zona</b> del muro (vista Frente) o el <b>suelo</b> y haz clic en un material, o <b>arrástralo</b> y suéltalo encima.</p>
    ${s ? bloqueAcabSel(s) : ''}
    ${PINTURAS.length ? `<div class="ed-mat-grupo">Pinturas</div><div class="ed-mat-grid">${PINTURAS.map((p) => esfera1(`p:${p.id}`, deBiblio(`p:${p.id}`))).join('')}</div>` : ''}
    ${grupos.map((gr) => `<div class="ed-mat-grupo">${esc(gr)}</div><div class="ed-mat-grid">${BIBLIO_ACAB.filter((a) => (a.grupo || 'Otros') === gr).map((a) => esfera1(`a:${a.id}`, deBiblio(`a:${a.id}`))).join('')}</div>`).join('')}
    <div class="ed-mat-grupo">Tonos del proyecto</div>
    <div class="ed-tonos">${(g.paleta || []).map((t) => `<span class="ed-tono-g" style="background:${t}" title="${t}"><button type="button" data-tono-quitar="${t}" title="Quitar este tono">×</button></span>`).join('') || '<small style="color:var(--muted)">Todavía no hay tonos.</small>'}
      <button type="button" class="ed-gotas" data-gotas-guardar title="Saca un tono de la pantalla y lo guarda en la lista">${ICONO_GOTAS} Sacar un tono</button></div>
    <p class="ed-ayuda">Abre la foto de inspiración del cliente en otra ventana, toca el cuentagotas y luego el color en la foto: queda en «Tonos del proyecto» para usarlo en cualquier rueda de color.</p>`;
}
// Cuentagotas del navegador (Chrome y Edge): toma un color de cualquier punto de la pantalla
async function cuentagotas() {
  if (!window.EyeDropper) { aviso('El cuentagotas funciona en Chrome o Edge. Aquí puedes elegir el color con la rueda.'); return null; }
  try { const { sRGBHex } = await new window.EyeDropper().open(); const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(sRGBHex);
    return m ? `#${m.slice(1, 4).map((x) => (+x).toString(16).padStart(2, '0')).join('')}` : colorValido(sRGBHex, null); } catch { return null; }
}
function cambiarCampoAcab(campo, v, tono = false) { // aplica un ajuste al material de lo seleccionado
  const s = alcanceSel(); if (!s) return;
  cambiar((d) => { acabadosEn(s, d, true).forEach((a) => { a[campo] = v; }); if (tono) guardarTono(v, d); });
  pintarAcabTab(true);
}
const caja = $('#mat-acab');
caja?.addEventListener('change', (e) => {
  const t = e.target, k = t.dataset.ac; if (!k) return;
  const v = t.type === 'checkbox' ? (t.checked ? 90 : 0) : t.type === 'number' ? parseFloat(t.value) : t.value;
  if (t.type === 'number' && !isFinite(v)) return;
  cambiarCampoAcab(k, v, t.type === 'color');
});
caja?.addEventListener('input', (e) => { // rueda de color en vivo: el 3D cambia al tiro; al soltar queda un solo paso de deshacer
  const t = e.target, s = alcanceSel(); if (t.type !== 'color' || !t.dataset.ac || !s) return;
  vivoSnap ??= JSON.stringify(modelo);
  acabadosEn(s).forEach((a) => { a[t.dataset.ac] = t.value; });
  render({ panel: false });
});
caja?.addEventListener('toggle', (e) => { if (e.target.matches?.('.ed-acab-ajustes')) ajustesAbiertos = e.target.open; }, true);
caja?.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const inp = b.parentElement?.querySelector('input[type=color]');
  if (b.dataset.gotas != null) { const hex = await cuentagotas(); if (hex && inp) cambiarCampoAcab(inp.dataset.ac, hex, true); return; }
  if (b.dataset.tono) { if (inp) cambiarCampoAcab(inp.dataset.ac, b.dataset.tono); return; }
  if (b.dataset.gotasGuardar != null) { const hex = await cuentagotas(); if (hex) { cambiar((d) => guardarTono(hex, d)); pintarAcabTab(true); aviso(`Tono ${hex} guardado en la lista.`); } return; }
  if (b.dataset.tonoQuitar) { cambiar((d) => { const g = espAcab(d); g.paleta = (g.paleta || []).filter((x) => x !== b.dataset.tonoQuitar); }); pintarAcabTab(true); return; }
  const s = alcanceSel(); if (!s) return;
  if (b.dataset.acabQuitar != null) { cambiar((d) => quitarAcabado(s, d)); pintarAcabTab(true); return; }
  if (b.dataset.acabTodos != null) {
    const a = acabadosEn(s)[0]; if (!a) return;
    cambiar((d) => { murosDe(d.espacio).filter((w) => !w.oculto).forEach((w) => ponerAcabado(`muro:${w.i}`, { ...a }, d)); });
    pintarAcabTab(true); aviso(`${a.nombre || 'Material'} aplicado en todos los muros. Ctrl+Z deshace.`);
  }
});
// Arrastrar una esfera: al soltarla sobre un muro, una zona o el suelo se aplica; un clic la aplica a lo seleccionado
function destinoAcab(ev) {
  const bajo = st.bajo(ev.clientX, ev.clientY);
  const z = bajo?.closest?.('[data-tipo="zona-muro"]'); // vista Frente
  if (z) return z.dataset.z != null ? `muro:${z.dataset.i}:${z.dataset.z}` : `muro:${z.dataset.i}`;
  const c = bajo?.closest?.('[data-ref]'); if (!c || !lienzo.contains(c)) return null;
  if (c.dataset.ref === 'suelo') return 'suelo';
  const m = /^muro\|(\d+)(?:\|z(\d+))?$/.exec(c.dataset.ref);
  return m ? (m[2] != null ? `muro:${m[1]}:${m[2]}` : `muro:${m[1]}`) : null;
}
caja?.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-acab-mat]'); if (!b) return;
  e.preventDefault();
  const a = deBiblio(b.dataset.acabMat); if (!a) return;
  const x0 = e.clientX, y0 = e.clientY; let fantasma = null;
  const mover = (ev) => {
    if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 5) { fantasma = document.createElement('div'); fantasma.className = 'ed-fantasma-mat ed-esfera'; fantasma.style.cssText += esferaAcab(a); document.body.append(fantasma); }
    if (!fantasma) return;
    fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px';
    const d = destinoAcab(ev);
    estadoEl.textContent = d ? `Soltar en ${nombreAlcance(d)}` : 'Suelta el material sobre un muro, una zona del muro o el suelo';
  };
  const soltar = (ev) => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
    if (!fantasma) { const s = alcanceSel(); if (s) aplicarAcab(s, a); else aviso('Selecciona un muro, una zona del muro o el suelo (tócalo en 3D o en Frente), o arrastra el material encima.'); return; }
    fantasma.remove();
    const d = destinoAcab(ev);
    if (d) aplicarAcab(d, a); else aviso('Suelta el material sobre un muro, una zona del muro o el suelo.');
  };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
});

// ----- zonas del muro (vista Frente): se corta en horizontal o vertical y cada zona lleva su material
function bloqueZonasMuro(w) {
  const meta = metaMuroLeer(modelo.espacio, w.i), ZS = zonasMuro(modelo.espacio, w.i, w.largo, w.alto), dividido = ZS.length > 1;
  const z = dividido ? sel.z : 0, Z = z != null ? ZS[z] : null, s = alcanceSel(), a = s && acabadosEn(s)[0];
  const enFrente = vista === 'frente' && muroActivo()?.i === w.i;
  const campo = (eje, nombre, v) => `<label class="ed-campo">${nombre}<span class="u" data-u="cm"><input type="number" step="1" data-corte-zona="${eje}" value="${cm(v)}"></span></label>`;
  const vecinos = Z ? ['arriba', 'abajo', 'izq', 'der'].filter((dir) => vecinoZona(ZS, Z, dir)) : [];
  const nomDir = { arriba: 'la de arriba', abajo: 'la de abajo', izq: 'la de la izquierda', der: 'la de la derecha' };
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Material ${Z && dividido ? `de la zona ${z + 1}` : 'del muro'}</p>
    <div class="ed-material-pieza"><i class="ed-esfera" style="${a ? esferaAcab(a, 28) : 'background:#57534e'}"></i><span style="flex:1">${a ? `<b>${esc(a.nombre || PATRONES[a.patron]?.nombre || '')}</b>` : '<small>Sin material (gris)</small>'}</span><button data-a="ver-materiales">Cambiar…</button></div>
    <p class="sub" style="margin-top:10px">Zonas del muro${dividido ? ` · ${ZS.length}` : ''}</p>
    ${dividido ? `<div class="ed-botones">${ZS.map((q) => `<button data-a="zona:${q.z}"${q.z === sel.z ? ' class="ed-primario"' : ''}>Zona ${q.z + 1} · ${cm(q.x1 - q.x0)} × ${cm(q.y1 - q.y0)}</button>`).join('')}</div>` : ''}
    ${Z ? `<p class="ed-ayuda">${dividido ? `Zona ${z + 1}: ` : ''}de ${cm(Z.x0)} a ${cm(Z.x1)} cm desde la izquierda y de ${cm(Z.y0)} a ${cm(Z.y1)} cm de alto.</p>
      <div class="ed-campos">${campo('y', 'Corte horizontal a (alto)', Math.min(Z.y1 - 2, Math.max(Z.y0 + 2, Z.y0 < 90 && Z.y1 > 92 ? 90 : (Z.y0 + Z.y1) / 2)))}${campo('x', 'Corte vertical a (desde la izq.)', (Z.x0 + Z.x1) / 2)}</div>
      <div class="ed-botones"><button data-a="zona-cortar:y">Cortar horizontal</button><button data-a="zona-cortar:x">Cortar vertical</button></div>
      ${vecinos.length ? `<div class="ed-botones">${vecinos.map((dir) => `<button data-a="zona-unir:${dir}">Unir con ${nomDir[dir]}</button>`).join('')}</div>` : ''}`
    : '<p class="ed-ayuda">Elige una zona (aquí o tocándola en la vista Frente) para cortarla o cambiar su material.</p>'}
    ${dividido ? '<div class="ed-botones"><button data-a="zonas-quitar" class="peligro">Quitar todas las divisiones</button></div>' : ''}
    <p class="ed-ayuda">Divide el muro en zonas para combinar materiales (ej. pintura arriba, azulejo entre 90 y 150 cm y otra pintura abajo): con «Dividir |» o «Dividir —» de la barra de arriba, clic sobre el muro donde va el corte, o con las medidas de aquí. ${enFrente ? 'Toca una zona para elegirla.' : 'Se ve mejor de frente: botón «Ver de frente».'}</p></div>`;
}
function vecinoZona(ZS, Z, dir) { // zona que comparte el borde completo
  const eq = (p, q) => Math.abs(p - q) < .05;
  return ZS.find((o) => o !== Z && (dir === 'arriba' ? eq(o.y0, Z.y1) && eq(o.x0, Z.x0) && eq(o.x1, Z.x1)
    : dir === 'abajo' ? eq(o.y1, Z.y0) && eq(o.x0, Z.x0) && eq(o.x1, Z.x1)
      : dir === 'izq' ? eq(o.x1, Z.x0) && eq(o.y0, Z.y0) && eq(o.y1, Z.y1)
        : eq(o.x0, Z.x1) && eq(o.y0, Z.y0) && eq(o.y1, Z.y1)));
}
// en = { i, z, v }: corte hecho con «Dividir |» o «Dividir —» al hacer clic sobre el muro en la vista Frente
function cortarZona(eje, en = null) {
  const i = en ? en.i : sel.i, w = murosDe(modelo.espacio)[i]; if (!w) return;
  const v = en ? en.v : parseFloat($(`#props [data-corte-zona="${eje}"]`)?.value);
  const ZS = zonasMuro(modelo.espacio, i, w.largo, w.alto), z = ZS.length > 1 ? (en ? en.z : sel.z) : 0, Z = ZS[z]; if (!Z) return;
  const a = Z[`${eje}0`], b = Z[`${eje}1`];
  if (!(isFinite(v) && v > a + 1 && v < b - 1)) { aviso(`El corte tiene que quedar dentro de la zona: entre ${cm(a + 1)} y ${cm(b - 1)} cm.`); return; }
  const n = Math.round(v * 10) / 10;
  cambiar((d) => {
    const mm = metaMuro(d.espacio, i), base = mm.zonas?.length ? mm.zonas : [{ ...(mm.acabado ? { acabado: mm.acabado } : {}) }];
    const q = JSON.parse(JSON.stringify(base[z]));
    mm.zonas = [...base.slice(0, z), { ...q, [`${eje}1`]: n }, { ...JSON.parse(JSON.stringify(q)), [`${eje}0`]: n }, ...base.slice(z + 1)];
    delete mm.acabado;
  });
  sel = { tipo: 'muro', i, z }; render();
  aviso(`Muro dividido a ${cm(n)} cm ${eje === 'y' ? 'de alto' : 'desde la izquierda'}. Elige una zona y suéltale un material (pestaña Materiales).`);
}
function unirZona(dir) {
  const i = sel.i, w = murosDe(modelo.espacio)[i]; if (!w || sel.z == null) return;
  const ZS = zonasMuro(modelo.espacio, i, w.largo, w.alto), Z = ZS[sel.z], o = Z && vecinoZona(ZS, Z, dir); if (!o) return;
  cambiar((d) => {
    const mm = metaMuro(d.espacio, i), q = mm.zonas[Z.z];
    const u = { x0: Math.min(Z.x0, o.x0), x1: Math.max(Z.x1, o.x1), y0: Math.min(Z.y0, o.y0), y1: Math.max(Z.y1, o.y1) };
    const borde = (k, v) => ((k.endsWith('0') && v <= .05) || (k === 'x1' && v >= w.largo - .05) || (k === 'y1' && v >= w.alto - .05) ? null : v); // al borde: null (sigue al muro)
    const nueva = { ...(q.acabado ? { acabado: q.acabado } : {}) }; Object.entries(u).forEach(([k, v]) => { const b = borde(k, v); if (b != null) nueva[k] = b; });
    mm.zonas = mm.zonas.filter((_, j) => j !== o.z); mm.zonas[mm.zonas.indexOf(q)] = nueva;
    if (mm.zonas.length === 1) { if (mm.zonas[0].acabado) mm.acabado = mm.zonas[0].acabado; delete mm.zonas; }
  });
  const quedan = metaMuroLeer(modelo.espacio, i).zonas?.length;
  sel = quedan ? { tipo: 'muro', i, z: Z.z > o.z ? Z.z - 1 : Z.z } : { tipo: 'muro', i }; render();
}
// ----- muebles agrupados (ej. en L): siguen siendo módulos separados pero se mueven y giran juntos
const grupoDe = (m) => (m?.grupo ? modelo.modulos.filter((x) => x.grupo === m.grupo) : m ? [m] : []);
function girarGrupo(m, grados) {
  const mods = grupoDe(m);
  if (mods.length < 2) return planta.rotar(m, grados);
  const cs = mods.map((x) => { const h = huella(x); return [(h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2]; });
  const C = [cs.reduce((a, c) => a + c[0], 0) / cs.length, cs.reduce((a, c) => a + c[1], 0) / cs.length];
  mods.forEach((x, i) => {
    const [dx, dz] = girar(cs[i][0] - C[0], cs[i][1] - C[1], grados); // nuevo centro, girado alrededor del centro del grupo
    planta.rotar(x, grados);
    const h = huella(x), cx = (h[0][0] + h[2][0]) / 2, cz = (h[0][1] + h[2][1]) / 2;
    x.x = r1(+x.x + C[0] + dx - cx); x.z = r1(+x.z + C[1] + dz - cz);
  });
}

// Girar desde el panel o con R. En Frente el mueble se dibuja siempre de frente, así que el giro no se nota ahí
// (el dueño creyó que no giraba, 2026-11-23): se avisa hacia dónde quedó, y si se estaba viendo un muro y el mueble
// ya no está en él, la vista pasa a «Mueble seleccionado» para que no desaparezca.
function girarConAviso(m, grados) {
  if (!m) return;
  if (aislado && vista === 'planta') { aviso('Planta de un solo mueble: es para medir, no se gira.'); return; }
  cambiar(() => girarGrupo(m, grados));
  const rot = ((((+m.rotacion || 0) % 360) + 360) % 360), [fx, fz] = girar(0, 1, rot); // hacia dónde mira el frente
  const w = murosDe(modelo.espacio).filter((x) => !x.oculto && x.n).find((x) => x.n[0] * fx + x.n[1] * fz < -.9); // el muro de enfrente
  const espalda = w ? ` · su frente mira hacia el ${w.etiqueta || `muro ${w.i + 1}`}` : '';
  if (vista === 'frente') {
    if (muroFrente != null && !modulosFrente().some((x) => x.id === m.id)) { muroFrente = null; opcionesMuroFrente(); render(); encuadrar(true); }
    aviso(`«${m.nombre}» girado a ${rot}°${espalda}. En Frente el mueble se ve siempre de frente: el giro se ve en Planta y en 3D.`);
  } else aviso(`«${m.nombre}» girado a ${rot}°${espalda}.`);
}

// ===================== dibujo =====================
function selRef() {
  if (!sel) return null;
  if (sel.tipo === 'multi') return sel.ids.map((id) => `${id}|`);
  if (sel.tipo === 'vano') return `vano|${sel.i}|${sel.v}`;
  if (sel.tipo === 'artefacto') return `${sel.m}|a|${sel.a}`;
  if (sel.tipo === 'objeto') return `obj|${sel.o}`;
  if (sel.tipo === 'pieza') return `${sel.m}|cuerpo|${sel.p}${sel.parte != null ? `|p${sel.parte}` : ''}`;
  if (sel.tipo === 'repisa') return `${sel.m}|f|${sel.col}|${sel.fila}|rep|${sel.i}`;
  if (sel.tipo === 'divhoja') return `${sel.m}|f|${sel.col}|${sel.fila}|dh${sel.i}`;
  if (sel.tipo === 'div') return sel.dir === 'h' ? `${sel.m}|f|${sel.col}|${sel.fila}|div` : `${sel.m}|cuerpo|dv${sel.col}`;
  return {
    modulo: `${sel.m}|`, cuerpo: `${sel.m}|cuerpo`, zocalo: `${sel.m}|zocalo`, cubierta: `${sel.m}|cubierta`,
    frente: `${sel.m}|f|${sel.col}|${sel.fila}`, tirador: `${sel.m}|t|${sel.t}`, muro: `muro|${sel.i}${sel.z != null ? `|z${sel.z}` : ''}`, suelo: 'suelo',
  }[sel.tipo];
}
// En la vista Frente se trabaja el mueble seleccionado de frente y sin girar (si no hay
// selección, todos). En Planta y 3D se ve el espacio completo con los muebles ubicados.
// Frente por muro: se ven de frente los muebles apoyados en ese muro, medidos desde su extremo izquierdo
// (mirando el muro desde adentro). u = a lo largo del muro (izq → der), n = hacia adentro del espacio.
let muroFrente = null; // índice del muro o null (= mueble seleccionado / todos)
function muroActivo() {
  if (muroFrente == null || aislado) return null; // «solo este mueble»: se ve suelto, sin el muro
  const w = murosDe(modelo.espacio)[muroFrente];
  if (!w || w.oculto) { muroFrente = null; return null; }
  return { ...w, ...ejeMuro(w) };
}
// ----- ventanas y puertas
// Vano seleccionado: { w (muro), v (medidas válidas), raw (registro guardado, para editar) }
function vanoSel(d = modelo) {
  if (sel?.tipo !== 'vano') return null;
  const w = murosDe(d.espacio)[sel.i]; if (!w) return null;
  const v = vanosDe(w).find((x) => x.id === sel.v); if (!v) return null;
  return { w, v, raw: (metaMuro(d.espacio, sel.i).vanos || []).find((x) => x.id === sel.v) };
}
// Muro donde se inserta un vano: el que se ve de frente o el seleccionado
function muroParaVano() {
  const W = vista === 'frente' && muroActivo(); if (W) return W.i;
  if (sel?.tipo === 'muro' || sel?.tipo === 'vano') return sel.i;
  return null;
}
$('#vanos').addEventListener('click', (e) => {
  const t = e.target.closest('[data-vano]')?.dataset.vano; if (!t) return;
  const i = muroParaVano();
  if (i == null) { aviso('Elige primero un muro: selecciónalo en Planta o míralo de frente (selector de muro en la vista Frente).'); return; }
  const w = murosDe(modelo.espacio)[i], def = VANOS[t];
  const ancho = Math.min(def.ancho, w.largo), alto = Math.min(def.alto, w.alto);
  const v = { id: uid('v'), tipo: t, desde: Math.round((w.largo - ancho) / 2), ancho, alto, antepecho: def.puerta ? 0 : Math.min(def.antepecho, w.alto - alto) };
  cambiar((d) => { const m = metaMuro(d.espacio, i); m.vanos = [...(m.vanos || []), v]; });
  sel = { tipo: 'vano', i, v: v.id };
  muroFrente = i;
  if (vista !== 'frente') setVista('frente');
  render();
  encuadrar(true); dibujarPlano();
  aviso(`${def.nombre} agregada al muro ${i + 1}. Arrástrala o cambia sus medidas en el panel derecho.`);
});
// ----- artefactos de cocina
// Sobre la cubierta: en el mueble seleccionado (o cuya cubierta se seleccionó). De piso: como un módulo,
// en el muro que se ve de frente (o el seleccionado), en el primer espacio libre a nivel de piso.
function agregarArtefacto(tipo) {
  const def = ARTEFACTOS[tipo]; if (!def) return;
  if (def.zona === 'cubierta') {
    // lavaplatos y encimeras (dueño, 2026-11-25): el lugar debe tener cubierta. Sirve cualquier mueble seleccionado
    // (también el esquinero) en Planta, Frente o 3D; después se mueve libre por las cubiertas.
    const m = sel?.m && modulo(sel.m);
    if (!m || m.artefacto) { aviso('Selecciona un mueble con cubierta (en Planta, Frente o 3D) y luego elige la encimera o el lavaplatos.'); return; }
    if (!m.cubierta) { aviso(`«${m.nombre}» no tiene cubierta: el ${def.cubas ? 'lavaplatos' : def.agujero ? 'dispensador' : 'encimera'} necesita una. Márcala en el panel del mueble («Lleva cubierta») y vuelve a intentarlo.`); return; }
    const zs = zonasCubierta(m), z1 = zs[0], Dc = z1.z1, esq = m.tipo === 'esquinero';
    const largo = esq ? Math.abs((m.esquina === 'izq' ? z1.x1 - zs[1].x1 : zs[1].x0 - z1.x0)) : z1.x1 - z1.x0; // brazo 1 sin el rincón
    const ancho = Math.min(def.ancho, Math.max(30, largo)), fondo = Math.min(def.fondo, Dc - 2);
    const x0 = esq && m.esquina === 'izq' ? zs[1].x1 : Math.max(0, z1.x0);
    const a = { id: uid('a'), tipo, ancho, fondo, desde: r1(x0 + (largo - ancho) / 2), frente: Math.min(5, Dc - fondo), ...(def.cubas ? { lado: 'derecha' } : {}) };
    cambiar(() => { m.artefactos = [...(m.artefactos || []), a]; });
    sel = { tipo: 'artefacto', m: m.id, a: a.id }; render();
    aviso(`${def.nombre} en «${m.nombre}». Arrástralo en Planta (pasa de un mueble a otro por la cubierta) o escribe sus distancias en el panel.`);
    return;
  }
  const m = { ...nuevoModulo({ ancho: def.ancho, alto: def.alto, profundidad: def.fondo, zocalo: 0 }), nombre: def.nombre, artefacto: tipo, zocalo: 0, cubierta: false, tiradores: [] };
  m.columnas = [{ ancho: def.ancho, frentes: [{ tipo: 'panel', alto: def.alto }] }];
  const i = muroParaVano(), w = i != null ? murosDe(modelo.espacio)[i] : null;
  if (w && !w.oculto) {
    const E = ejeMuro(w), s = espacioLibre(w, E, def.ancho);
    m.x = E.O[0] + s * E.u[0]; m.z = E.O[1] + s * E.u[1]; m.rotacion = E.rot;
    muroFrente = i;
  } else {
    m.x = modelo.modulos.reduce((a, x) => Math.max(a, +x.x + +x.ancho), 0); // a la derecha de lo que hay
  }
  cambiar((d) => d.modulos.push(m));
  sel = { tipo: 'modulo', m: m.id };
  if (vista === '3d') setVista('frente');
  render(); encuadrar(true); dibujarPlano();
  aviso(`${def.nombre} agregada. Muévela hacia los lados en Frente: las cotas muestran la distancia a lo más cercano.`);
}
// Primer tramo libre del muro (a nivel de piso: muebles basales y puertas) donde cabe un ancho dado
function espacioLibre(w, E, ancho) {
  const s = (x, z) => (x - E.O[0]) * E.u[0] + (z - E.O[1]) * E.u[1];
  const occ = [];
  for (const m of modelo.modulos) {
    const dr = Math.abs((((+m.rotacion || 0) - E.rot) % 360 + 360) % 360);
    if (Math.min(dr, 360 - dr) > 1 || +m.elevacion > 60 || Math.abs(+m.x * w.n[0] + +m.z * w.n[1] - E.linea) > 60) continue;
    const a = s(+m.x, +m.z); occ.push([a, a + +m.ancho]);
  }
  for (const v of vanosDe(w)) if (VANOS[v.tipo].puerta || v.antepecho < 60) occ.push([v.desde, v.desde + v.ancho]);
  occ.sort((p, q) => p[0] - q[0]);
  let x = 0;
  for (const [a, b] of occ) { if (a - x >= ancho) return x; x = Math.max(x, b); }
  return w.largo - x >= ancho ? x : Math.max(0, (w.largo - ancho) / 2);
}
$('#artefactos').addEventListener('click', (e) => { const t = e.target.closest('[data-artefacto]')?.dataset.artefacto; if (t) agregarArtefacto(t); });

// ----- electrodomésticos sueltos (refrigeradores, microondas…): modelo.objetos
const objeto = (id) => (modelo.objetos || []).find((o) => o.id === id);
// Superficies donde se puede apoyar algo en el punto (x, z): piso, cubiertas y secciones abiertas (su base y repisas)
function apoyosEn(x, z) {
  const out = [{ y: 0, nombre: 'Piso' }];
  for (const m of modelo.modulos) {
    if (m.artefacto) continue;
    const [lx, lz] = girar(x - +m.x, z - +m.z, -(+m.rotacion || 0)), T = tablero(m), H = +m.alto, e = +m.elevacion || 0;
    if (m.cubierta) { const c = cubiertaDe(m); if (lx >= c.x0 && lx <= c.x1 && lz >= c.z0 && lz <= c.z1) out.push({ y: e + H + espesorCub(m), nombre: `Cubierta de ${m.nombre}` }); }
    if (lx < 0 || lx > +m.ancho || lz < 0 || lz > +m.profundidad) continue;
    if (!m.cubierta && m.tipo !== 'aereo' && !m.aereo && !m.artefacto) out.push({ y: e + H, nombre: `Sobre ${m.nombre}` });
    for (const c of celdas(m)) {
      if (c.tipo !== 'abierto' || lx < c.x0 || lx > c.x1) continue;
      const baseMueble = c.y0 <= Zde(m) + .05;
      const piso = baseMueble ? (Array.isArray(m.quitar) && m.quitar.includes('piso') ? Zde(m) : Zde(m) + T) : c.y0 + T / 2;
      out.push({ y: e + piso, nombre: `Sección abierta de ${m.nombre}` });
      nivelesRepisa(c).forEach((y, i) => out.push({ y: e + y + T / 2, nombre: `Repisa ${i + 1} de ${m.nombre}` }));
    }
  }
  return out.sort((a, b) => a.y - b.y);
}
// Al moverlo, queda sobre la superficie más alta que tenga debajo sin pasar por encima de donde estaba
// Se mueve libre (dueño, 2026-12-11): los de mesa (microondas, horno, cafetera…) toman la base que tengan debajo y, si no
// hay, quedan en el piso hasta que se les elige una sección.
function apoyar(o) {
  const def = OBJETOS[o.tipo];
  if (def?.apoyo === 'techo') return true; // cuelga del techo: se queda a su altura
  let ap = apoyosEn(+o.x, +o.z);
  if (def?.apoyo === 'mesa' && ap.length > 1) ap = ap.filter((a) => a.y > 0);
  const bajo = ap.filter((a) => a.y <= (+o.elevacion || 0) + 1), elegido = bajo.length ? bajo[bajo.length - 1] : ap[0];
  o.elevacion = r1(elegido ? elegido.y : 0);
  return true;
}
function agregarObjeto(tipo) {
  const def = OBJETOS[tipo]; if (!def) return;
  const o = { id: uid('o'), tipo, nombre: def.nombre, ancho: def.ancho, alto: def.alto, fondo: def.fondo, x: 0, z: 0, elevacion: 0, rotacion: 0 };
  const m = sel?.m && modulo(sel.m);
  const mc = def.apoyo === 'mesa' ? (m?.cubierta ? m : modelo.modulos.find((x) => x.cubierta && !x.artefacto)) : null;
  if (def.apoyo === 'techo') { // lámpara colgante: sobre la cubierta del mueble elegido (o la primera), a 75 cm de ella
    const mt = m?.cubierta ? m : modelo.modulos.find((x) => x.cubierta && !x.artefacto) || m;
    const techo = +modelo.espacio?.alto || 240;
    if (mt) { const c = mt.cubierta ? cubiertaDe(mt) : { x0: 0, x1: +mt.ancho, z0: 0, z1: +mt.profundidad }, [dx, dz] = girar((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, +mt.rotacion || 0); o.x = r1(+mt.x + dx); o.z = r1(+mt.z + dz); o.elevacion = r1(+mt.elevacion + +mt.alto + (mt.cubierta ? CT : 0) + 75); }
    else o.elevacion = 150;
    o.cable = r1(Math.max(0, techo - o.elevacion - def.alto));
  } else if (mc) { // sobre una cubierta: centrado, mirando hacia el frente del mueble
    const c = cubiertaDe(mc), [dx, dz] = girar((c.x0 + c.x1) / 2, (c.z1 - def.fondo / 2 - 4), +mc.rotacion || 0);
    o.x = r1(+mc.x + dx); o.z = r1(+mc.z + dz); o.rotacion = +mc.rotacion || 0; o.elevacion = r1(+mc.elevacion + +mc.alto + espesorCub(mc));
  } else if (def.apoyo !== 'piso' && m && !m.artefacto) { // con un mueble elegido: delante de él, y se ofrecen sus secciones
    const [dx, dz] = girar(+m.ancho / 2, +m.profundidad + def.fondo / 2 + 10, +m.rotacion || 0);
    o.x = r1(+m.x + dx); o.z = r1(+m.z + dz); o.rotacion = +m.rotacion || 0;
  } else {
    const i = muroParaVano(), w = i != null ? murosDe(modelo.espacio)[i] : null;
    if (w && !w.oculto) { // en el primer espacio libre del muro, con la espalda contra él
      const E = ejeMuro(w), s = espacioLibre(w, E, def.ancho) + def.ancho / 2;
      o.x = r1(E.O[0] + s * E.u[0] + w.n[0] * (def.fondo / 2 + 1)); o.z = r1(E.O[1] + s * E.u[1] + w.n[1] * (def.fondo / 2 + 1)); o.rotacion = E.rot;
    } else { const L = limites(modelo, { conMuros: false }); o.x = r1(L.x1 + def.ancho / 2 + 5); o.z = r1(def.fondo / 2); }
  }
  cambiar((d) => { d.objetos = [...(d.objetos || []), o]; });
  sel = { tipo: 'objeto', o: o.id }; render();
  aviso(`${def.nombre} agregado${mc ? ` sobre la cubierta de «${mc.nombre}»` : ''}. Muévelo en Planta o Frente; sus medidas se cambian en el panel.`);
  if (!mc && def.apoyo !== 'piso' && def.apoyo !== 'techo' && m) proponerSitios(o.id);
}
// Al soltar un electrodoméstico o bidón a menos de 50 cm de un mueble: elegir en cuál de sus secciones queda
function proponerSitios(id, ev) {
  cerrarPopMat();
  const o = objeto(id); if (!o || OBJETOS[o.tipo]?.apoyo !== 'mesa' && OBJETOS[o.tipo]?.apoyo !== 'libre') return;
  const grupos = cercanos(modelo, o).map(({ m }) => ({ m, l: sitiosDe(modelo, m) })).filter((g) => g.l.length);
  if (!grupos.length) return;
  const div = document.createElement('div');
  div.className = 'ed-popmat ed-sitios';
  div.innerHTML = `<p><span>¿Dónde queda <b>${esc(o.nombre)}</b>?</span></p>
    ${grupos.map((g, i) => `<p class="sub">${esc(g.m.nombre)}</p>${g.l.map((s, j) => {
      const mal = noCabe(s, o);
      return `<button type="button" data-p="${i}.${j}">${esc(s.nombre)} <small>a ${cm((+g.m.elevacion || 0) + s.y)} cm del piso</small>${mal ? `<small class="mal">No cabe: ${esc(mal)}</small>` : ''}</button>`;
    }).join('')}`).join('')}
    <button type="button" data-p="no">Dejarlo donde está</button>`;
  document.body.append(div); popMat = div;
  const r = div.getBoundingClientRect(), x = ev ? ev.clientX + 12 : innerWidth / 2 - r.width / 2, y = ev ? ev.clientY + 12 : 90;
  div.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`;
  div.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
  div.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    cerrarPopMat();
    if (b.dataset.p === 'no') return;
    const [i, j] = b.dataset.p.split('.').map(Number), { m, l } = grupos[i], s = l[j];
    cambiar((d) => { const k = (d.objetos || []).find((q) => q.id === id); if (k) Object.assign(k, ubicarEn(m, s, k)); });
    aviso(`${o.nombre}: ${s.nombre.toLowerCase()} de «${m.nombre}».${/puerta|cajón|Carro/.test(s.nombre) ? ' Queda dentro: en 3D toca la puerta o el cajón para verlo.' : ''}`);
  });
}
$('#objetos').addEventListener('click', (e) => { const t = e.target.closest('[data-objeto]')?.dataset.objeto; if (t) agregarObjeto(t); });
function cambiarObjeto(f) { const id = sel.o; cambiar((d) => { const o = (d.objetos || []).find((x) => x.id === id); if (o) f(o); }); }
function cambiarArtefacto(f) {
  const s = { ...sel };
  cambiar((d) => { sel = s; const m = d.modulos.find((x) => x.id === s.m), a = m?.artefactos?.find((x) => x.id === s.a); if (a) f(a, m, cubiertaDe(m)); });
}

// Lavaplatos o encimera en el esquinero: de frente al lado 1, al lado 2 o girado en el rincón (dueño, 2026-11-25).
// Busca el primer lugar de ese tramo donde se apoya completo sobre la L.
function posicionEnL(pos) {
  const s = { ...sel }, m0 = modulo(s.m), a = m0 && artefactosDe(m0).find((x) => x.id === s.a); if (!a || m0.tipo !== 'esquinero') return;
  const izq = m0.esquina === 'izq', [A, Bz] = zonasCubierta(m0), sg = izq ? 1 : -1;
  const mundo = ([lx, lz]) => { const [dx, dz] = girar(lx, lz, +m0.rotacion || 0); return [+m0.x + dx, +m0.z + dz]; };
  const cand = [];
  const ent = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  if (pos === 'lado1') { // a lo largo del brazo 1, a 5 cm del canto, partiendo del medio del tramo sin rincón
    const xa = izq ? Bz.x1 : A.x0, xb = izq ? A.x1 : Bz.x0, z = A.z1 - 5 - a.fondo / 2;
    for (const t of ent(40).sort((p, q) => Math.abs(p - .5) - Math.abs(q - .5))) cand.push([[xa + (xb - xa) * t, z], 0]);
  } else if (pos === 'lado2') { // a lo largo del brazo 2, de frente a él
    const x = izq ? Bz.x1 - 5 - a.fondo / 2 : Bz.x0 + 5 + a.fondo / 2;
    for (const t of ent(40)) cand.push([[x, A.z0 + (Bz.z1 - A.z0) * t], sg * 90]);
    cand.sort((p, q) => Math.abs(p[0][1] - (Bz.z0 + Bz.z1) / 2) - Math.abs(q[0][1] - (Bz.z0 + Bz.z1) / 2));
  } else { // en el rincón: sobre la diagonal, desde la esquina de los muros hacia afuera, el primero que cabe
    const c0 = [izq ? A.x0 : A.x1, A.z0], c1 = [izq ? Bz.x1 : Bz.x0, A.z1];
    for (const t of ent(100)) cand.push([[c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t], sg * 45]);
  }
  let ok = null;
  cambiar((d) => {
    for (const [p, giro] of cand) { const [wx, wz] = mundo(p); const mid = moverArtefacto(d, s.m, s.a, wx, wz, giro); if (mid) { ok = mid; break; } }
  });
  if (!ok) aviso('No cabe en esa posición: achica el artefacto o agranda la cubierta.');
  sel = { ...s, m: ok || s.m }; render();
}

function cambiarVano(f) {
  const s = { ...sel };
  cambiar((d) => { sel = s; const x = vanoSel(d); if (!x) return; f(x.raw, x.w, VANOS[x.raw.tipo] || VANOS.vano); });
}
const proyS = (W, x, z) => (x - W.O[0]) * W.u[0] + (z - W.O[1]) * W.u[1]; // posición a lo largo del muro
function enMuro(m, W) {
  const dr = Math.abs((((+m.rotacion || 0) - W.rot) % 360 + 360) % 360);
  if (Math.min(dr, 360 - dr) > 1) return false; // no mira hacia afuera de este muro
  const t = +m.x * W.n[0] + +m.z * W.n[1];
  if (Math.abs(t - W.linea) > 60) return false; // demasiado lejos del muro (ej. una isla)
  const s = proyS(W, +m.x, +m.z);
  return s + +m.ancho > -5 && s < W.largo + 5;
}
// Posición horizontal del mueble en la vista Frente
const xF = (m) => { const W = vista === 'frente' && muroActivo(); return W ? proyS(W, +m.x, +m.z) : +m.x; };
// Mover a lo largo de la vista Frente (en un muro: siguiendo el muro)
function moverFrente(m, dx) {
  const W = vista === 'frente' && muroActivo();
  if (W) { m.x = +m.x + dx * W.u[0]; m.z = +m.z + dx * W.u[1]; } else m.x = +m.x + dx;
}
// Electrodomésticos en la vista Frente, con su posición horizontal fx (centro) en coordenadas de la vista
function objetosFrente() {
  if (aislado) return [];
  const W = muroActivo();
  if (!W) return sel?.m && sel.tipo !== 'muro' && modulo(sel.m) ? [] : (modelo.objetos || []).map((o) => ({ ...o, fx: +o.x }));
  return (modelo.objetos || []).map((o) => ({ ...o, fx: proyS(W, +o.x, +o.z), t: +o.x * W.n[0] + +o.z * W.n[1] - W.linea }))
    .filter((o) => o.t > -5 && o.t < 120 && o.fx + o.ancho / 2 > -5 && o.fx - o.ancho / 2 < W.largo + 5);
}
// «Ver solo este mueble» (dueño, 2026-11-28): el mueble y, si es un esquinero, las secciones de sus lados (anexos).
// En Frente se ve uno a la vez: el que está elegido dentro del grupo (así la sección se divide como un basal).
const grupoAislado = () => {
  const m = modulo(aislado); if (!m) { aislado = null; return []; }
  const e = m.anexo ? modulo(m.anexo.esq) || m : m;
  const g = aisladoG && m.grupo ? grupoDe(m) : [e, ...modelo.modulos.filter((x) => x.anexo?.esq === e.id)]; // el grupo completo ya incluye las secciones
  const otros = g.map((x) => x.union && modulo(x.union.con)).filter((x) => x && !g.includes(x)); // quien comparte compartimento
  return [...g, ...otros];
};
// ¿El grupo tiene más muebles que el esquinero y sus secciones? (entonces se ofrece «Ver solo este grupo»)
const grupoConOtros = (m) => { if (!m?.grupo) return false; const e = m.anexo ? m.anexo.esq : m.id; return grupoDe(m).some((x) => x.id !== e && x.anexo?.esq !== e && x.id !== m.id); };
function modulosFrente() {
  if (aislado) { const g = grupoAislado(), s = g.find((x) => x.id === sel?.m); return g.length ? [s || g[0]] : []; }
  const W = muroActivo();
  if (W) return modelo.modulos.filter((m) => enMuro(m, W));
  const s = sel && sel.tipo !== 'muro' ? modulo(sel.m) : null;
  return s ? [s] : modelo.modulos;
}
// Vista «Abajo»: el mueble seleccionado visto desde el piso (sin girar), para ver y ajustar el marco del zócalo
const moduloInferior = () => { const m = sel?.m && modulo(sel.m); return m && !m.artefacto ? m : null; };
function modeloVista() {
  if (aislado && (vista === '3d' || vista === 'planta') && !v34) { const g = grupoAislado(); if (g.length) return { ...modelo, espacio: null, objetos: [], modulos: g }; }
  if (vista === 'inferior') { const m = moduloInferior(); return { ...modelo, espacio: null, objetos: [], modulos: m ? [{ ...m, x: 0, z: 0, rotacion: 0, elevacion: 0 }] : [] }; }
  if (vista !== 'frente') return modelo;
  const W = muroActivo();
  return {
    ...modelo,
    // el muro activo solo sirve para encuadrar (no se dibuja en 3D)
    espacio: W ? { alto: W.alto, puntos: [{ x: 0, z: 0 }, { x: W.largo, z: 0 }], muros: [{ alto: W.alto }] } : null,
    modulos: modulosFrente().map((m) => ({ ...m, x: xF(m), rotacion: 0, z: 0 })),
    objetos: objetosFrente().map((o) => ({ ...o, x: o.fx, z: W ? o.t : +o.fondo / 2, rotacion: W ? (+o.rotacion || 0) - W.rot : 0 })),
  };
}
function opcionesMuroFrente() {
  const s = $('#muro-frente'), ws = murosDe(modelo.espacio).filter((w) => !w.oculto);
  s.hidden = vista !== 'frente' || !ws.length || !!aislado; // con «solo este mueble» no se elige muro
  s.innerHTML = `<option value="">Mueble seleccionado / todos</option>${ws.map((w) => `<option value="${w.i}"${muroFrente === w.i ? ' selected' : ''}>Muro ${w.i + 1}${w.etiqueta ? ' · ' + esc(w.etiqueta) : ''} · ${cm(w.largo)} cm</option>`).join('')}`;
}
$('#muro-frente').addEventListener('change', (e) => {
  muroFrente = e.target.value === '' ? null : +e.target.value;
  if (sel?.tipo === 'muro') sel = null;
  render(); encuadrar(true);
});
// Moverse por el entorno en 3D (dueño, 2026-11-25): hasta 3 m del centro con clic derecho o las flechas en pantalla.
// No en Planta, Frente ni en la vista 3/4 fija. Ajustar el radio aquí después de probarlo.
const RADIO_PAN = 300;
let panActual = -1;
// ===================== revisión de la cocina (dueño, 2026-11-27) =====================
// Marcha adelante, triángulo de trabajo, apoyos, pasillos y vanos (reglas en _data/reglas_cocina.yml, Decap). El
// panel muestra el semáforo; «Ver sugerencia» dibuja en Planta, semitransparentes, el lavaplatos y la encimera donde
// cumplen la secuencia y los apoyos; «Aplicar sugerencia» los mueve (Ctrl+Z deshace). No mueve nada solo.
let verSugerencia = false, revision = null;
const NIVEL_TXT = { rojo: 'Corregir', amarillo: 'Revisar', verde: 'Bien', info: 'Sugerencia', na: 'No aplica' };
function revisarCocina() {
  try { const ev = evaluarCocina(modelo, window.REGLAS_COCINA, { personas: modelo.personas_cocina }); revision = { ev, sug: sugerirOrden(modelo, window.REGLAS_COCINA, ev) }; }
  catch (e) { console.warn('Revisión de la cocina:', e); revision = null; }
  return revision;
}
function pintarRevision() {
  const box = $('#revision'); if (!box) return;
  const r = revision; if (!r) { box.innerHTML = '<p class="ed-ayuda">No se pudo revisar la cocina.</p>'; return; }
  const { ev, sug } = r, orden = { rojo: 0, amarillo: 1, info: 2, verde: 3, na: 4 };
  const lista = ev.reglas.map((x, i) => ({ ...x, i })).sort((a, b) => orden[a.nivel] - orden[b.nivel]);
  const fila = (x) => `<button type="button" class="ed-rev ed-rev-${x.nivel}" data-rev="${x.i}" title="${esc(x.ayuda)}"><i></i><span><b>${esc(x.nombre)}</b> <small class="ed-rev-nivel">${NIVEL_TXT[x.nivel]}</small><br><small>${esc(x.valor)}</small>${x.nivel === 'rojo' || x.nivel === 'amarillo' ? `<small class="ed-rev-ayuda">${esc(x.ayuda)}</small>` : ''}</span></button>`;
  const vivas = lista.filter((x) => x.nivel !== 'na'), na = lista.filter((x) => x.nivel === 'na');
  box.innerHTML = `<p class="ed-rev-resumen">${ev.rojos ? `<span class="r">${ev.rojos} por corregir</span>` : ''}${ev.amarillos ? `<span class="a">${ev.amarillos} por revisar</span>` : ''}<span class="v">${ev.verdes} bien</span></p>
    <label class="ed-campo">Personas que cocinan<select data-rev-personas>${[1, 2].map((n) => `<option value="${n}"${(+modelo.personas_cocina || +window.REGLAS_COCINA?.personas_cocina || 1) === n ? ' selected' : ''}>${n === 1 ? '1 persona' : '2 personas'}</option>`).join('')}</select></label>
    ${sug.length ? `<div class="ed-botones"><button type="button" data-rev-ver class="${verSugerencia ? 'ed-primario' : ''}">${verSugerencia ? 'Ocultar sugerencia' : 'Ver sugerencia en Planta'}</button><button type="button" data-rev-aplicar>Aplicar sugerencia</button></div><p class="ed-ayuda">La sugerencia mueve el lavaplatos y la encimera para cumplir la marcha adelante y los apoyos. En Planta se ve semitransparente sobre tus muebles; no cambia nada hasta que la apliques.</p>` : ''}
    <div class="ed-rev-lista">${vivas.map(fila).join('')}</div>
    ${na.length ? `<details class="ed-rev-na"><summary>No aplica (${na.length})</summary>${na.map(fila).join('')}</details>` : ''}
    <p class="ed-ayuda">Las medidas se ajustan en /admin → Ajustes → Reglas de diseño de cocina. Toca una regla para ver las piezas.</p>
    ${htmlRecorrido()}`;
}
$('#revision')?.addEventListener('click', (e) => {
  if (e.target.closest('[data-rev-ver]')) { verSugerencia = !verSugerencia; if (verSugerencia && vista !== 'planta') setVista('planta'); else render(); return; }
  if (e.target.closest('[data-rev-aplicar]')) {
    const sug = revision?.sug || []; if (!sug.length) return;
    let n = 0; cambiar((d) => { for (const s of sug) if (moverArtefacto(d, s.ref.m, s.ref.a, s.wx, s.wz)) n++; });
    verSugerencia = false; aviso(n ? `Apliqué la sugerencia: moví ${n === 1 ? 'un artefacto' : `${n} artefactos`} (Ctrl+Z deshace).` : 'No se pudo mover: revisa que haya cubierta donde va.'); return;
  }
  const b = e.target.closest('[data-rev]'); if (!b) return;
  const x = revision?.ev.reglas[+b.dataset.rev], ref = x?.refs?.[0]; if (!ref) return;
  sel = ref.o ? { tipo: 'objeto', o: ref.o } : ref.a ? { tipo: 'artefacto', m: ref.m, a: ref.a } : { tipo: 'modulo', m: ref.m };
  render();
});
$('#revision')?.addEventListener('change', (e) => {
  const s = e.target.closest('[data-rev-personas]'); if (!s) return;
  cambiar((d) => { d.personas_cocina = +s.value === 2 ? 2 : 1; });
});
// ===================== paso y aperturas (dueño, 2026-12-10) =====================
// recorrido.js revisa si se puede pasar con todo abierto y por dónde se camina. Lo nuevo aparece como notificación
// arriba a la derecha y se desvanece solo; la lista completa queda en «Revisión de la cocina». Solo avisa. Los
// recorridos no se dibujan aquí (dueño, 2026-12-10): van en la hoja de recorrido de los planos.
let paso = { clave: '', r: null }, pasoT = 0, pasoVistos = new Set(), pasoMarca = '';
function programarPaso() {
  const clave = JSON.stringify([proyActual?.id || '', modelo.modulos, modelo.espacio, modelo.objetos, modelo.recorrido]);
  if (clave === paso.clave) return;
  paso.clave = clave; clearTimeout(pasoT);
  pasoT = setTimeout(() => {
    try { paso.r = revisarRecorrido(modelo, window.REGLAS_COCINA); }
    catch (e) { console.warn('Paso y aperturas:', e); paso.r = null; }
    const A = paso.r?.avisos || [], nuevos = A.filter((a) => (a.nivel !== 'info' || a.siempre) && !pasoVistos.has(a.id));
    pasoVistos = new Set(A.map((a) => a.id));
    if (pasoMarca && !pasoVistos.has(pasoMarca)) pasoMarca = '';
    nuevos.slice(0, 3).forEach(notificar);
    if (nuevos.length > 3) notificar({ id: '', nivel: 'amarillo', texto: `Y ${nuevos.length - 3} avisos más en «Revisión de la cocina».` });
    pintarRevision();
    if (vista === 'planta') dibujarPlano();
  }, 700);
}
function notificar(a) {
  const caja = $('#avisos'); if (!caja) return;
  const t = document.createElement('button');
  t.type = 'button'; t.className = `ed-nota ed-nota-${a.nivel}`; t.textContent = a.texto;
  let reloj = 0;
  const irse = (ms) => { clearTimeout(reloj); reloj = setTimeout(() => { t.classList.add('fuera'); setTimeout(() => t.remove(), 600); }, ms); };
  t.addEventListener('mouseenter', () => { clearTimeout(reloj); t.classList.remove('fuera'); }); // mientras se lee, no se va
  t.addEventListener('mouseleave', () => irse(2500));
  t.addEventListener('click', () => { t.remove(); if (a.id) marcarPaso(a.id, true); });
  caja.append(t); irse(7000);
}
function marcarPaso(id, siempre) {
  const a = paso.r?.avisos.find((x) => x.id === id); if (!a) return;
  pasoMarca = !siempre && pasoMarca === id ? '' : id;
  if (pasoMarca && a.ref) sel = a.ref.vano ? { tipo: 'vano', i: a.ref.vano.i, v: a.ref.vano.v } : a.ref.o ? { tipo: 'objeto', o: a.ref.o } : { tipo: 'modulo', m: a.ref.m };
  if (pasoMarca && vista !== 'planta') setVista('planta'); else render();
}
function htmlRecorrido() {
  const r = paso.r, rec = modelo.recorrido || {};
  const campo = (k, t) => `<label class="ed-campo">${t}<input type="number" min="0" max="150" step="1" inputmode="numeric" data-paso="${k}" value="${esc(rec[k] ?? '')}" placeholder="sin medida"></label>`;
  const elegir = (k, t) => `<label class="ed-campo">${t}<select data-paso="${k}"><option value="">Sin elegir</option>${modelo.modulos.filter((m) => !m.artefacto && !m.anexo && (+m.elevacion || 0) < 100).map((m) => `<option value="${esc(m.id)}"${rec[k] === m.id ? ' selected' : ''}>${esc(m.nombre || 'Mueble')}</option>`).join('')}</select></label>`;
  const A = r?.avisos || [], falta = [...(r?.faltan || [])];
  return `<div class="ed-paso"><p class="ed-paso-titulo">Paso y aperturas</p>
    ${campo('horno', 'Puerta del horno abierta (cm)')}${campo('lavavajillas', 'Puerta del lavavajillas abierta (cm)')}
    ${falta.length ? `<p class="ed-ayuda ed-paso-falta">Falta la medida de ${falta.map((f) => (f === 'horno' ? 'la puerta del horno' : 'la puerta del lavavajillas')).join(' y de ')}: sin ella no se revisa.</p>` : ''}
    ${!r ? '<p class="ed-ayuda">Revisando…</p>' : A.length ? `<div class="ed-rev-lista">${A.map((a) => `<button type="button" class="ed-rev ed-rev-${a.nivel}${pasoMarca === a.id ? ' marcado' : ''}" data-paso-ver="${esc(a.id)}"><i></i><span><small>${esc(a.texto)}</small></span></button>`).join('')}</div>` : '<p class="ed-ayuda">Se puede pasar y abrir todo sin problemas.</p>'}
    <details class="ed-rev-na"><summary>Puestos de las rutinas</summary>${elegir('despensa', 'Despensa')}${elegir('vajillero', 'Vajillero')}${elegir('servir', 'Dónde se sirve')}</details></div>`;
}
$('#revision')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-paso-ver]'); if (b) marcarPaso(b.dataset.pasoVer);
});
$('#revision')?.addEventListener('change', (e) => {
  const c = e.target.closest('[data-paso]'); if (!c) return;
  const k = c.dataset.paso, v = c.tagName === 'SELECT' ? c.value : Math.min(150, Math.max(0, Math.round(+c.value || 0)));
  cambiar((d) => {
    const rec = { ...(d.recorrido || {}) };
    if (v) rec[k] = v; else delete rec[k];
    if (Object.keys(rec).length) d.recorrido = rec; else delete d.recorrido;
  });
});

// ===================== revisión de aperturas (dueño, 2026-12-07) =====================
// Cada puerta, cajón y repisa se abre «por dentro» como un sólido (fisica.js). Lo que no abre completo se avisa aquí y
// en el panel del mueble, con la medida que falta y cómo cambiar la apertura. No mueve nada solo.
let fisica = { clave: '', hechos: '', fallas: [], partes: 0 }, fisicaT = 0;
function programarFisica() {
  const clave = JSON.stringify([modelo.modulos, modelo.espacio, modelo.objetos]);
  if (clave === fisica.clave) return;
  fisica.clave = clave; clearTimeout(fisicaT); fisicaT = setTimeout(() => revisarAperturas(clave), 700);
}
function revisarAperturas(clave) {
  const copia = JSON.parse(JSON.stringify(modelo)), M = mats(), fallas = [];
  const cola = copia.modulos.filter((m) => !m.artefacto && !m.anexo?.brazo); // el brazo va con su esquinero
  let partes = 0;
  const paso = (i) => { // un mueble a la vez, para no trabar la pantalla
    if (clave !== fisica.clave) return;
    if (i >= cola.length) { fisica = { clave, hechos: clave, fallas, partes }; pintarFisica(); return; }
    try { const r = revisarModulo(copia, cola[i].id, M); partes += r.partes; fallas.push(...r.fallas.map((f) => ({ ...f, mueble: cola[i].nombre || 'Mueble' }))); }
    catch (e) { console.warn('Revisión de aperturas:', cola[i].id, e); }
    fisicaT = setTimeout(() => paso(i + 1), 0);
  };
  paso(0);
}
function filaFalla(f, i, conMueble) {
  const x = textoFalla(f), rojo = f.logra < (f.gira ? 80 : f.total * .6);
  return `<div class="ed-falla ed-rev-${rojo ? 'rojo' : 'amarillo'}"><i></i><span>${conMueble ? `<b>${esc(f.mueble)}</b><br>` : ''}<small>${esc(x.que)}</small><small class="ed-rev-ayuda">${esc(x.arreglo)}</small>
    <span class="ed-botones">${conMueble ? `<button type="button" data-fis-ver="${i}">Ver el mueble</button>` : ''}${f.bisagra ? `<button type="button" data-fis-bis="${i}">Bisagras a la ${f.bisagra}</button>` : ''}${f.tope ? `<button type="button" data-fis-tope="${i}">Poner tope a ${f.tope}°</button>` : ''}</span></span></div>`;
}
function pintarFisica() {
  const box = $('#fisica'), mio = $('#fisica-sel'); if (!box || !mio) return;
  if (!fisica.hechos) { box.innerHTML = '<p class="ed-ayuda">Revisando…</p>'; mio.innerHTML = ''; return; }
  const F = fisica.fallas;
  box.innerHTML = `<p class="ed-rev-resumen">${F.length ? `<span class="r">${F.length} ${F.length === 1 ? 'no abre completo' : 'no abren completo'}</span>` : ''}<span class="v">${fisica.partes - F.length} abren bien</span></p>
    <div class="ed-rev-lista">${F.map((f, i) => filaFalla(f, i, true)).join('')}</div>
    <p class="ed-ayuda">Se abre cada puerta, cajón y repisa y se mira con qué topa (muebles, muros, artefactos). La puerta giratoria y las abatibles todavía no se revisan.</p>`;
  const m = sel?.m ? modulo(sel.m) : null, raiz = m?.anexo?.brazo ? m.anexo.esq : m?.id;
  const suyas = F.map((f, i) => [f, i]).filter(([f]) => f.id === raiz);
  mio.innerHTML = suyas.length ? `<div class="ed-rev-lista"><p class="ed-ayuda"><b>Aperturas de este mueble</b></p>${suyas.map(([f, i]) => filaFalla(f, i, false)).join('')}</div>` : '';
}
function accionFisica(e) {
  const b = e.target.closest('[data-fis-ver], [data-fis-bis], [data-fis-tope]'); if (!b) return;
  const f = fisica.fallas[+(b.dataset.fisVer ?? b.dataset.fisBis ?? b.dataset.fisTope)]; if (!f) return;
  const [id, , col, fila] = f.key.split('|');
  if (b.dataset.fisVer != null) { sel = { tipo: 'modulo', m: f.id }; if (vista !== '3d') setVista('3d'); else render(); return; }
  cambiar((d) => {
    const m = d.modulos.find((x) => x.id === id), fr = m && frenteDe(m, +col, +fila); if (!fr) return;
    if (b.dataset.fisBis != null) ponerBisagra(m, fr, +col, +fila, f.bisagra); else fr.tope = f.tope;
  });
  aviso(b.dataset.fisBis != null ? `Bisagras a la ${f.bisagra} (Ctrl+Z deshace).` : `Puerta con tope a ${f.tope}° (Ctrl+Z deshace).`);
}
$('#fisica')?.addEventListener('click', accionFisica);
$('#fisica-sel')?.addEventListener('click', accionFisica);
// al cambiar las bisagras, el tirador se pasa al canto que abre (el contrario)
function ponerBisagra(m, fr, col, fila, v) {
  const antes = esAbatible(fr);
  fr.bisagra = v;
  if ((antes || esAbatible(fr)) && (m.tiradores || []).some((t) => t.col === col && t.fila === fila)) rehacerTiradores(m, col, fila); // abatible: tirador horizontal
  for (const t of m.tiradores || []) if (t.col === col && t.fila === fila && ((v === 'izquierda' && +t.dx < 0) || (v === 'derecha' && +t.dx > 0))) t.dx = -t.dx;
}

function render({ panel = true } = {}) {
  revisarCocina(); // antes de dibujar: la Planta usa la sugerencia
  $('#btn-solo').setAttribute('aria-pressed', String(!!aislado));
  const panOn = vista === '3d' && !v34 ? RADIO_PAN : 0; if (panOn !== panActual) { panActual = panOn; st.panLimit(panOn); }
  const mv = modeloVista();
  if (v34 && (vista !== '3d' || !modulo(v34.id) || !geoEsquinero(modulo(v34.id)).sol)) salir34(false);
  const fo = focoEditor(); if (abiertosEd.id !== fo) abiertosEd = { id: fo, claves: [], activo: false }; // otro mueble: todo cerrado
  const abrirFoco = fo && abiertosEd.activo ? { id: fo, abiertos: abiertosEd.claves } : null;
  dibujar(st, conCliente(mv), { abrir: abrirFoco, capas: vista === 'frente' || vista === 'inferior' ? { ...capas, muros: false } : capas, mats: mats(), sel: v34 ? null : selRef(), fabricacion: true, interior: v34, pisoClic: true });
  const socio = (id) => modulo(id)?.union?.con; // quien comparte compartimento no se atenúa
  const ve = fo ? [fo, socio(fo), modulo(fo)?.anexo?.brazo ? modulo(fo).anexo.esq : null].filter(Boolean) : v34 ? [v34.id, socio(v34.id), ...modelo.modulos.filter((x) => x.anexo?.esq === v34.id).map((x) => x.id)].filter(Boolean) : null; // vista 3/4: el esquinero y sus secciones
  if (ve) st.rig.querySelectorAll('.c3-f[data-ref]').forEach((f) => { const r = f.dataset.ref; if (!ve.some((id) => r.startsWith(`${id}|`)) && !/^(muro|vano|suelo)(\||$)/.test(r)) f.classList.add('c3-tenue-ed'); }); // los demás, semitransparentes
  const fuera = fueraCliente(); // muebles que el cliente no cotiza: atenuados (siguen editables)
  if (fuera.size) st.rig.querySelectorAll('[data-ref]').forEach((f) => { if (fuera.has(f.dataset.ref.split('|')[0])) f.classList.add('c3-fuera'); });
  if (vista !== 'inferior' && (vista === 'frente' || !murosDe(modelo.espacio).length || !capas.muros)) pisoGrilla(mv); // desde abajo el piso taparía el mueble
  if (vista !== 'frente' && vista !== 'inferior') dibujarPines();
  ponerLamina(mv);
  encuadrar(false);
  dibujarPlano();
  if (panel) { arbol(); props(); pintarAcabTab(); pintarRevision(); pintarFisica(); }
  programarFisica();
  programarPaso();
  if (v34) giroAuto(); // la puerta giratoria sigue girando después de redibujar
  opcionesMuroFrente();
  verBotonSets();
  cotas3d?.pintar();
  cotasMuros?.pintar();
  flechas?.pintar();
  $('#nombre').value = modelo.nombre || '';
}

// el muro por donde entra la luz es uno solo
function ponerMuroLuz(e, i) {
  for (const q of [...(e.muros || []), ...(e.tramos || [])]) if (q) delete q.sol;
  if (i != null) metaMuro(e, i).sol = true;
}

// Vista «Lámina» del 3D, igual que en los portales (dueño, 2026-12-01): luz por el muro marcado y sombras proyectadas.
// Frente, Planta y Abajo siguen como dibujo técnico; en la vista 3/4 por dentro no hay sombras, para ver el interior
// Editor liviano (dueño, 2026-12-09): el 3D del editor es de «sólidos con contorno y color plano» (sin sombras de sol ni
// fotos de textura); la «Lámina» completa se ve en los portales. «?lamina=1» en la dirección la vuelve a encender para comparar.
const LAMINA_EN_EDITOR = /[?&]lamina=1/.test(location.search);
function ponerLamina(mv) {
  escena.classList.toggle('c3-plano', !LAMINA_EN_EDITOR);
  const lam = vista === '3d' && LAMINA_EN_EDITOR, ventana = lam ? murosDe(modelo.espacio).find((w) => w.sol) : null;
  usarLamina(modelo.espacio?.lamina); // la luz y sombra se ajustan en el portal del estudio (dueño, 2026-12-09)
  st.sol(lam ? (ventana ? solDeMuro(ventana.n) : SOL) : null);
  lienzo.classList.toggle('lamina', lam);
  if (lam && !v34) st.sombras(limites(mv, { conMuros: capas.muros }), 150); // al arrastrar, se calculan al soltar o detenerse
}

// Pines de comentarios del cliente (posición 3D en cm, igual que en el portal)
function dibujarPines() {
  for (const p of pines) {
    const d = document.createElement('div');
    d.className = `c3-pin${pinFoco === p.n ? ' foco' : ''}`;
    d.style.transform = `translate3d(${p.x}em, ${-p.y}em, ${p.z + 1}em)`;
    d.innerHTML = `<span title="Comentario ${p.n}"><b>${p.n}</b></span>`;
    st.rig.append(d);
  }
}

// Piso con grilla de 10 cm en la vista 3D
function pisoGrilla(mv = modelo) {
  const L = limites(mv);
  const f = document.createElement('div');
  f.className = 'c3-floor';
  const w = L.w + 120, d = L.d + 120;
  f.style.cssText = `width:${w}em;height:${d}em;border-radius:0;pointer-events:none;
    background:linear-gradient(rgba(236,231,221,.07) .06em, transparent .06em) 0 0 / 10em 10em,
    linear-gradient(90deg, rgba(236,231,221,.07) .06em, transparent .06em) 0 0 / 10em 10em;
    -webkit-mask: radial-gradient(closest-side, #000 55%, transparent); mask: radial-gradient(closest-side, #000 55%, transparent);
    transform: translate3d(${(L.x0 + L.x1) / 2}em, -.02em, ${(L.z0 + L.z1) / 2}em) rotateX(90deg) translate(-50%, -50%);`;
  st.rig.prepend(f);
}

// Encuadre: en Frente cabe completo a escala; en 3D, con margen para girar.
let encuadreHecho = '';
function encuadrar(forzar = true) {
  if (v34) { // vista 3/4: encuadra solo el esquinero
    const m = modulo(v34.id); if (!m) return;
    const h = huella(m), cx = (h[0][0] + h[2][0]) / 2, cz = (h[0][1] + h[2][1]) / 2;
    st.frame([cx, +m.elevacion + +m.alto / 2, cz], Math.hypot(+m.ancho, +m.profundidad, +m.alto) * 1.05, 1);
    return;
  }
  if (!forzar && encuadreHecho && (herr === 'muros' || herr === 'medir')) return; // dibujando muros o midiendo: la vista no se mueve
  const L = limites(modeloVista(), { conMuros: vista === 'frente' ? !!muroActivo() : capas.muros });
  const pv = pan2d[vista] || [0, 0]; // desplazamiento de la vista en Planta y Frente (cm)
  const clave = `${vista}|${L.x0}|${L.x1}|${L.y1}|${L.z0}|${L.z1}|${zoom}|${pv}|${lienzo.clientWidth}x${lienzo.clientHeight}`;
  if (!forzar && clave === encuadreHecho) return;
  encuadreHecho = clave;
  const Wp = lienzo.clientWidth || 800, Hp = lienzo.clientHeight || 600;
  const s0 = Math.min(Wp, Hp);
  let px; // px por cm
  if (vista === 'frente') px = Math.min(Wp / ((L.w + (aislado ? 130 : 60)) * 1.15), Hp / ((L.h + 50) * 1.15));
  else if (vista === 'planta') px = aislado ? Math.min(Wp / (L.w + 90), Hp / (L.d + 90)) * .72 : Math.min(Wp / ((L.w + 110) * 1.1), Hp / ((L.d + 110) * 1.1));
  else if (vista === 'inferior') px = Math.min(Wp / ((L.w + 70) * 1.15), Hp / ((L.d + 70) * 1.15));
  else { const diag = Math.hypot(L.w, L.h, L.d); px = Math.min(Wp, Hp) / (diag * 1.25) * 1.15; } // sin perspectiva se acerca un poco
  px *= zoom;
  if (vista === 'planta') st.frame([(L.x0 + L.x1) / 2 + pv[0], 0, (L.z0 + L.z1) / 2 + pv[1]], s0 / px, 1);
  else if (vista === 'frente') st.frame([(L.x0 + L.x1) / 2 + pv[0], L.h / 2 + 5 + pv[1], (L.z0 + L.z1) / 2], s0 / px, 1);
  else st.frame([(L.x0 + L.x1) / 2, vista === 'inferior' ? 0 : L.h / 2, (L.z0 + L.z1) / 2], s0 / px, 1);
}

// ----- vista frontal: coordenadas mundo (cm) ↔ pantalla (px)
function mapa() {
  const Wp = lienzo.clientWidth, Hp = lienzo.clientHeight, s = st.scale, c = st.center;
  return {
    s, Wp, Hp,
    X: (x) => Wp / 2 + (x - c[0]) * s,
    Y: (y) => Hp / 2 - (y - c[1]) * s,
    x: (px) => c[0] + (px - Wp / 2) / s,
    y: (py) => c[1] - (py - Hp / 2) / s,
  };
}
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
};

// ----- vista «Abajo»: coordenadas locales del mueble (x, z) ↔ pantalla. Desde abajo, la pared (z = 0) queda arriba.
function mapaInf() {
  const Wp = lienzo.clientWidth, Hp = lienzo.clientHeight, s = st.scale, c = st.center, k = signoInf();
  return { s, Wp, Hp, X: (x) => Wp / 2 + (x - c[0]) * s, Y: (z) => Hp / 2 + k * (z - c[2]) * s, x: (px) => c[0] + (px - Wp / 2) / s, z: (py) => c[2] + k * (py - Hp / 2) / s };
}
// Sentido del eje z en pantalla con la cámara mirando hacia arriba (se mide una vez con el motor)
let _signoInf = 0;
function signoInf() {
  if (_signoInf) return _signoInf;
  try { const P = st.proyeccion(); const a = P.transformPoint(new DOMPoint(0, 0, 0)), b = P.transformPoint(new DOMPoint(0, 0, 10)); _signoInf = (b.y / b.w - a.y / a.w) >= 0 ? 1 : -1; } catch (e) { _signoInf = -1; }
  return _signoInf;
}
function dibujarInferior() {
  const M = mapaInf();
  plano.setAttribute('viewBox', `0 0 ${M.Wp} ${M.Hp}`);
  plano.replaceChildren();
  const m = moduloInferior();
  if (!m) { el('text', { x: M.Wp / 2, y: M.Hp / 2, 'text-anchor': 'middle', class: 'inf-vacio' }, plano).textContent = 'Selecciona un mueble para verlo desde abajo'; return; }
  const W = +m.ancho, D = +m.profundidad, DT = fondoTotal(m), T = tablero(m), Z = Zde(m);
  const R = (x0, z0, x1, z1, attrs) => el('rect', { x: Math.min(M.X(x0), M.X(x1)), y: Math.min(M.Y(z0), M.Y(z1)), width: Math.abs(M.X(x1) - M.X(x0)), height: Math.abs(M.Y(z1) - M.Y(z0)), ...attrs }, plano);
  R(0, 0, W, DT, { class: 'inf-mueble' }); // contorno del mueble (con los frentes)
  el('text', { x: M.X(W / 2), y: M.Y(-6), 'text-anchor': 'middle', class: 'inf-txt' }, plano).textContent = 'pared (atrás)';
  el('text', { x: M.X(W / 2), y: M.Y(DT + 6) + 4, 'text-anchor': 'middle', class: 'inf-txt' }, plano).textContent = 'frente';
  if (!Z) { el('text', { x: M.X(W / 2), y: M.Y(DT / 2), 'text-anchor': 'middle', class: 'inf-txt' }, plano).textContent = 'Este mueble no lleva zócalo (alto 0)'; return; }
  const z = marcoZocalo(m, T), es = sel?.tipo === 'zocalo';
  R(z.x0 + T, z.z0 + T, z.x1 - T, z.z1 - T, { class: 'inf-mover', 'data-tipo': 'zoc-mover' }); // interior: arrastrar mueve el marco
  const lados = { f: [z.x0, z.z1 - T, z.x1, z.z1], a: [z.x0, z.z0, z.x1, z.z0 + T], i: [z.x0, z.z0, z.x0 + T, z.z1], d: [z.x1 - T, z.z0, z.x1, z.z1] };
  for (const [l, [a, b, c, d]] of Object.entries(lados)) R(a, b, c, d, { class: `inf-lado${es ? ' sel' : ''}`, 'data-tipo': 'zoc-lado', 'data-lado': l });
  if (m.tipo !== 'esquinero') for (const p of z.placas) { // placas de cada cara, por fuera del pino (dueño, 2026-11-29)
    const hex = MEL.find((x) => x.id === p.v.replace(/^(durolac|liston):/, ''))?.hex || '#c8a878';
    R(p.x0, p.z0, p.x1, p.z1, { class: 'inf-placa', style: `fill:${hex};stroke:${hex}` });
  }
  // cotas: retiros del marco a los bordes del cuerpo (se pueden escribir)
  const g = el('g', { class: 'cota' }, plano);
  const cota = (x1, z1, x2, z2, v, k) => {
    if (v < .05) return;
    el('line', { x1: M.X(x1), y1: M.Y(z1), x2: M.X(x2), y2: M.Y(z2) }, g);
    el('text', { x: (M.X(x1) + M.X(x2)) / 2 + (z1 === z2 ? 0 : 6), y: (M.Y(z1) + M.Y(z2)) / 2 + (z1 === z2 ? -6 : 4), 'text-anchor': z1 === z2 ? 'middle' : 'start', class: 'editable', 'data-cota': k, 'data-m': m.id }, g).textContent = cm(v);
  };
  const zm = (z.z0 + z.z1) / 2, xm = (z.x0 + z.x1) / 2;
  cota(0, zm, z.x0, zm, z.izq, 'zocalo_izq'); cota(z.x1, zm, W, zm, z.der, 'zocalo_der');
  cota(xm, 0, xm, z.z0, z.atras, 'zocalo_atras'); cota(xm, z.z1, xm, D, z.frente, 'zocalo_retiro');
  el('text', { x: M.X(xm), y: M.Y(zm) + 4, 'text-anchor': 'middle', class: 'inf-txt' }, plano).textContent = `zócalo ${cm(z.x1 - z.x0)} × ${cm(z.z1 - z.z0)} · alto ${cm(Z)}`;
}
// Zonas del muro visto de frente, rellenas con su material (el mismo dibujo del 3D, a escala)
function zonasFrente(W, M) {
  const ZS = zonasMuro(modelo.espacio, W.i, W.largo, W.alto), defs = el('defs', {}, plano);
  for (const Z of ZS) {
    let fill = 'transparent';
    if (Z.acabado) {
      const a = normalizarAcab(Z.acabado), t = a.patron === 'liso' ? null : mosaico(a);
      if (!t) fill = a.color;
      else {
        const id = `pz${W.i}-${Z.z}`, pat = el('pattern', { id, patternUnits: 'userSpaceOnUse', x: M.X(0), y: M.Y(0), width: t.w * M.s, height: t.h * M.s }, defs);
        el('image', { href: `data:image/svg+xml,${encodeURIComponent(t.svg)}`, width: t.w * M.s, height: t.h * M.s, preserveAspectRatio: 'none' }, pat);
        fill = `url(#${id})`;
      }
    }
    const esSel = sel?.tipo === 'muro' && sel.i === W.i && (Z.dividido ? sel.z === Z.z : sel.z == null);
    el('rect', { x: M.X(Z.x0), y: M.Y(Z.y1), width: (Z.x1 - Z.x0) * M.s, height: (Z.y1 - Z.y0) * M.s, fill, class: `zona-muro${esSel ? ' sel' : ''}`, 'data-tipo': 'zona-muro', 'data-i': W.i, ...(Z.dividido ? { 'data-z': Z.z } : {}) }, plano);
    if (Z.dividido) el('text', { x: M.X(Z.x0) + 6, y: M.Y(Z.y0) - 6, class: 'zona-muro-txt' }, plano).textContent = `Zona ${Z.z + 1}`;
  }
}
function dibujarPlano() {
  if (vista === 'planta') return planta.dibujar();
  if (vista === 'inferior') return dibujarInferior();
  if (vista !== 'frente') return;
  const M = mapa();
  plano.setAttribute('viewBox', `0 0 ${M.Wp} ${M.Hp}`);
  plano.replaceChildren();
  // grilla cada 10 cm (más marcada cada 50)
  const g = el('g', { class: 'grilla' }, plano);
  const xa = Math.floor(M.x(0) / 10) * 10, xb = M.x(M.Wp), ya = Math.floor(M.y(M.Hp) / 10) * 10, yb = M.y(0);
  for (let x = xa; x <= xb; x += 10) el('line', { x1: M.X(x), y1: 0, x2: M.X(x), y2: M.Hp, class: x % 50 === 0 ? 'g50' : null }, g);
  for (let y = ya; y <= yb; y += 10) el('line', { x1: 0, y1: M.Y(y), x2: M.Wp, y2: M.Y(y), class: y % 50 === 0 ? 'g50' : null }, g);
  el('line', { x1: 0, y1: M.Y(0), x2: M.Wp, y2: M.Y(0), class: 'piso' }, plano);
  referencias.pintar(plano, M, 'frente'); // foto o plano del cliente, a escala
  const W = muroActivo();
  // muro con acabado (azulejo, pintura): los muebles y electrodomésticos se rellenan con el oscuro del editor para que se
  // vean encima (dueño, 2026-11-26); sin acabado siguen transparentes, así se ve la foto de referencia debajo
  plano.classList.toggle('con-acabado', !!W && capas.acabados !== false && zonasMuro(modelo.espacio, W.i, W.largo, W.alto).some((z) => z.acabado));
  if (W) { // contorno del muro que se está viendo, con su largo
    if (capas.acabados !== false) zonasFrente(W, M);
    el('rect', { x: M.X(0), y: M.Y(W.alto), width: W.largo * M.s, height: W.alto * M.s, class: 'muro-frente' }, plano);
    el('text', { x: M.X(0) + 8, y: M.Y(W.alto) + 18, class: 'muro-frente-txt' }, plano).textContent = `Muro ${W.i + 1}${W.etiqueta ? ' · ' + W.etiqueta : ''} · ${cm(W.largo)} × ${cm(W.alto)} cm`;
    for (const v of vanosDe(W)) {
      const esSel = sel?.tipo === 'vano' && sel.i === W.i && sel.v === v.id;
      el('rect', { x: M.X(v.desde), y: M.Y(v.antepecho + v.alto), width: v.ancho * M.s, height: v.alto * M.s, class: `vano${esSel ? ' sel' : ''}`, 'data-tipo': 'vano', 'data-i': W.i, 'data-v': v.id }, plano);
      el('text', { x: M.X(v.desde + v.ancho / 2), y: M.Y(v.antepecho + v.alto / 2) + 4, 'text-anchor': 'middle', class: 'vano-txt' }, plano).textContent = `${VANOS[v.tipo].nombre} ${cm(v.ancho)} × ${cm(v.alto)}`;
      if (esSel) { // cotas: a cada extremo del muro y antepecho
        const g = el('g', { class: 'cota' }, plano), yb = M.Y(0) + 34;
        const lin = (x1, y1, x2, y2, t, vert) => { el('line', { x1, y1, x2, y2 }, g); el('text', { x: vert ? x1 + 8 : (x1 + x2) / 2, y: vert ? (y1 + y2) / 2 + 4 : y1 - 6, 'text-anchor': vert ? 'start' : 'middle' }, g).textContent = t; };
        lin(M.X(0), yb, M.X(v.desde), yb, `${cm(v.desde)}`);
        lin(M.X(v.desde + v.ancho), yb, M.X(W.largo), yb, `${cm(W.largo - v.desde - v.ancho)}`);
        if (v.antepecho > 0) lin(M.X(v.desde + v.ancho) + 14, M.Y(v.antepecho), M.X(v.desde + v.ancho) + 14, M.Y(0), `antepecho ${cm(v.antepecho)}`, true);
      }
    }
  }

  for (const o of objetosFrente()) { // electrodomésticos (debajo de los muebles para no tapar sus frentes)
    const sa = sel?.tipo === 'objeto' && sel.o === o.id, ox = o.fx - +o.ancho / 2;
    el('rect', { x: M.X(ox), y: M.Y(+o.elevacion + +o.alto), width: +o.ancho * M.s, height: +o.alto * M.s, class: `objeto${sa ? ' sel' : ''}`, 'data-tipo': 'objeto', 'data-o': o.id }, plano);
    if (sa) el('text', { x: M.X(o.fx), y: M.Y(+o.elevacion + +o.alto) - 8, 'text-anchor': 'middle', class: 'objeto-txt' }, plano).textContent = `${o.nombre} · ${cm(o.ancho)} × ${cm(o.alto)} · a ${cm(o.elevacion)} del piso`;
  }
  for (const m of modulosFrente()) {
    const ox = xF(m), oy = +m.elevacion, W = +m.ancho, H = +m.alto, Z = Zde(m);
    const esSel = sel?.m === m.id, enMulti = !!sel?.ids?.includes(m.id);
    if (m.tipo === 'esquinero') { // de frente se ve el lado 1; se elige y se mueve como un bloque
      if (Z > 0) el('rect', { x: M.X(ox), y: M.Y(oy + Z), width: W * M.s, height: Z * M.s, class: 'zona-zocalo' }, plano);
      el('rect', { x: M.X(ox), y: M.Y(oy + H), width: W * M.s, height: (H - Z) * M.s, class: `celda${esSel ? ' sel' : ''}`, 'data-tipo': 'celda', 'data-m': m.id, 'data-col': 0, 'data-fila': 0 }, plano);
      const S = SOLUCIONES[geoEsquinero(m).sol];
      el('text', { x: M.X(ox + W / 2), y: M.Y(oy + H / 2) + 4, 'text-anchor': 'middle', class: 'vano-txt' }, plano).textContent = `${m.nombre} · ${S ? S.nombre : '?'}`;
      continue;
    }
    // zócalo
    if (Z > 0) el('rect', { x: M.X(ox), y: M.Y(oy + Z), width: W * M.s, height: Z * M.s, class: `zona-zocalo${esSel && sel.tipo === 'zocalo' ? ' sel' : ''}`, 'data-tipo': 'zocalo', 'data-m': m.id }, plano);
    // celdas (frentes)
    const bx = ox + cuerpoDe(m).dx, by = oy + cuerpoDe(m).dy;
    for (const c of celdas(m)) {
      const s = esSel && sel.tipo === 'frente' && sel.col === c.col && sel.fila === c.fila;
      // los frentes con su ancho real: entre dos puertas queda la luz de 3 mm (ahí, al centro, va la división)
      const F = c.tipo === 'abierto' ? null : medidaFrente(m, c), fx0 = F ? F.x0 : c.x0, fx1 = F ? F.x1 : c.x1;
      el('rect', { x: M.X(bx + fx0), y: M.Y(by + c.y1), width: (fx1 - fx0) * M.s, height: c.h * M.s, class: `celda${s ? ' sel' : ''}${c.tipo === 'abierto' ? ' abierta' : ''}`, 'data-tipo': 'celda', 'data-m': m.id, 'data-col': c.col, 'data-fila': c.fila }, plano);
      if (F && F.hojas > 1) for (let i = 1; i < F.hojas; i++) { // luz entre las hojas de la sección
        const x = F.juntas ? F.juntas[i - 1] : F.x0 + i * (F.hoja + GAP) - GAP / 2; // en la isla, al centro de la división (o de los 3 mm)
        el('line', { x1: M.X(bx + x), y1: M.Y(by + c.y1), x2: M.X(bx + x), y2: M.Y(by + c.y0), class: 'junta' }, plano);
      }
      aperturaFrente(m, c, M, bx, by);
      // repisas: con puerta se ven punteadas (detrás de la puerta); sin puerta, llenas
      if (capas.repisas && c.tipo !== 'cajon') for (const y of nivelesRepisa(c)) {
        el('line', { x1: M.X(bx + c.x0 + 1.5), y1: M.Y(by + y), x2: M.X(bx + c.x1 - 1.5), y2: M.Y(by + y), class: `repisa${c.tipo === 'abierto' ? '' : ' oculta'}` }, plano);
      }
    }
    // contorno del módulo
    el('rect', { x: M.X(ox), y: M.Y(oy + H), width: W * M.s, height: H * M.s, class: `modulo${enMulti || (esSel && (sel.tipo === 'modulo' || sel.tipo === 'cuerpo')) ? ' sel' : ''}` }, plano);
    // divisores arrastrables
    const cs = celdas(m);
    m.columnas.forEach((col, ci) => {
      if (ci < m.columnas.length - 1) {
        const x = bx + Math.max(...cs.filter((c) => c.col === ci).map((c) => c.x1));
        const sd = sel?.tipo === 'div' && sel.m === m.id && sel.dir === 'v' && sel.col === ci;
        el('line', { x1: M.X(x), y1: M.Y(by + cuerpoDe(m).m.alto), x2: M.X(x), y2: M.Y(by + Z), class: `divisor${sd ? ' sel' : ''}`, 'data-tipo': 'div-v', 'data-m': m.id, 'data-col': ci }, plano);
      }
    });
    for (const n of filasDe(m)) { // entre filas
      if (n.ultima) continue;
      const sd = sel?.tipo === 'div' && sel.m === m.id && sel.dir === 'h' && sel.col === n.col && sel.fila === n.fila;
      el('line', { x1: M.X(bx + n.x0), y1: M.Y(by + n.y0), x2: M.X(bx + n.x0 + n.w), y2: M.Y(by + n.y0), class: `divisor h${sd ? ' sel' : ''}`, 'data-tipo': 'div-h', 'data-m': m.id, 'data-col': n.col, 'data-fila': n.fila }, plano);
    }
    for (const d of divisionesV(m)) { // entre las partes de una fila dividida
      const sd = sel?.tipo === 'div' && sel.m === m.id && sel.dir === 's' && sel.col === d.code;
      el('line', { x1: M.X(bx + d.x), y1: M.Y(by + d.y1), x2: M.X(bx + d.x), y2: M.Y(by + d.y0), class: `divisor${sd ? ' sel' : ''}`, 'data-tipo': 'div-v', 'data-m': m.id, 'data-col': d.col, 'data-code': d.code }, plano);
    }
    // tiradores (zona para arrastrar)
    for (const t of m.tiradores || []) {
      const c = cs.find((k) => k.col === t.col && k.fila === t.fila); const def = tiradorDef(t.modelo);
      if (!c || !def) continue;
      const cx = M.X(bx + c.x + +t.dx), cy = M.Y(by + c.y + +t.dy), L = (def.largo + 1) * M.s, A = Math.max(3, 3.2) * M.s;
      el('rect', { x: cx - L / 2, y: cy - A / 2, width: L, height: A, rx: 3, transform: `rotate(${-(+t.rot || 0)} ${cx} ${cy})`, class: `tirador${sel?.tipo === 'tirador' && sel.t === t.id ? ' sel' : ''}`, 'data-tipo': 'tirador', 'data-m': m.id, 'data-t': t.id }, plano);
    }
    if (esSel) cotas(m, M);
    for (const a of artefactosDe(m)) {
      const sa = sel?.tipo === 'artefacto' && sel.m === m.id && sel.a === a.id, yt = oy + H + espesorCub(m);
      const ax0 = Math.min(...a.pts.map((q) => q[0])), ax1 = Math.max(...a.pts.map((q) => q[0]));
      el('rect', { x: M.X(ox + ax0), y: M.Y(yt + 3), width: (ax1 - ax0) * M.s, height: 3 * M.s, class: `artefacto${sa ? ' sel' : ''}`, 'data-tipo': 'artefacto', 'data-m': m.id, 'data-a': a.id }, plano);
      if (sa) { // cotas a los costados del mueble
        const g = el('g', { class: 'cota' }, plano), y = M.Y(yt + 3) - 14;
        const lin = (x1, x2) => { if (x2 - x1 < .05) return; el('line', { x1: M.X(ox + x1), y1: y, x2: M.X(ox + x2), y2: y }, g); el('text', { x: M.X(ox + (x1 + x2) / 2), y: y - 6, 'text-anchor': 'middle' }, g).textContent = cm(x2 - x1); };
        lin(0, a.x0); lin(a.x1, W);
        el('text', { x: M.X(ox + (a.x0 + a.x1) / 2), y: y - 6, 'text-anchor': 'middle' }, g).textContent = `${ARTEFACTOS[a.tipo].nombre} ${cm(a.ancho)}`;
      }
    }
  }
  const ms = sel?.m && !['multi', 'vano', 'muro', 'medida'].includes(sel.tipo) ? modulosFrente().find((m) => m.id === sel.m) : null;
  if (ms) { cotasLaterales(ms, M); cotasAltura(ms, M); }
  // medidas de la huincha en Frente (las de este muro, o las de la vista general)
  const mu = muroActivo()?.i ?? null;
  for (const md of (modelo.medidas || []).filter((x) => x?.vista === 'frente' && (x.muro ?? null) === mu)) cotaMedidaF(md.a, md.b, M, { id: md.id, sel: sel?.tipo === 'medida' && sel.id === md.id });
  if (medF) cotaMedidaF([medF.x, medF.y], cursorF ? [cursorF.x, cursorF.y] : [medF.x, medF.y], M, { vivo: true });
}

// ----- huincha en Frente (dueño, 2026-11-25): cotas guardadas en modelo.medidas = [{ id, vista: 'frente', muro, a:[x,y], b:[x,y] }]
function cotaMedidaF(a, b, M, { id, sel: s, vivo } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = el('g', { class: `medida${s ? ' sel' : ''}${vivo ? ' viva' : ''}`, ...(id ? { 'data-tipo': 'medida', 'data-id': id } : {}) }, plano);
  const x1 = M.X(a[0]), y1 = M.Y(a[1]), x2 = M.X(b[0]), y2 = M.Y(b[1]);
  el('line', { x1, y1, x2, y2, class: 'toque' }, g); el('line', { x1, y1, x2, y2 }, g);
  const ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * 6, ny = Math.cos(ang) * 6;
  for (const [x, y] of [[x1, y1], [x2, y2]]) el('line', { x1: x - nx, y1: y - ny, x2: x + nx, y2: y + ny }, g);
  let rot = ang * 180 / Math.PI; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
  const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2;
  if (L > .05) el('text', { x: tx, y: ty - 7, 'text-anchor': 'middle', transform: `rotate(${rot} ${tx} ${ty})` }, g).textContent = `${cm(L)} cm`;
}
// Punto de la huincha en Frente: esquina de un mueble, ventana o muro (10 px) o la línea más cercana (12 px)
function imanFrente(p) {
  const M = mapa(), rects = modulosFrente().map((m) => [xF(m), +m.elevacion, xF(m) + +m.ancho, +m.elevacion + +m.alto]);
  const W = muroActivo();
  if (W) { rects.push([0, 0, W.largo, W.alto]); for (const v of vanosDe(W)) rects.push([v.desde, v.antepecho, v.desde + v.ancho, v.antepecho + v.alto]); }
  const P = [M.X(p.x), M.Y(p.y)];
  let best = null, dmin = 10;
  for (const [x0, y0, x1, y1] of rects) for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const d = Math.hypot(M.X(x) - P[0], M.Y(y) - P[1]); if (d < dmin) { dmin = d; best = { x, y }; } }
  if (best) return best;
  dmin = 12;
  for (const [x0, y0, x1, y1] of rects) {
    const cx = Math.max(x0, Math.min(x1, p.x)), cy = Math.max(y0, Math.min(y1, p.y));
    for (const q of [{ x: x0, y: cy }, { x: x1, y: cy }, { x: cx, y: y0 }, { x: cx, y: y1 }]) { const d = Math.hypot(M.X(q.x) - P[0], M.Y(q.y) - P[1]); if (d < dmin) { dmin = d; best = { x: r1(q.x), y: r1(q.y) }; } }
  }
  return best || { x: r1(p.x), y: r1(p.y) };
}
// Clic derecho sobre una medida (Planta o Frente): queda elegida y Supr la borra
plano.addEventListener('contextmenu', (e) => {
  const t = e.target.closest?.('[data-tipo="medida"]'); if (!t) return;
  e.preventDefault(); sel = { tipo: 'medida', id: t.dataset.id }; render(); aviso('Medida elegida: Supr la borra.');
});

// ----- distancias a los lados en Frente: al objeto más cercano (mueble, ventana o puerta, extremo del muro)
// Cuentan solo los objetos que comparten altura con el mueble (un basal bajo una ventana no choca con ella).
function obstaculosFrente(m) {
  const W = muroActivo(), y0 = +m.elevacion, y1 = y0 + +m.alto, out = [];
  const choca = (a, b) => b > y0 + .1 && a < y1 - .1;
  for (const o of modulosFrente()) if (o.id !== m.id && choca(+o.elevacion, +o.elevacion + +o.alto)) out.push({ a: xF(o), b: xF(o) + +o.ancho, nombre: o.nombre });
  if (W) {
    for (const v of vanosDe(W)) if (choca(v.antepecho, v.antepecho + v.alto)) out.push({ a: v.desde, b: v.desde + v.ancho, nombre: VANOS[v.tipo].nombre });
    out.push({ a: -1e6, b: 0, nombre: 'muro' }, { a: W.largo, b: 1e6, nombre: 'muro' });
  }
  return out;
}
function vecinosFrente(m) {
  const x0 = xF(m), x1 = x0 + +m.ancho;
  let izq = null, der = null;
  for (const o of obstaculosFrente(m)) {
    if (o.b <= x0 + .05) { if (!izq || o.b > izq.x) izq = { x: o.b, nombre: o.nombre }; }
    else if (o.a >= x1 - .05) { if (!der || o.a < der.x) der = { x: o.a, nombre: o.nombre }; }
  }
  return { x0, x1, izq, der };
}
// ----- distancias arriba y abajo en Frente: piso, techo y lo que comparte el ancho del mueble (muebles con su
// cubierta, ventanas y puertas). Así un aéreo se ubica sobre la cubierta o bajo el techo con su cota.
function obstaculosAltura(m) {
  const x0 = xF(m), x1 = x0 + +m.ancho, out = [], W = muroActivo();
  const cruza = (a, b) => b > x0 + .1 && a < x1 - .1;
  for (const o of modulosFrente()) {
    if (o.id === m.id || (m.grupo && o.grupo === m.grupo) || !cruza(xF(o), xF(o) + +o.ancho)) continue;
    const y0 = +o.elevacion || 0;
    out.push({ a: y0, b: y0 + +o.alto + (o.cubierta && !o.artefacto ? espesorCub(o) : 0), nombre: o.nombre });
  }
  if (W) for (const v of vanosDe(W)) if (cruza(v.desde, v.desde + v.ancho)) out.push({ a: v.antepecho, b: v.antepecho + v.alto, nombre: VANOS[v.tipo].nombre });
  const techo = (W && +W.alto) || +modelo.espacio?.alto || 240;
  out.push({ a: -1e6, b: 0, nombre: 'piso' }, { a: techo, b: 1e6, nombre: 'techo' });
  return out;
}
function vecinosAltura(m) {
  const y0 = +m.elevacion || 0, y1 = y0 + +m.alto + (m.cubierta && !m.artefacto ? espesorCub(m) : 0);
  let abajo = null, arriba = null;
  for (const o of obstaculosAltura(m)) {
    if (o.b <= y0 + .05) { if (!abajo || o.b > abajo.y) abajo = { y: o.b, nombre: o.nombre }; }
    else if (o.a >= y1 - .05) { if (!arriba || o.a < arriba.y) arriba = { y: o.a, nombre: o.nombre }; }
  }
  return { y0, y1, abajo, arriba };
}
function cotasAltura(m, M) {
  const V = vecinosAltura(m), g = el('g', { class: 'cota lateral' }, plano);
  const x = M.X(xF(m) + +m.ancho * .22);
  const tramo = (a, b, k, nombre) => {
    const d = b - a; if (d < .05) return; // apoyado: no hay cota
    el('line', { x1: x, y1: M.Y(a), x2: x, y2: M.Y(b) }, g);
    el('circle', { cx: x, cy: M.Y(a), r: 2.5 }, g); el('circle', { cx: x, cy: M.Y(b), r: 2.5 }, g);
    const t = el('text', { x: x + 7, y: M.Y((a + b) / 2) + 4, class: 'editable', 'data-cota': k, 'data-m': m.id }, g);
    t.textContent = cm(d);
    el('text', { x: x + 7, y: M.Y((a + b) / 2) + 19, class: 'hasta' }, g).textContent = `a ${nombre}`;
  };
  if (V.abajo && V.abajo.nombre !== 'piso') tramo(V.abajo.y, V.y0, 'dist-abajo', V.abajo.nombre); // al piso ya está la cota de elevación
  if (V.arriba) tramo(V.y1, V.arriba.y, 'dist-arriba', V.arriba.nombre);
}
function cotasLaterales(m, M) {
  const V = vecinosFrente(m), g = el('g', { class: 'cota lateral' }, plano);
  const y = M.Y(+m.elevacion + +m.alto * .78); // más arriba que la cota de alto (que va a media altura)
  const lado = (a, b, k, nombre) => {
    const d = b - a; if (d < .05) return; // pegado: no hay cota
    el('line', { x1: M.X(a), y1: y, x2: M.X(b), y2: y }, g);
    el('circle', { cx: M.X(a), cy: y, r: 2.5 }, g); el('circle', { cx: M.X(b), cy: y, r: 2.5 }, g);
    const t = el('text', { x: M.X((a + b) / 2), y: y - 7, 'text-anchor': 'middle', class: 'editable', 'data-cota': k, 'data-m': m.id }, g);
    t.textContent = cm(d);
    el('text', { x: M.X((a + b) / 2), y: y + 15, 'text-anchor': 'middle', class: 'hasta' }, g).textContent = `a ${nombre}`;
  };
  if (V.izq) lado(V.izq.x, V.x0, 'dist-izq', V.izq.nombre);
  if (V.der) lado(V.x1, V.der.x, 'dist-der', V.der.nombre);
}

// Marca de apertura de las puertas en Frente (como en los planos): dos líneas que se juntan en el lado de las
// bisagras. Una sección de varias hojas abre hacia afuera desde el centro (la primera mitad con bisagra a la izquierda).
function aperturaFrente(m, c, M, ox, oy) {
  if (c.tipo !== 'puerta' && c.tipo !== 'puerta_doble') return;
  const f = frenteDe(m, c.col, c.fila) || {};
  const hoja = (x0, x1, lado) => {
    const y0 = oy + c.y0 + 2, y1 = oy + c.y1 - 2, a = x0 + 1.5, b = x1 - 1.5, ym = (y0 + y1) / 2, xm = (a + b) / 2;
    const p = lado === 'derecha' ? [[a, y1], [b, ym], [a, y0]] : lado === 'arriba' ? [[a, y0], [xm, y1], [b, y0]] : lado === 'abajo' ? [[a, y1], [xm, y0], [b, y1]] : [[b, y1], [a, ym], [b, y0]];
    el('polyline', { points: p.map(([x, y]) => `${M.X(ox + x)},${M.Y(y)}`).join(' '), class: 'apertura' }, plano);
  };
  if (c.tipo === 'puerta') return hoja(c.x0, c.x1, f.bisagra || 'izquierda');
  const n = c.hojas, lw = (c.w - (n - 1) * GAP) / n;
  for (let i = 0; i < n; i++) hoja(c.x0 + i * (lw + GAP), c.x0 + i * (lw + GAP) + lw, esAbatible(f) ? f.bisagra : i <= (n - 1) / 2 ? 'izquierda' : 'derecha');
}

const cortoFila = (fila) => rutaDe(fila).map((n) => n + 1).join('.'); // «2» o «1.2.1»
// Puerta escondida: cada una lleva un juego de correderas y entra tanto como mida esa corredera
function avisoEscondida(m, col, fila) {
  const c = celdas(m).find((k) => k.col === col && k.fila === fila), b = bolsillos(m).filter((k) => k.col === col && k.fila === fila); if (!c || !b.length) return '';
  const F = medidaFrente(m, c), fondo = cuerpoDe(m).m.profundidad - .3 - 2, corr = [25, 30, 35, 40, 45, 50, 55, 60].filter((l) => l <= fondo).pop() || 25;
  const util = c.w - b.reduce((s, k) => s + k.libre + tablero(m), 0);
  return `<p class="ed-ayuda">La tira de las bisagras lleva tapacanto en sus 4 cantos: Imperial la corta del ancho que indicas (mínimo 10 cm). Por puerta: división del bolsillo, tira, 2 bisagras rectas y 1 juego de correderas de ${corr} cm. Quedan unos ${cm(Math.max(0, util))} cm de ancho útil.${F.hoja > corr ? ` <b>La puerta (${cm(F.hoja)} cm) es más ancha que la corredera: no entra completa.</b>` : ''}</p>`;
}
// Placa fija y puerta del rincón siempre con la misma medida (dueño, 2026-12-12): al cambiar una (cota, flecha, panel), la otra la sigue
// y una tercera columna absorbe la diferencia. Recuerda los anchos de la vez anterior para saber cuál cambió.
const ANCHOS_RINCON = new Map();
function seguirRincon(m) {
  const antes = ANCHOS_RINCON.get(m.id), ahora = (m.columnas || []).map((c) => +c.ancho); ANCHOS_RINCON.set(m.id, ahora);
  if (!antes || antes.length !== ahora.length) return;
  const ult = ahora.length - 1, resta = (i) => (i > 0 ? .15 : 0) + (i < ult ? .15 : 0);
  m.columnas.forEach((c, col) => {
    const f = c.frentes?.find(esRincon); if (!f || c.frentes.length !== 1 || f.rincon.division || f.rincon.lateral) return; // con carros en L la puerta manda: la placa no la sigue
    const j = puertaDe(m, col, f); if (j == null) return;
    if (Math.abs((ahora[col] - resta(col)) - (ahora[j] - resta(j))) <= .45) return; // ya son iguales
    const dp = Math.abs(ahora[col] - antes[col]), dq = Math.abs(ahora[j] - antes[j]);
    if (dp < .05 && dq < .05) return; // no se tocó ninguna: no se corrige solo lo que ya venía así
    const mando = dp >= dq ? col : j, w = ahora[mando] - resta(mando);
    const no = igualarDelRincon(m, col, w) && igualarDelRincon(m, col); // si no hay otra columna que absorba, se reparte entre las dos
    if (no) setTimeout(() => aviso(`Placa y puerta del rincón: ${no}`), 0);
    else { ANCHOS_RINCON.set(m.id, m.columnas.map((x) => +x.ancho)); setTimeout(() => aviso('La placa fija y la puerta del rincón miden lo mismo: al cambiar una, la otra la sigue. Ctrl+Z deshace.'), 0); }
  });
}
function igualarDelRincon(m, col, ancho) { // placa y puerta iguales; la puerta queda con 1 tirador en el canto que abre
  const no = igualarRincon(m, col, ancho); if (no) return no;
  if (m.columnas[col]?.frentes?.find(esRincon)?.rincon?.division) return ''; // división: la puerta conserva su tirador
  m.tiradores = (m.tiradores || []).filter((t) => t.col !== col); // la placa es fija: sin tirador
  for (const j of puertasRincon(m)) if ((m.tiradores || []).filter((t) => t.col === j).length > 1) rehacerTiradores(m, j, 0);
  return '';
}
// Panel fijo: placa de frente ↔ división (dueño, 2026-12-29)
function aDivision(m, col) {
  const P = m.columnas[col], f = P?.frentes?.[0];
  if (!f || f.tipo !== 'panel' || !f.rincon?.lateral) return 'Solo los carros en L pueden llevar el panel fijo como división.';
  const j = puertaDe(m, col, f); if (j == null) return 'Al lado de la placa debe ir una puerta.';
  const suma = +P.ancho + +m.columnas[j].ancho;
  const lado = j > col ? 'der' : 'izq'; // la división queda al lado contrario del rincón (donde estaba la placa): el carro de atrás se corre hacia el rincón
  reindexar(m, () => {
    const Q = m.columnas[j], q = Q.frentes[0], r = { ...f.rincon, division: lado }; delete r.hacia;
    Q.ancho = Math.round(suma * 1000) / 1000; q.rincon = r; q.tipo = 'puerta'; delete q.hojas; q.bisagra = lado === 'izq' ? 'derecha' : 'izquierda';
    m.columnas = m.columnas.filter((c, i) => i !== col);
  });
  m.puertas_manual = true; sel = { ...sel, col: j > col ? j - 1 : j }; return '';
}
function aPlaca(m, col) {
  const Q = m.columnas[col], q = Q?.frentes?.[0];
  if (!q?.rincon?.division) return 'Esta puerta no tiene el panel fijo como división.';
  const w = +Q.ancho, mitad = Math.round((w / 2) * 1000) / 1000;
  if (mitad < PLACA_MIN) return `Placa y puerta quedarían de ${cm(mitad)} cm: el mínimo es ${PLACA_MIN}. Ensancha la puerta antes.`;
  const lado = q.rincon.division; let iP;
  reindexar(m, (copiar) => {
    const r = { ...q.rincon }; delete r.division; delete q.rincon;
    const placa = { ancho: mitad, frentes: [{ ...copiar(q), tipo: 'panel', bisagra: 'izquierda', hojas: 2, rincon: r }] };
    Q.ancho = Math.round((w - mitad) * 1000) / 1000; iP = lado === 'izq' ? col + 1 : col; m.columnas.splice(iP, 0, placa);
  });
  const no = igualarDelRincon(m, iP); if (no) return no;
  sel = { ...sel, col: iP }; return '';
}
// Esquina con cajones escondidos (dueño, 2026-12-01): se activa en la placa fija que tapa el rincón
function bloqueRincon(m, col, f) {
  const r = rincones(m, traseraMelamina(m) ? tablero(m) : 0).find((k) => k.col === col), js = columnasPuerta(m, col);
  // Cuántas bandejas caben depende del alto y de lo que se deje libre arriba: las que no caben se avisan en la lista
  const noCabe = (n) => { const k = structuredClone(m), q = k.columnas[col]?.frentes?.[0]; if (!q) return ''; q.rincon = { ...(f.rincon?.lateral ? f.rincon : {}), repisas: n, lateral: true }; delete q.rincon.atras; return /No hay alto/.test(rincones(k, traseraMelamina(k) ? tablero(k) : 0).find((x) => x.col === col)?.error || '') ? ' (no cabe)' : ''; };
  const campos = `${opciones('f.rincon', 'Solución del rincón (escondida)', f.rincon?.repisas ? (f.rincon.lateral ? 'l' : f.rincon.video ? 'v' : 'r') + f.rincon.repisas : String(f.rincon?.cajones || ''), { '': 'No', 2: '2 cajones', 3: '3 cajones', r2: '2 repisas con correderas', r3: '3 repisas con correderas', l1: `Carros en L: 1 bandeja (la de la base)${noCabe(1)}`, l2: `Carros en L: 2 bandejas${noCabe(2)}`, l3: `Carros en L: 3 bandejas${noCabe(3)}` }, 'ancho2')}
    ${f.rincon?.lateral ? `${opciones('f.rinc_atras', 'Cajones de atrás', String(f.rincon.atras || ''), { '': 'Igual que adelante', 1: '1', 2: '2', 3: '3' })}${opciones('f.rinc_corredera', 'Largo de correderas', String(f.rincon.corredera || ''), { '': 'La más larga que quepa', ...Object.fromEntries(CORREDERAS_LATERAL.map((l) => [l, `${l} cm`])) })}${num('f.rinc_borde', 'Alto de bandejas', +f.rincon.borde || BORDE_LATERAL.def, { min: BORDE_LATERAL.min })}${num('f.rinc_arriba', 'Libre arriba (cubeta)', +f.rincon.arriba || 0, { min: 0 })}${num('f.rinc_aire', 'Aire con la puerta', f.rincon.aire ?? 1, { min: 0 })}` : ''}
    ${f.rincon?.lateral ? opciones('f.pmodo', 'Panel fijo', f.rincon.division ? 'div' : 'placa', { placa: 'Placa de frente', div: 'División (la puerta cubre todo)' }, 'ancho2') : ''}
    ${f.rincon && !f.rincon.division && js.length > 1 ? opciones('f.hacia', 'Su puerta está a la', r?.puerta < col ? 'izq' : 'der', { der: 'Derecha', izq: 'Izquierda' }, 'ancho2') : ''}
    ${r && !r.error && !r.division && r.modo !== 'lateral' ? num('f.placa', 'Ancho de la placa y de su puerta', Math.round(r.placa * 10) / 10, { cls: 'ancho2', min: PLACA_MIN }) : ''}`;
  let info = '<p class="ed-ayuda">Placa fija que tapa el rincón. Al lado va 1 puerta que abre 180°; detrás de ella una jaula con cajones que sale y se corre, y detrás de la placa una base con cajones que pasa a su lugar.</p>';
  if (r?.error) info = `<p class="ed-ayuda" style="color:#e0766f">${esc(r.error)}</p>${r.arreglar ? '<div class="ed-botones"><button data-a="rincon-igualar">Dejar la puerta como corresponde</button></div>' : ''}`;
  else if (r?.modo === 'lateral') {
    const c = r.frente, a = r.atras;
    info = `${r.avisos.includes('ancha') ? `<p class="ed-ayuda" style="color:#e0a050">Advertencia: la puerta mide ${cm(r.anchoPuerta)} cm y pasa de los ${PUERTA_MAX} cm en 1 hoja: las bisagras trabajan más y la hoja puede alabearse. Los carros se miden por esta puerta; revísalo en el taller.</p>` : ''}
      ${r.avisos.includes('placaCorta') ? `<p class="ed-ayuda" style="color:#e0a050">Advertencia: detrás de la placa hay ${cm(r.hueco)} cm y el carro de atrás mide ${cm(r.atras.ancho)}: no cabe. Ensancha la placa o achica la puerta.</p>` : ''}
      ${r.division ? `<p class="ed-ayuda"><b>Panel fijo = división</b>: la división de ${r.s > 0 ? 'la izquierda' : 'la derecha'} (15 mm, tapacanto solo al frente) cierra este compartimento. La puerta cubre los 2 lados: el carro de atrás espera en la mitad pegada a la división (${cm(r.esc[1] - r.esc[0])} cm) y se corre hacia la otra.</p>` : ''}
      ${(m.artefactos || []).some((x) => /^lavaplatos/.test(x.tipo)) && !r.arriba ? '<p class="ed-ayuda" style="color:#e0766f">Este mueble tiene lavaplatos: mide cuánto bajan la cubeta y el sifón y anótalo en «Libre arriba (cubeta)».</p>' : ''}
      <p class="ed-ayuda"><b>1. Puerta</b>: 1 hoja con 2 bisagras de 180°.<br><b>2. Carro de adelante</b> (en L): ${c.n} bandeja${c.n > 1 ? 's' : ''} de ${cm(c.ancho)} × ${cm(c.fondo)} unidas a un costado; sale al frente con 3 rieles de ${r.corr}.<br><b>3. Carro de atrás</b> (en U, ${cm(a.ancho)} de ancho): se corre ${cm(r.viaje)} cm hacia la puerta y se lleva al de adelante, sobre 2 correderas de ${r.abajo} puestas de canto entre 4 listones.<br><b>4. Cajones de atrás</b>: ${a.n} de ${cm(a.cajon.ancho)} × ${cm(a.cajon.fondo)}, salen al frente.<br><b>Correderas</b>: ${r.pares} juegos de ${r.corr} (los 3 rieles se cobran como 2).${r.libre > 1 ? `<br>Quedan ${cm(r.libre)} cm sin usar al fondo del rincón: la U no puede ser más ancha que lo que corre su corredera.` : ''}</p>
      <p class="ed-ayuda">Para verlo en 3D: toca la puerta, el carro de adelante, la placa y después cada cajón. Tocar la puerta abierta guarda todo.</p>`;
  }
  else if (r?.modo === 'repisas') {
    const q = r.rep;
    info = `${r.avisos.includes('desigual') ? '<p class="ed-ayuda" style="color:#e0766f">La puerta y la placa no miden igual.</p><div class="ed-botones"><button data-a="rincon-igualar">Igualar puerta y placa</button></div>' : ''}
      <p class="ed-ayuda"><b>Puerta</b>: 1 hoja con 2 bisagras de 180°, abre al lado contrario de la placa.<br><b>${r.n} repisas de la puerta</b>: ${cm(q.wP)} × ${cm(q.fondoP)} (el largo de su corredera, para dejar pasar a la de la placa); base sin canto y un borde de 10 cm enchapado en sus 2 cantos largos que hace un marco sobre los 4 cantos de la base, centrado en ella (5 cm arriba y 5 abajo); salen al frente con <b>1 corredera normal</b> en el costado de afuera y <b>1 corredera oculta de ${q.oculta} cm</b> bajo la base, en la línea de la placa.<br><b>${r.n} repisas de la placa</b>: ${cm(q.wE)} × ${cm(q.fondoE)}; van <b>en la misma línea</b> que las de la puerta (mismo alto, ${cm(q.paso)} cm por nivel): su borde delantero y sus costados miden ${cm(q.bordeCorto)} cm (desde la base hacia arriba) y el de atrás ${cm(q.borde)}; pasan de lado ${cm(Math.abs(q.shift))} cm por sobre la corredera oculta hasta el lugar que dejó la principal, con <b>1 par de correderas normales</b> de ${q.lado} cm. <b>No se abren si la principal de su nivel no salió.</b></p>
      <p class="ed-ayuda">Para verlo en 3D: toca la puerta y después cada repisa. Tocar la puerta abierta guarda todo.</p>`;
  } else if (r) {
    const b = r.base, j = r.jaula;
    info = `${r.avisos.includes('desigual') ? '<p class="ed-ayuda" style="color:#e0766f">La puerta y la placa no miden igual.</p><div class="ed-botones"><button data-a="rincon-igualar">Igualar puerta y placa</button></div>' : ''}
      <p class="ed-ayuda"><b>Puerta</b>: 1 hoja con 2 bisagras de 180°; abre sobre lo de al lado.<br><b>Jaula</b>: ${cm(j.ancho)} × ${cm(j.fondo)} de fondo (para pasar a 1 cm de la puerta y tiradores de ${cm(r.tirador)}); sale con correderas de ${j.salida} y se corre con las de ${j.lado}.<br><b>${r.n} cajones de la jaula</b>: ${cm(j.cajon.ancho)} × ${cm(j.cajon.largo)} × ${cm(j.cajon.alto)} de alto, correderas de ${j.cajon.corr}.<br><b>Base del rincón</b>: ${cm(b.ancho)} × ${cm(b.fondo)}; se corre con 1 par de ${b.corr}.<br><b>${r.n} cajones escondidos</b>: ${cm(b.cajon.ancho)} × ${cm(b.cajon.largo)} × ${cm(b.cajon.alto)} de alto; salen con correderas de ${b.cajon.corr}.<br><b>${r.pares} pares de correderas</b> en total.</p>
      ${r.avisos.includes('bajo') ? '<p class="ed-ayuda" style="color:#e0766f">Los cajones de la jaula quedan más bajos que sus soportes de 10 cm.</p>' : ''}
      <p class="ed-ayuda">Para verlo en 3D: toca la puerta, después la jaula y después la placa (corre la base); al final, cada cajón. Tocar la puerta abierta guarda todo.</p>`;
  }
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Esquina con cajones escondidos</p><div class="ed-campos">${campos}</div>${info}</div>`;
}
const nombreFrente = (f) => (f?.caja === 'basurero' && f.tipo === 'cajon' ? 'Basurero extraíble' : f?.caja === 'tachos' && f.tipo === 'cajon' ? 'Cajón con tachos' : esTablas(f) ? 'Cajón de tablas' : esEspeciero(f) ? 'Especiero' : esEscondida(f) ? (f.tipo === 'puerta_doble' ? 'Puertas escondidas' : 'Puerta escondida') : TIPOS_FRENTE[f.tipo] || f.tipo);
// Frente de más abajo de una columna (el que define la cota de abajo)
const frenteAbajo = (cs, ci) => cs.filter((k) => k.col === ci).sort((a, b) => a.y0 - b.y0)[0];
// Ancho de columna para que su puerta (o cada hoja) mida «puerta» cm: + 3 mm entre hojas y 1,5 mm hacia cada vecino
function anchoColumnaPara(m, c, puerta) {
  const n = c.tipo === 'puerta_doble' ? c.hojas : 1, W = +m.ancho;
  if (m.tipo === 'isla') return n * puerta + bordesColumna(m, c.col, n, c.fila); // isla: empotradas, con división entre hojas
  return n * puerta + (n - 1) * GAP + (c.x0 > .05 ? GAP / 2 : 0) + (c.x1 < W - .05 ? GAP / 2 : 0);
}

// Cotas del módulo seleccionado: ancho total, alto total, medida de las puertas y de cada frente.
function cotas(m, M) {
  const g = el('g', { class: 'cota' }, plano);
  const ox = xF(m), oy = +m.elevacion, W = +m.ancho, H = +m.alto, Z = Zde(m);
  // edit: qué medida representa la cota (clic sobre el texto para escribirla en cm)
  const linea = (x1, y1, x2, y2, texto, vertical = false, edit = null) => {
    el('line', { x1, y1, x2, y2 }, g);
    el('circle', { cx: x1, cy: y1, r: 2.5 }, g); el('circle', { cx: x2, cy: y2, r: 2.5 }, g);
    const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2;
    el('text', { x: vertical ? tx + 8 : tx, y: vertical ? ty + 4 : ty - 6, 'text-anchor': vertical ? 'start' : 'middle', ...editable(edit) }, g).textContent = texto;
  };
  const editable = (e) => (e ? { class: 'editable', 'data-cota': e.k, 'data-m': m.id, 'data-col': e.col, 'data-fila': e.fila } : {});
  const top = M.Y(oy + H) - 22, der = M.X(ox + W) + 22;
  linea(M.X(ox), top, M.X(ox + W), top, `${cm(W)} cm`, false, { k: 'ancho' });
  if (aislado) { // «Ver solo este mueble» (dueño, 2026-12-28): la altura se lee por capas: zócalo + mueble + cubierta = total
    const C = cubiertaDeAlto(m), pie = (a, b, valor, cap, k, x0 = der) => {
      linea(x0, M.Y(oy + a), x0, M.Y(oy + b), valor, true, { k });
      el('text', { x: x0 + 8, y: (M.Y(oy + a) + M.Y(oy + b)) / 2 + 16, class: 'hasta' }, g).textContent = cap;
    };
    if (Z > 0) pie(0, Z, cm(Z), 'zócalo', 'zocalo');
    pie(Z, H, cm(H - Z), 'mueble', 'cuerpo');
    if (C > 0) pie(H, H + C, cm(C), 'cubierta', 'cubierta');
    pie(0, H + C, cm(H + C), 'total', 'total', der + 74);
  } else {
    linea(der, M.Y(oy + H), der, M.Y(oy), `${cm(H)} cm`, true, { k: 'alto' });
    if (Z > 0) linea(der + 54, M.Y(oy + Z), der + 54, M.Y(oy), `zócalo ${cm(Z)}`, true, { k: 'zocalo' });
  }
  if (oy > 0) linea(M.X(ox) - 22, M.Y(oy), M.X(ox) - 22, M.Y(0), `↑ ${cm(oy)} del piso`, true, { k: 'elevacion' }); // altura desde el piso
  const cs = celdas(m);
  if (m.columnas.length > 1 || cs.some((k) => k.hojas > 1 || k.fila >= 1000)) {
    const yb = M.Y(oy) + 20;
    // medida de las puertas (lo que se corta), una por hoja; se escribe el ancho de la puerta y la columna se ajusta
    // (la división queda siempre al centro de la luz de 3 mm entre dos puertas). Sin frente: el ancho del hueco.
    m.columnas.forEach((_, ci) => {
      const c = frenteAbajo(cs, ci);
      if (c.tipo === 'abierto' || c.fila >= 1000) { // hueco, o fila de abajo dividida en partes: el ancho de la columna
        const suyas = cs.filter((k) => k.col === ci), a = Math.min(...suyas.map((k) => k.x0)), b = Math.max(...suyas.map((k) => k.x1));
        return linea(M.X(ox + cuerpoDe(m).dx + a), yb, M.X(ox + cuerpoDe(m).dx + b), yb, cm(b - a), false, { k: 'col', col: ci });
      }
      const F = medidaFrente(m, c);
      for (let i = 0; i < F.hojas; i++) {
        const a = F.x0 + i * (F.hoja + GAP);
        linea(M.X(ox + a), yb, M.X(ox + a + F.hoja), yb, cm(F.hoja), false, { k: 'col-puerta', col: ci, fila: c.fila });
      }
    });
  }
  // medidas dentro de cada frente
  for (const c of cs) {
    if (c.h * M.s < 18 || c.w * M.s < 40) continue;
    // puertas: su medida final (la que se corta, con la luz de 3 mm); el resto: la medida de la sección (editable)
    if (c.tipo === 'puerta' || c.tipo === 'puerta_doble') {
      const F = medidaFrente(m, c);
      el('text', { x: M.X(ox + cuerpoDe(m).dx + c.x), y: M.Y(oy + cuerpoDe(m).dy + c.y) + 4, 'text-anchor': 'middle', class: 'medida-puerta' }, g).textContent = F.hojas > 1 ? `${F.hojas} × ${cm(F.hoja)} × ${cm(F.h)}` : `${cm(F.w)} × ${cm(F.h)}`;
    } else el('text', { x: M.X(ox + cuerpoDe(m).dx + c.x), y: M.Y(oy + cuerpoDe(m).dy + c.y) + 4, 'text-anchor': 'middle', ...editable({ k: 'cel', col: c.col, fila: c.fila }) }, g).textContent = `${cm(c.w)} × ${cm(c.h)}`;
  }
}

// ===================== interacción en la vista frontal =====================
let gesto = null;
const local = (m, p) => { const cu = cuerpoDe(m); return { x: p.x - xF(m) - cu.dx, y: p.y - +m.elevacion - cu.dy }; };

let gInf = null;
plano.addEventListener('pointerdown', (e) => {
  if (vista === 'planta') return planta.down(e);
  if (vista === 'inferior') {
    const cota = e.target.closest('[data-cota]'); if (cota) { e.preventDefault(); editarCota(cota); return; }
    const t = e.target.closest('[data-tipo^="zoc-"]'), m = moduloInferior();
    if (!t || !m) { if (m) { sel = { tipo: 'modulo', m: m.id }; render(); } return; }
    const M = mapaInf(), r = plano.getBoundingClientRect();
    plano.setPointerCapture(e.pointerId);
    sel = { tipo: 'zocalo', m: m.id };
    gInf = { tipo: t.dataset.tipo, lado: t.dataset.lado, x0: M.x(e.clientX - r.left), z0: M.z(e.clientY - r.top), ini: marcoZocalo(m), antes: JSON.stringify(modelo) };
    render(); return;
  }
  if (e.button > 0) return;
  const M = mapa(), r = plano.getBoundingClientRect();
  const p = { x: M.x(e.clientX - r.left), y: M.y(e.clientY - r.top) };
  const cota = e.target.closest('[data-cota]');
  if (cota) { e.preventDefault(); editarCota(cota); return; }
  const t = e.target.closest('[data-tipo]');
  plano.setPointerCapture(e.pointerId);

  if (herr === 'medir') { // huincha en Frente: 2 clics = una cota guardada
    const q = imanFrente(p);
    if (!medF) { medF = q; cursorF = q; dibujarPlano(); return; }
    const a = [medF.x, medF.y], b = [q.x, q.y]; medF = null; cursorF = null;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .5) { dibujarPlano(); return; }
    const id = uid('med'), muro = muroActivo()?.i ?? null;
    cambiar((d) => { d.medidas = [...(d.medidas || []), { id, vista: 'frente', muro, a, b }]; });
    aviso(`Medida: ${cm(Math.hypot(b[0] - a[0], b[1] - a[1]))} cm. Clic derecho sobre ella y Supr para borrarla.`);
    return;
  }
  if (t?.dataset.tipo === 'medida') { sel = { tipo: 'medida', id: t.dataset.id }; render(); return; }
  if (herr === 'dibujar') { gesto = { tipo: 'dibujar', a: { x: snap(p.x, 1), y: Math.max(0, snap(p.y, 1)) }, b: null }; return; }
  // Espacio vacío: recuadro de selección (si casi no se mueve, solo deselecciona)
  if ((herr === 'div-v' || herr === 'div-h') && t?.dataset.tipo === 'zona-muro') { // dividir el muro en zonas (dueño, 2026-11-25)
    const i = +t.dataset.i, z = t.dataset.z != null ? +t.dataset.z : 0, w = murosDe(modelo.espacio)[i];
    const Z = w && zonasMuro(modelo.espacio, i, w.largo, w.alto)[z]; if (!Z) return;
    const eje = herr === 'div-v' ? 'x' : 'y', a = Z[`${eje}0`], b = Z[`${eje}1`], mitad = (a + b) / 2;
    let v = snap(eje === 'x' ? p.x : p.y, 1); if (Math.abs(v - mitad) < 4) v = Math.round(mitad * 10) / 10; // imán a la mitad, como en los frentes
    cortarZona(eje, { i, z, v }); return;
  }
  if (!t || t.dataset.tipo === 'zona-muro') { gesto = { tipo: 'marco', a: p, b: null, suma: e.shiftKey, zona: t ? { i: +t.dataset.i, ...(t.dataset.z != null ? { z: +t.dataset.z } : {}) } : null }; return; }
  if (t.dataset.tipo === 'objeto') {
    const o = objeto(t.dataset.o); if (!o) return;
    sel = { tipo: 'objeto', o: o.id };
    gesto = { tipo: 'obj-f', o: o.id, p0: p, x0: +o.x, z0: +o.z, e0: +o.elevacion || 0, antes: JSON.stringify(modelo) };
    render(); return;
  }
  if (t.dataset.tipo === 'artefacto') { // encimera o lavaplatos: seleccionar y arrastrar a lo largo
    const a = modulo(t.dataset.m)?.artefactos?.find((x) => x.id === t.dataset.a); if (!a) return;
    sel = { tipo: 'artefacto', m: t.dataset.m, a: a.id };
    gesto = { tipo: 'artef-f', m: t.dataset.m, a: a.id, p0: p, c0: centroArtefacto(modulo(t.dataset.m), a.id), antes: JSON.stringify(modelo) };
    render(); return;
  }
  if (t.dataset.tipo === 'vano') { // ventana o puerta: seleccionar y arrastrar
    sel = { tipo: 'vano', i: +t.dataset.i, v: t.dataset.v };
    const x = vanoSel();
    gesto = { tipo: 'vano', p0: p, desde: x.v.desde, ante: x.v.antepecho, antes: JSON.stringify(modelo) };
    render(); return;
  }
  const m = modulo(t.dataset.m);
  const d = t.dataset;
  // Mayús + clic sobre un mueble: lo agrega o lo quita de la selección múltiple
  if (e.shiftKey && herr === 'sel' && d.tipo !== 'div-v' && d.tipo !== 'div-h') { alternar(m.id); return; }

  if ((m.artefacto || m.tipo === 'esquinero') && d.tipo === 'celda') {
    sel = { tipo: 'modulo', m: m.id };
    if (herr === 'sel') gesto = { tipo: 'mover-f', m: m.id, p0: p, x0: xF(m), e0: +m.elevacion || 0, movido: false, antes: JSON.stringify(modelo) };
    render(); return;
  }
  if (d.tipo === 'celda' && (herr === 'div-v' || herr === 'div-h')) {
    const L = local(m, p);
    cambiar(() => (herr === 'div-v' ? dividirV(m, +d.col, +d.fila, L.x) : dividirH(m, +d.col, +d.fila, L.y)));
    sel = trasCortar(m, +d.col, +d.fila); render();
    return;
  }
  if (d.tipo === 'div-v' || d.tipo === 'div-h') {
    const corta = d.tipo === 'div-v' && d.code ? +d.code : null; // división vertical corta
    sel = { tipo: 'div', m: m.id, dir: corta ? 's' : d.tipo === 'div-v' ? 'v' : 'h', col: corta ?? +d.col, fila: d.tipo === 'div-h' ? +d.fila : 0 }; render();
    gesto = { tipo: d.tipo, code: corta, m: m.id, col: +d.col, fila: +d.fila, p0: p, antes: JSON.stringify(modelo), base: JSON.parse(JSON.stringify(m.columnas)) };
    return;
  }
  if (d.tipo === 'tirador') {
    const tt = m.tiradores.find((k) => k.id === d.t);
    sel = { tipo: 'tirador', m: m.id, t: tt.id };
    gesto = { tipo: 'tirador', m: m.id, t: tt.id, p0: p, dx: +tt.dx, dy: +tt.dy, antes: JSON.stringify(modelo) };
    render(); return;
  }
  if (d.tipo === 'celda') sel = { tipo: 'frente', m: m.id, col: +d.col, fila: +d.fila };
  else if (d.tipo === 'zocalo') sel = { tipo: 'zocalo', m: m.id };
  if ((d.tipo === 'celda' || d.tipo === 'zocalo') && herr === 'sel') gesto = { tipo: 'mover-f', m: m.id, p0: p, x0: xF(m), e0: +m.elevacion || 0, movido: false, antes: JSON.stringify(modelo) };
  render();
});

plano.addEventListener('pointermove', (e) => {
  if (vista === 'planta') return planta.move(e);
  if (vista === 'frente' && medF) { const M = mapa(), r = plano.getBoundingClientRect(); cursorF = imanFrente({ x: M.x(e.clientX - r.left), y: M.y(e.clientY - r.top) }); dibujarPlano(); return; }
  if (vista === 'inferior') {
    if (!gInf) return;
    const m = moduloInferior(); if (!m) return;
    const M = mapaInf(), r = plano.getBoundingClientRect(), x = M.x(e.clientX - r.left), z = M.z(e.clientY - r.top);
    const W = +m.ancho, D = +m.profundidad, k = gInf.ini, dx = snap(x - gInf.x0, .5), dz = snap(z - gInf.z0, .5), cl = (v) => Math.max(0, r1(v));
    if (gInf.tipo === 'zoc-mover') { // mover el marco completo dentro del mueble
      const mx = Math.max(-k.izq, Math.min(k.der, dx)), mz = Math.max(-k.atras, Math.min(k.frente, dz));
      m.zocalo_izq = cl(k.izq + mx); m.zocalo_der = cl(k.der - mx); m.zocalo_atras = cl(k.atras + mz); m.zocalo_retiro = cl(k.frente - mz);
    } else { // un lado: cambia ese retiro
      if (gInf.lado === 'i') m.zocalo_izq = cl(k.izq + dx);
      if (gInf.lado === 'd') m.zocalo_der = cl(k.der - dx);
      if (gInf.lado === 'a') m.zocalo_atras = cl(k.atras + dz);
      if (gInf.lado === 'f') m.zocalo_retiro = cl(k.frente - dz);
    }
    const v = marcoZocalo(m); m.zocalo_izq = r1(v.izq); m.zocalo_der = r1(v.der); m.zocalo_atras = r1(v.atras); m.zocalo_retiro = r1(v.frente);
    estadoEl.textContent = `Retiros: frente ${cm(v.frente)} · atrás ${cm(v.atras)} · izq. ${cm(v.izq)} · der. ${cm(v.der)} cm`;
    render({ panel: false }); return;
  }
  const M = mapa(), r = plano.getBoundingClientRect();
  const p = { x: M.x(e.clientX - r.left), y: M.y(e.clientY - r.top) };
  estadoEl.textContent = `${ayuda()}   ·   x ${cm(p.x)} · y ${cm(Math.max(0, p.y))} cm`;
  if (!gesto) return;
  if (gesto.tipo === 'obj-f') {
    const o = objeto(gesto.o); if (!o) return;
    const W = muroActivo(), d = snap(p.x - gesto.p0.x, .5);
    o.x = r1(gesto.x0 + d * (W ? W.u[0] : 1)); o.z = r1(gesto.z0 + d * (W ? W.u[1] : 0));
    o.elevacion = Math.max(0, snap(gesto.e0 + p.y - gesto.p0.y, .5));
    render({ panel: false }); return;
  }
  if (gesto.tipo === 'artef-f') {
    if (!gesto.c0) return;
    const W = muroActivo(), d = snap(p.x - gesto.p0.x, .5); // a lo largo del muro; pasa al mueble vecino si la cubierta sigue
    const mid = moverArtefacto(modelo, gesto.m, gesto.a, gesto.c0[0] + d * (W ? W.u[0] : 1), gesto.c0[1] + d * (W ? W.u[1] : 0));
    if (!mid) { estadoEl.textContent = 'Ahí no se apoya completo: necesita cubierta debajo'; return; }
    if (mid !== gesto.m) { gesto.m = mid; sel = { tipo: 'artefacto', m: mid, a: gesto.a }; }
    render({ panel: false }); return;
  }
  if (gesto.tipo === 'mover-f') { // mover el mueble a lo largo del frente (o del muro)
    const m = modulo(gesto.m); if (!m) return;
    if (!gesto.movido) { // aún es un clic; al pasar 4 px se decide el eje: hacia los lados o en altura
      const ax = Math.abs(p.x - gesto.p0.x) * M.s, ay = Math.abs(p.y - gesto.p0.y) * M.s;
      if (Math.max(ax, ay) < 4) return;
      gesto.eje = ay > ax && !m.artefacto ? 'v' : 'h'; // las cocinas van directo al piso
    }
    gesto.movido = true;
    if (gesto.eje === 'v') { // en altura (ej. un aéreo): imán al piso, la cubierta o el mueble de abajo, el de arriba y el techo
      const h = +m.alto;
      let y = Math.max(0, snap(gesto.e0 + p.y - gesto.p0.y, .5));
      if (!e.altKey) {
        let mejor = 3;
        for (const o of obstaculosAltura(m)) for (const c of [o.b, o.a - h]) if (c >= 0 && Math.abs(y - c) < mejor) { mejor = Math.abs(y - c); y = c; }
      }
      const d = r1(y) - (+m.elevacion || 0);
      for (const o of grupoDe(m)) o.elevacion = r1(Math.max(0, (+o.elevacion || 0) + d)); // mueble agrupado: va completo
      estadoEl.textContent = `Altura desde el piso: ${cm(m.elevacion)} cm (Alt: sin imán)`;
      render({ panel: false }); return;
    }
    const w = +m.ancho;
    let s = snap(gesto.x0 + p.x - gesto.p0.x, .5);
    if (!e.altKey) { // imán: se pega a los bordes vecinos a menos de 3 cm (Alt lo desactiva)
      let mejor = 3;
      for (const o of obstaculosFrente(m)) {
        for (const c of [o.b, o.a - w]) if (Math.abs(s - c) < mejor) { mejor = Math.abs(s - c); s = c; }
      }
    }
    const x0 = +m.x, z0 = +m.z;
    moverFrente(m, s - xF(m));
    for (const o of grupoDe(m)) if (o !== m) { o.x = r1(+o.x + +m.x - x0); o.z = r1(+o.z + +m.z - z0); } // mueble agrupado: va completo
    render({ panel: false }); return;
  }
  if (gesto.tipo === 'vano') {
    const x = vanoSel(); if (!x) return;
    x.raw.desde = Math.min(Math.max(0, snap(gesto.desde + p.x - gesto.p0.x, .5)), x.w.largo - x.v.ancho);
    if (!VANOS[x.v.tipo].puerta) x.raw.antepecho = Math.min(Math.max(0, snap(gesto.ante + p.y - gesto.p0.y, .5)), x.w.alto - x.v.alto);
    render({ panel: false }); return;
  }
  if (gesto.tipo === 'marco') {
    gesto.b = p; dibujarPlano();
    const a = gesto.a;
    el('rect', { x: M.X(Math.min(a.x, p.x)), y: M.Y(Math.max(a.y, p.y)), width: Math.abs(p.x - a.x) * M.s, height: Math.abs(p.y - a.y) * M.s, class: 'marco' }, plano);
    return;
  }
  if (gesto.tipo === 'dibujar') {
    gesto.b = { x: snap(p.x, 1), y: Math.max(0, snap(p.y, 1)) };
    dibujarPlano();
    const a = gesto.a, b = gesto.b;
    const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    el('rect', { x: M.X(x0), y: M.Y(y0 + h), width: w * M.s, height: h * M.s, class: 'borrador' }, plano);
    const tx = el('g', { class: 'cota' }, plano);
    el('text', { x: M.X(x0 + w / 2), y: M.Y(y0 + h) - 8, 'text-anchor': 'middle' }, tx).textContent = `${cm(w)} × ${cm(h)} cm`;
    return;
  }
  const m = modulo(gesto.m);
  if (gesto.tipo === 'div-v') {
    if (gesto.code) { // división vertical corta: reparte el ancho entre sus 2 partes
      const dv = leerDivision(gesto.code), base = ubicar({ columnas: gesto.base }, dv.col, dv.fila), nodo = frenteDe(m, dv.col, dv.fila); if (!base || !nodo) return;
      const d = snap(p.x - gesto.p0.x, .5), x = +base.frente.columnas[dv.i].ancho + d, y = +base.frente.columnas[dv.i + 1].ancho - d;
      if (x < 5 || y < 5) return;
      medidaManual(m);
      nodo.columnas[dv.i].ancho = x; nodo.columnas[dv.i + 1].ancho = y;
      render({ panel: false }); return;
    }
    const cols = gesto.base, i = gesto.col;
    const d = snap(p.x - gesto.p0.x, .5);
    const a = +cols[i].ancho + d, b = +cols[i + 1].ancho - d;
    if (a < 5 || b < 5) return;
    if (!m.puertas_manual && m.tipo !== 'esquinero') { m.puertas_manual = true; aviso(`Medida a mano en «${m.nombre}»: sus puertas ya no se igualan solas. En el panel del mueble puedes volver a igualarlas.`); }
    m.columnas[i].ancho = a; m.columnas[i + 1].ancho = b;
  } else if (gesto.tipo === 'div-h') {
    const base = ubicar({ columnas: gesto.base }, gesto.col, gesto.fila), ahora = ubicar(m, gesto.col, gesto.fila); if (!base || !ahora) return;
    const fr = base.frentes, j = base.i;
    const d = snap(gesto.p0.y - p.y, .5); // bajar el divisor agranda el frente de arriba
    const a = +fr[j].alto + d, b = +fr[j + 1].alto - d;
    if (a < 5 || b < 5) return;
    ahora.frentes[j].alto = a; ahora.frentes[j + 1].alto = b;
  } else if (gesto.tipo === 'tirador') {
    const tt = m.tiradores.find((k) => k.id === gesto.t);
    let dx = snap(gesto.dx + p.x - gesto.p0.x, .5), dy = snap(gesto.dy + p.y - gesto.p0.y, .5);
    if (Math.abs(dx) < 1) dx = 0; if (Math.abs(dy) < 1) dy = 0; // imán al eje central del frente
    tt.dx = dx; tt.dy = dy;
  }
  render({ panel: false });
});

plano.addEventListener('pointerup', (e) => {
  if (vista === 'planta') return planta.up(e);
  if (vista === 'inferior') {
    if (!gInf) return;
    const g = gInf; gInf = null;
    if (JSON.stringify(modelo) !== g.antes) { hist.push(g.antes); fut.length = 0; guardar(); }
    render(); return;
  }
  if (!gesto) return;
  const g = gesto; gesto = null;
  if (g.tipo === 'obj-f') { // al soltar: se apoya en la superficie más alta que quede debajo (cubierta, repisa o piso)
    const o = objeto(g.o);
    if (o && OBJETOS[o.tipo]?.apoyo === 'techo') { o.cable = r1(Math.max(0, +o.cable + g.e0 - +o.elevacion)); } // colgante: el cable se ajusta
    else if (o) { const ap = apoyosEn(+o.x, +o.z).filter((a) => a.y <= +o.elevacion + 4); const a = ap[ap.length - 1]; o.elevacion = r1(a ? a.y : 0); aviso(`${o.nombre}: ${a ? a.nombre.toLowerCase() : 'piso'} (a ${cm(o.elevacion)} cm del piso).`); }
    if (JSON.stringify(modelo) !== g.antes) { hist.push(g.antes); fut.length = 0; guardar(); }
    render(); return;
  }
  if (g.tipo === 'marco') {
    const M = mapa();
    if (!g.b || Math.hypot((g.b.x - g.a.x) * M.s, (g.b.y - g.a.y) * M.s) < 4) { if (!g.suma) sel = g.zona ? { tipo: 'muro', ...g.zona } : null; render(); return; }
    const x0 = Math.min(g.a.x, g.b.x), x1 = Math.max(g.a.x, g.b.x), y0 = Math.min(g.a.y, g.b.y), y1 = Math.max(g.a.y, g.b.y);
    const ids = modulosFrente().filter((m) => xF(m) + +m.ancho > x0 && xF(m) < x1 && +m.elevacion + +m.alto > y0 && +m.elevacion < y1).map((m) => m.id);
    seleccionarVarios(ids, g.suma);
    return;
  }
  if (g.tipo === 'dibujar') {
    if (!g.b) return render();
    const x0 = Math.min(g.a.x, g.b.x), y0 = Math.min(g.a.y, g.b.y), w = Math.abs(g.b.x - g.a.x), h = Math.abs(g.b.y - g.a.y);
    if (w < 10 || h < 10) return render();
    const elev = y0 < 6 ? 0 : y0; // cerca del piso: se apoya en el piso
    const m = nuevoModulo({ x: x0, elevacion: elev, ancho: w, alto: elev ? h : h + y0 });
    const Wm = muroActivo();
    if (Wm) { m.x = Wm.O[0] + x0 * Wm.u[0]; m.z = Wm.O[1] + x0 * Wm.u[1]; m.rotacion = Wm.rot; }
    cambiar((d) => d.modulos.push(m));
    sel = { tipo: 'modulo', m: m.id };
    setHerr('sel'); render();
    return;
  }
  if (JSON.stringify(modelo) !== g.antes) { hist.push(g.antes); fut.length = 0; modelo.modulos.forEach(normalizar); guardar(); }
  render();
});

// ----- edición directa de una cota: campo de texto encima de la medida
// Ancho, alto, zócalo y columnas aceptan un número. En un frente se acepta "ancho × alto"
// (o solo el alto). Enter o salir del campo aplica; Esc cancela.
function editarCota(t) {
  document.querySelector('.ed-cota-input')?.remove();
  const m = modulo(t.dataset.m); if (!m) return;
  const k = t.dataset.cota, col = +t.dataset.col, fila = +t.dataset.fila;
  if (k === 'cubierta') { // el espesor de la cubierta es el de su tipo (común o sinterizado): no se escribe, se cambia en su panel
    sel = { tipo: 'cubierta', m: m.id }; render();
    aviso(`La cubierta mide ${cm(espesorCub(m))} cm: es la medida de su tipo (común ${cm(CT)} · sinterizado ${cm(CT_SIN)}). Para cambiarla, usa «Cubierta de sinterizado» en su panel.`); return;
  }
  const cs = celdas(m), c = cs.find((x) => x.col === col && x.fila === fila);
  const V = vecinosFrente(m), VA = vecinosAltura(m);
  const mz = marcoZocalo(m);
  const valor = { ancho: m.ancho, alto: m.alto, cuerpo: +m.alto - Zde(m), total: +m.alto + cubiertaDeAlto(m), zocalo: m.zocalo, elevacion: m.elevacion, col: m.columnas[col]?.ancho,
    'col-puerta': c ? medidaFrente(m, c).hoja : 0,
    zocalo_retiro: mz.frente, zocalo_atras: mz.atras, zocalo_izq: mz.izq, zocalo_der: mz.der,
    'dist-izq': V.izq ? V.x0 - V.izq.x : 0, 'dist-der': V.der ? V.der.x - V.x1 : 0,
    'dist-abajo': VA.abajo ? VA.y0 - VA.abajo.y : 0, 'dist-arriba': VA.arriba ? VA.arriba.y - VA.y1 : 0 }[k];
  const inp = document.createElement('input');
  inp.className = 'ed-cota-input';
  inp.value = k === 'cel' ? `${cm(c.w)} × ${cm(c.h)}` : cm(valor);
  inp.setAttribute('aria-label', 'Medida en cm');
  const r = t.getBoundingClientRect(), L = lienzo.getBoundingClientRect();
  inp.style.left = `${r.left - L.left + r.width / 2}px`; inp.style.top = `${r.top - L.top + r.height / 2}px`;
  lienzo.append(inp);
  inp.focus(); inp.select();
  let hecho = false;
  const cerrar = (aplicar) => {
    if (hecho) return; hecho = true;
    const txt = inp.value.replace(/,/g, '.'); inp.remove();
    if (!aplicar) return;
    const nums = (txt.match(/\d+(\.\d+)?/g) || []).map(Number);
    if (!nums.length) return;
    sel = k === 'cel' ? { tipo: 'frente', m: m.id, col, fila } : k.startsWith('zocalo_') ? { tipo: 'zocalo', m: m.id } : { tipo: 'modulo', m: m.id };
    cambiar(() => {
      if (k === 'dist-izq' && V.izq) moverFrente(m, V.izq.x + nums[0] - V.x0);
      else if (k === 'dist-der' && V.der) moverFrente(m, V.der.x - nums[0] - V.x1);
      else if ((k === 'dist-abajo' && VA.abajo) || (k === 'dist-arriba' && VA.arriba)) {
        const d = k === 'dist-abajo' ? VA.abajo.y + nums[0] - VA.y0 : VA.arriba.y - nums[0] - VA.y1;
        for (const o of grupoDe(m)) o.elevacion = r1(Math.max(0, (+o.elevacion || 0) + d));
      }
      else if (k === 'cel') {
        // "40 × 37" → ancho de columna y alto del frente; un solo número → alto del frente
        if (nums.length > 1 && Math.abs(nums[0] - c.w) > .05) aplicarCampo(m, 'c.ancho', nums[0], { col, fila });
        const alto = nums.length > 1 ? nums[1] : nums[0];
        if (Math.abs(alto - c.h) > .05) aplicarCampo(m, 'f.alto', alto, { col, fila });
      } else if (k === 'col') aplicarCampo(m, 'c.ancho', nums[0], { col });
      else if (k === 'col-puerta') aplicarCampo(m, 'c.ancho', Math.round(anchoColumnaPara(m, c, nums[0]) * 1000) / 1000, { col, fila });
      else aplicarCampo(m, k, nums[0]);
    });
  };
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); cerrar(true); }
    if (e.key === 'Escape') { e.preventDefault(); cerrar(false); }
  });
  inp.addEventListener('blur', () => cerrar(true));
}

// ----- divisiones (dueño, 2026-11-29): «Dividir |» corta solo la sección que se toca
function dividirV(m, ci, fi, xLocal) {
  const c = celdas(m).find((k) => k.col === ci && k.fila === fi), u = c && ubicar(m, ci, fi); if (!u) return;
  let a = snap(xLocal - c.x0, .5);
  if (Math.abs(a - c.w / 2) < 2) a = c.w / 2; // imán a la mitad
  const b = c.w - a; if (a < 5 || b < 5) return;
  const sola = u.frentes.length === 1;
  if (sola && u.padre && u.padre.columnas.length >= MAX_PARTES) { aviso(`Una fila lleva hasta ${MAX_PARTES} partes.`); return; }
  let primera = fi, segunda = null; // la parte izquierda y la derecha: [columna, fila]
  if (sola && !u.padre) { // la sección es toda la columna: se parte la columna del mueble
    reindexar(m, (copiar) => { const col = m.columnas[ci]; col.ancho = a; m.columnas.splice(ci + 1, 0, { ancho: b, frentes: col.frentes.map(copiar) }); });
    segunda = [ci + 1, fi];
  } else if (sola) { // la sección es toda una parte: se agrega otra parte a su lado
    reindexar(m, (copiar) => { u.columna.ancho = a; u.padre.columnas.splice(u.parte + 1, 0, { ancho: b, frentes: u.frentes.map(copiar) }); });
    primera = idParte(u.idPadre, u.parte, 0); segunda = [ci, idParte(u.idPadre, u.parte + 1, 0)];
  } else { // hay otras filas arriba o abajo: esta fila pasa a tener 2 partes, entre divisiones fijas
    const f = u.frente, division = f.division;
    reindexar(m, (copiar) => {
      const otra = copiar(f), nodo = { tipo: 'sub', alto: f.alto, columnas: [{ ancho: a, frentes: [f] }, { ancho: b, frentes: [otra] }] };
      delete f.division; delete otra.division; if (division != null) nodo.division = division;
      u.frentes[u.i] = nodo;
    });
    primera = idParte(fi, 0, 0); segunda = [ci, idParte(fi, 1, 0)];
    for (const k of Object.keys(m.materiales || {})) { // el color de la división de abajo queda en la fila completa
      const pre = `f|${ci}|${primera}|div`; if (k !== pre && !k.startsWith(`${pre}|`)) continue;
      m.materiales[`f|${ci}|${fi}|div${k.slice(pre.length)}`] = m.materiales[k]; delete m.materiales[k];
    }
  }
  const suyos = (m.tiradores || []).filter((t) => t.col === ci && t.fila === primera);
  for (const t of suyos) { // cada tirador queda en la parte donde cae su posición, en el mismo lugar del mueble
    const x = c.x + +t.dx, der = x > c.x0 + a;
    if (der) { [t.col, t.fila] = segunda; t.dx = r1(x - (c.x0 + a + b / 2)); } else t.dx = r1(x - (c.x0 + a / 2));
    if (Math.abs(t.dx) > Math.max(0, (der ? b : a) / 2 - 4)) m.tiradores = m.tiradores.filter((o) => o !== t); // quedó contra el corte: se ubica de nuevo
  }
  completarTiradores(m, [[ci, primera], segunda], suyos[0]);
}
// Al dividir una sección que tenía tirador, la parte que quedó sin uno recibe el suyo, en su lugar de siempre
function completarTiradores(m, secciones, base) {
  if (!base) return;
  for (const [col, fila] of secciones) if (!m.tiradores.some((t) => t.col === col && t.fila === fila)) rehacerTiradores(m, col, fila, base);
}
function dividirH(m, ci, fi, yLocal) {
  const c = celdas(m).find((k) => k.col === ci && k.fila === fi), u = c && ubicar(m, ci, fi); if (!u) return;
  let arriba = snap(c.y1 - yLocal, .5);
  if (Math.abs(arriba - c.h / 2) < 2) arriba = c.h / 2;
  const abajo = c.h - arriba; if (arriba < 5 || abajo < 5 || u.frentes.length >= 99) return;
  reindexar(m, (copiar) => { const f = u.frente, otra = copiar(f); f.alto = arriba; otra.alto = abajo; delete f.division; u.frentes.splice(u.i + 1, 0, otra); }); // la división de abajo queda con la fila de abajo
  const nueva = u.base + u.i + 1, suyos = (m.tiradores || []).filter((t) => t.col === ci && t.fila === fi);
  for (const t of suyos) { // el tirador queda en el frente donde cae su posición
    const y = c.y + +t.dy, bajo = y < c.y1 - arriba;
    if (bajo) { t.fila = nueva; t.dy = r1(y - (c.y0 + abajo / 2)); } else t.dy = r1(y - (c.y1 - arriba / 2));
    if (Math.abs(t.dy) > Math.max(0, (bajo ? abajo : arriba) / 2 - 2)) m.tiradores = m.tiradores.filter((o) => o !== t);
  }
  completarTiradores(m, [[ci, fi], [ci, nueva]], suyos[0]);
}
function unirAbajo(m, ci, fi) {
  const u = ubicar(m, ci, fi); if (!u || u.i >= u.frentes.length - 1) return;
  reindexar(m, () => {
    const a = u.frente, b = u.frentes[u.i + 1], queda = !esSub(a) && esSub(b) ? b : a; // si una está dividida en partes, queda esa
    queda.alto = +a.alto + +b.alto;
    if (b.division != null) queda.division = b.division; else delete queda.division;
    u.frentes.splice(u.i, 2, queda);
  });
}
function unirDerecha(m, ci) {
  if (ci >= m.columnas.length - 1) return;
  reindexar(m, () => { m.columnas[ci].ancho = +m.columnas[ci].ancho + +m.columnas[ci + 1].ancho; m.columnas.splice(ci + 1, 1); });
}
// Une la parte i de una fila dividida con la de su derecha; si queda una sola parte, la fila deja de estar dividida
function unirPartes(m, ci, fi, i) {
  const u = ubicar(m, ci, fi), nodo = u?.frente; if (!esSub(nodo) || i >= nodo.columnas.length - 1) return;
  reindexar(m, () => {
    nodo.columnas[i].ancho = +nodo.columnas[i].ancho + +nodo.columnas[i + 1].ancho; nodo.columnas.splice(i + 1, 1);
    if (nodo.columnas.length > 1) return;
    const filas = nodo.columnas[0].frentes;
    if (nodo.division != null) filas[filas.length - 1].division = nodo.division;
    u.frentes.splice(u.i, 1, ...filas);
  });
}

// ----- tiradores: ubicación por defecto según el tipo de frente
function ubicarTirador(m, ci, fi, modeloT, punto = null) {
  const c = celdas(m).find((k) => k.col === ci && k.fila === fi);
  const def = tiradorDef(modeloT);
  const f = frenteDe(m, ci, fi);
  const t = { id: uid('t'), modelo: modeloT, color: 'negro', col: ci, fila: fi, dx: 0, dy: 0, rot: 0 };
  const largo = /barra/.test(modeloT);
  if (punto) { t.dx = snap(punto.x - c.x, .5); t.dy = snap(punto.y - c.y, .5); }
  else if (esExtraible(f)) { t.dy = Math.max(0, snap(c.h / 2 - (largo ? def.largo / 2 : 0) - 6, .5)); if (largo) t.rot = 90; } // vertical, arriba
  else { // reglas de tirador-auto.js; en una puerta de varias hojas, el siguiente va en la hoja que aún no tiene
    const forma = /^boton/.test(modeloT) ? 'boton' : /perfil/.test(modeloT) ? 'perfil' : 'barra';
    const ub = ubicacionesTirador({ c, f, forma, largo: def.largo, grosor: forma === 'boton' ? def.largo : def.piezas?.[0]?.h || 1, margen: margenTirador(m, f), alta: puertaAlta(m, c), piso: (+m.elevacion || 0) + c.y0 });
    const u = ub[(m.tiradores || []).filter((x) => x.col === ci && x.fila === fi).length % ub.length];
    t.dx = snap(u.dx, .5); t.dy = snap(u.dy, .5); t.rot = u.rot;
  }
  if (punto && largo && (f.tipo !== 'cajon' || esExtraible(f))) t.rot = 90;
  if (Math.abs(t.dx) < 1) t.dx = 0; if (Math.abs(t.dy) < 1) t.dy = 0;
  return t;
}

// ===================== 3D: clic para seleccionar =====================
let toque = null;
// ----- extruir una cara de la cubierta en 3D: al tocar la cara, la vista gira para que esa dirección quede
// de lado a lado en la pantalla; luego se arrastra su flecha (o la misma cara) y la placa completa crece o se achica.
const NORMAL_CUB = { frente: [0, 1], atras: [0, -1], izq: [-1, 0], der: [1, 0] };
function caraCubierta(m, lado) {
  const cb = cubiertaDe(m), r = +m.rotacion || 0, y = +m.elevacion + +m.alto + espesorCub(m) / 2;
  const [lx, lz] = { frente: [(cb.x0 + cb.x1) / 2, cb.z1], atras: [(cb.x0 + cb.x1) / 2, cb.z0], izq: [cb.x0, (cb.z0 + cb.z1) / 2], der: [cb.x1, (cb.z0 + cb.z1) / 2] }[lado];
  const [dx, dz] = girar(lx, lz, r), [nx, nz] = girar(...NORMAL_CUB[lado], r);
  return { c: [+m.x + dx, y, +m.z + dz], n: [nx, 0, nz] };
}
function aPantalla([x, y, z]) { // punto del mundo (cm) → px de pantalla
  const s = st.scale, P = st.proyeccion(), q = P.transformPoint(new DOMPoint(x * s, -y * s, z * s, 1)), r = escena.getBoundingClientRect();
  return [r.left + r.width / 2 + q.x / q.w, r.top + r.height / 2 + q.y / q.w];
}
function orientarHacia(n) { // gira la cámara para que la normal n apunte hacia la derecha de la pantalla
  const [rx0, ry0] = st.angles; let mejor = ry0, puntaje = -2;
  for (let ry = 0; ry < 360; ry += 5) {
    st.set(-16, ry);
    const a = aPantalla([0, 0, 0]), b = aPantalla([n[0] * 100, 0, n[2] * 100]), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const p = dx / L - Math.abs(dy) / L * .5;
    if (p > puntaje) { puntaje = p; mejor = ry; }
  }
  st.set(rx0, ry0); st.view(-16, mejor);
}
cotasMuros = iniciarCotasMuros({ st, lienzo, escribir: (i, j, v) => planta.escribirCota(i, j, v), leer: () => (vista === '3d' && capas.muros && capas.cotas_muros && !aislado && !v34 ? modelo.espacio : null) });
cotas3d = iniciarCotas3d({ secciones: cotasSeccion, st, lienzo, leer: placaElegida, escribir: escribirRecorte });
flechas = iniciarExtrusion({ st, lienzo, aPantalla, leer: manejadoresSel, foto: () => JSON.stringify(modelo), mover: extruirMover, soltar: extruirSoltar });
let extr = null;
function empezarExtruir(e) {
  const m = modulo(sel.m), lado = sel.cara, { c, n } = caraCubierta(m, lado);
  const a = aPantalla(c), b = aPantalla([c[0] + n[0] * 10, c[1], c[2] + n[2] * 10]);
  extr = { m: m.id, lado, x0: e.clientX, y0: e.clientY, v0: cubiertaDe(m).v[lado], vx: (b[0] - a[0]) / 10, vy: (b[1] - a[1]) / 10, antes: JSON.stringify(modelo) };
  e.stopPropagation(); e.preventDefault();
  window.addEventListener('pointermove', moverExtruir); window.addEventListener('pointerup', soltarExtruir);
}
function moverExtruir(e) {
  if (!extr) return;
  const m = modulo(extr.m), q = extr.vx * extr.vx + extr.vy * extr.vy || 1;
  const d = ((e.clientX - extr.x0) * extr.vx + (e.clientY - extr.y0) * extr.vy) / q; // cm a lo largo de la normal
  m[`vuelo_${extr.lado}`] = Math.max(0, Math.min(150, snap(extr.v0 + d, .5)));
  estadoEl.textContent = `Vuelo ${LADOS_CUB[extr.lado]}: ${cm(cubiertaDe(m).v[extr.lado])} cm   ·   suelta para terminar`;
  render({ panel: false });
}
function soltarExtruir() {
  window.removeEventListener('pointermove', moverExtruir); window.removeEventListener('pointerup', soltarExtruir);
  const g = extr; extr = null; if (!g) return;
  if (JSON.stringify(modelo) !== g.antes) { hist.push(g.antes); fut.length = 0; guardar(); }
  toque = null; render();
  const m = modulo(g.m); if (m) aviso(`Vuelo ${LADOS_CUB[g.lado]}: ${cm(cubiertaDe(m).v[g.lado])} cm. Ctrl+Z deshace.`);
}
// arrastrar la misma cara elegida también extruye (sin girar la vista)
escena.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || sel?.tipo !== 'cubierta' || !sel.cara || vista !== '3d' || modulo(sel.m)?.tipo === 'esquinero') return;
  const f = st.bajo(e.clientX, e.clientY)?.closest('[data-ref]');
  const lado = { front: 'frente', back: 'atras', left: 'izq', right: 'der' }[f?.dataset.cara];
  if (f?.dataset.ref === `${sel.m}|cubierta` && lado === sel.cara) empezarExtruir(e);
}, { capture: true });
escena.addEventListener('pointerdown', (e) => { toque = e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }); // clic derecho o 2 dedos mueven la cámara
escena.addEventListener('pointerup', (e) => {
  if (!toque || Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 5) return;
  if (v34) { // vista 3/4: abre y cierra (en la puerta giratoria, la hoja tocada da una vuelta); una placa fija, para sus luces
    const f = st.bajo(e.clientX, e.clientY), h = /\|esq34\|giro\|([AB])$/.exec(f?.closest?.('[data-ref]')?.dataset.ref || '');
    if (h) { vuelta34(h[1]); return; }
    const p = f?.closest('[data-esq-anim]'); if (p) { alternar34(p.dataset.esqAnim); return; }
    tocarPlaca34(f?.closest('[data-ref]')); return;
  }
  // El motor captura el puntero al arrastrar: se busca la cara que está bajo el cursor.
  const f = st.bajo(e.clientX, e.clientY)?.closest('[data-ref]');
  const nuevo = f ? desdeRef(f.dataset.ref) : null;
  if (nuevo?.m && f.dataset.cara && nuevo.tipo !== 'tirador') { nuevo.ref = f.dataset.ref.split('|').slice(1).join('|'); nuevo.cara3d = f.dataset.cara; } // para las luces de esa placa
  if (herr.startsWith('div') && aislado) { dividir3d(e, nuevo); return; }
  if (abrirEsqConToque(f, nuevo)) return;
  if (abrirRinconConToque(f, nuevo)) return;
  if (nuevo?.tipo === 'frente' && nuevo.m === focoEditor() && modulo(nuevo.m)?.tipo !== 'esquinero') { sel = nuevo; alternarFrenteEd(nuevo); return; }
  sel = nuevo;
  if (sel?.tipo === 'cubierta') sel.cara = { front: 'frente', back: 'atras', left: 'izq', right: 'der' }[f.dataset.cara] || null; // la cara tocada se puede extruir
  render();
  if (sel?.tipo === 'cubierta' && sel.cara && modulo(sel.m)?.tipo !== 'esquinero') { orientarHacia(caraCubierta(modulo(sel.m), sel.cara).n); aviso(`Cara ${LADOS_CUB[sel.cara]} de la cubierta: arrastra su flecha (o la cara) para extruirla.`); }
});
// ----- flechas de extrusión sobre lo elegido (dueño, 2026-11-29, como en Shapr3D) -----
function manejadoresSel() {
  if (vista !== '3d' || v34 || herr !== 'sel' || !sel?.m || sel.tipo === 'multi') return [];
  const m = modulo(sel.m); if (!m) return [];
  try {
    return manejadores(m, sel, { modelo: () => modelo, campo: (x, k, v) => aplicarCampo(x, k, v), aMano: medidaManual, aviso });
  } catch (e) { console.error(e); return []; }
}
// Cada paso del arrastre parte de la foto de antes; si la medida no se puede (queda igual), se mantiene la última buena
function extruirMover(h, v, antes) {
  const bueno = JSON.stringify(modelo);
  modelo = JSON.parse(antes);
  const m = modulo(h.m); if (!m) return;
  const aceptado = (() => { h.poner(m, v); return JSON.stringify(modelo) !== antes; })();
  if (aceptado) { const av = [...limpiarAnexos(modelo), ...sincronizarUniones(modelo)]; modelo.modulos.forEach(normalizar); aviso(`${h.titulo.replace(' (cm)', '')}: ${cm(v)} cm${av.length ? ` · ${av.join('; ')}` : ''}`); }
  else if (Math.abs(v - h.valor) > .05) modelo = JSON.parse(bueno);
  render({ panel: false });
}
function extruirSoltar(h, antes) {
  if (JSON.stringify(modelo) !== antes) { hist.push(antes); fut.length = 0; guardar(); }
  toque = null; validarSel(); render();
}
// Después de un corte queda elegida la sección tocada (si pasó a tener partes, la primera)
const trasCortar = (m, col, fila) => ({ tipo: 'frente', m: m.id, col, fila: esSub(frenteDe(m, col, fila)) ? idParte(fila, 0, 0) : fila });
// Dividir una sección en el 3D de «Ver solo este mueble» (dueño, 2026-11-28): el punto tocado se pasa a medidas del
// mueble (x desde su costado izquierdo mirando el frente, y desde el piso de su elevación), igual que en Frente.
function dividir3d(e, s) {
  const m = s?.m && modulo(s.m);
  if (m?.tipo === 'esquinero') { dividirHojaEsq(e, m); return; }
  if (!m || s.tipo !== 'frente' || m.artefacto) { aviso('Toca una puerta, un cajón o una sección abierta para dividirla.'); return; }
  const p = st.pick(e.clientX, e.clientY); if (!p) return;
  const [lx] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0));
  const cu = cuerpoDe(m), ly = p.y - (+m.elevacion || 0) - cu.dy;
  cambiar(() => (herr === 'div-v' ? dividirV(m, s.col, s.fila, lx - cu.dx) : dividirH(m, s.col, s.fila, ly)));
  sel = trasCortar(m, s.col, s.fila); render();
}
// Mover una solución en Planta (dueño, 2026-12-29): se arrastra la columna (o la placa fija y su puerta, juntas) a otro lugar del mismo mueble.
// Se mueve completa y mantiene sus medidas; si el resultado no cumple las reglas del rincón, no cambia nada y se avisa.
function moverSolucion(id, a, b) {
  const m = modulo(id); if (!m || m.tipo === 'esquinero' || m.artefacto) return;
  const cu = cuerpoDe(m), local = (p) => girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0))[0] - cu.dx;
  const en = (x) => celdas(m).find((k) => x >= k.x0 - .5 && x <= k.x1 + .5);
  const ca = en(local(a)), cb = en(local(b)); if (!ca || !cb || ca.col === cb.col) return;
  const n = m.columnas.length, grupo = new Set([ca.col]);
  for (let i = 0; i < n; i++) { const f = m.columnas[i].frentes?.find(esRincon); if (f && !f.rincon.division) { const j = puertaDe(m, i, f); if (i === ca.col || j === ca.col) { grupo.add(i); if (j != null) grupo.add(j); } } }
  if (grupo.has(cb.col)) { aviso('Eso es parte de la misma solución: suéltala sobre otra sección.'); return; }
  const idx = [...grupo].sort((p, q) => p - q), antes = local(b) < (cb.x0 + cb.x1) / 2;
  const orden = (mm) => {
    const cols = mm.columnas, mover = idx.map((i) => cols[i]), resto = cols.filter((_, i) => !grupo.has(i)), ref = cols[cb.col], k = resto.indexOf(ref);
    reindexar(mm, () => { mm.columnas = [...resto.slice(0, antes ? k : k + 1), ...mover, ...resto.slice(antes ? k : k + 1)]; });
    mm.puertas_manual = true;
  };
  const prueba = structuredClone(m); orden(prueba);
  const mal = rincones(prueba, traseraMelamina(prueba) ? tablero(prueba) : 0).find((r) => r.error);
  if (mal) { aviso(`No cabe ahí, no cambió nada: ${mal.error}`); return; }
  const primero = m.columnas[idx[0]];
  cambiar(() => orden(m));
  sel = { tipo: 'frente', m: m.id, col: Math.max(0, m.columnas.indexOf(primero)), fila: 0 }; render();
  aviso('Solución movida completa, con sus medidas. Ctrl+Z deshace.');
}
// Dibujar división en Planta (dueño, 2026-12-29): clic dentro del módulo = línea recta que corta solo la sección tocada
function dividirPlanta(id, p) {
  const m = modulo(id); if (!m || m.artefacto) return;
  if (m.tipo === 'esquinero') { // la línea recta corta el lado donde se hace clic: queda una sección desde el extremo de afuera hasta la línea
    const cu0 = cuerpoDe(m), g = geoEsquinero(cu0.m), [ox, oz] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0)), lx = ox - cu0.dx, lz = oz - cu0.dz;
    const l = lz <= g.fa + g.T ? 'a' : 'b';
    seccionEsquinero(m, l, r1(l === 'a' ? g.X(lx) : g.L - lz)); return;
  }
  const cu = cuerpoDe(m), [lx] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0)), x = lx - cu.dx, c = celdas(m).find((k) => x >= k.x0 && x <= k.x1);
  if (!c) return;
  const col = m.columnas[c.col];
  if (!col || (col.frentes || []).length !== 1) { aviso('Esa columna tiene varias filas: desde arriba no se sabe cuál cortar. Divídela en Frente o en 3D.'); return; }
  cambiar(() => dividirV(m, c.col, c.fila, x));
  sel = trasCortar(m, c.col, c.fila); render();
}
// Arma la puerta de un lado del esquinero como un basal y, en el mismo paso, hace lo pedido (ej. cortarla en filas)
function armarBrazoEd(e, l, luego = null) {
  let r = {};
  cambiar(() => {
    r = armarBrazo(modelo, e, l); if (r.error) return;
    const b = modulo(r.id);
    if (!r.ya) { normalizar(b); rehacerTiradores(b, 0, 0, (e.tiradores || []).find((t) => t?.esq) || { modelo: 'barra-128', color: 'negro' }); }
    luego?.(b);
  });
  if (r.error) { aviso(r.error); return null; }
  sel = { tipo: 'modulo', m: r.id }; render(); if (r.aviso) aviso(r.aviso);
  return modulo(r.id);
}
// Dividir | sobre una hoja del esquinero (dueño, 2026-11-28): desde donde se toca hasta el extremo de afuera queda una
// sección (como «+ Sección en el lado», se edita como un basal) y la hoja se achica; el largo del lado no cambia.
function dividirHojaEsq(e, m) {
  const f = st.bajo(e.clientX, e.clientY)?.closest('[data-ref]'), i = /\|esq\|(\d+)$/.exec(f?.dataset.ref || '');
  const cu = cuerpoDe(m), g = geoEsquinero(cu.m), fr = i ? frentesEsquinero(cu.m, g)[+i[1]] : null;
  if (!fr) { aviso('Toca una hoja del esquinero para cortarla en una sección.'); return; }
  if (fr.central && herr !== 'div-h') { // puerta compartida: Dividir | la parte en 2 puertas iguales (dueño, 2026-11-29)
    if (String(m.union_hojas) === '2') { aviso('La puerta compartida ya son 2 puertas iguales: para volver a una, elige «1 puerta» en el panel.'); return; }
    cambiar(() => { m.union_hojas = '2'; });
    sel = { tipo: 'modulo', m: m.id }; render(); aviso(`Puerta compartida en 2 puertas iguales de ${cm(frentesEsquinero(m).find((f) => f.central).corte)} cm, cada una colgada de su diagonal. En el panel puedes volver a 1.`); return;
  }
  if (herr === 'div-h') { // Dividir — sobre la puerta: el brazo se arma como un basal y se corta donde se toca (dueño, 2026-11-29)
    const p = st.pick(e.clientX, e.clientY), l = fr.lado.toLowerCase(); if (!p) return;
    if (!admiteBrazo(m, l)) { aviso('En este esquinero las puertas van enteras de alto: los brazos se arman en los de piso 2a, 2b y space corner.'); return; }
    armarBrazoEd(m, l, (b) => dividirH(b, 0, 0, p.y - (+m.elevacion || 0) - cuerpoDe(b).dy));
    return;
  }
  const p = st.pick(e.clientX, e.clientY); if (!p) return;
  const [ox, oz] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0)), lx = ox - cu.dx, lz = oz - cu.dz, xn = g.X(lx);
  const l = fr.lado === 'B' ? 'b' : 'a', w = r1(l === 'a' ? xn : g.L - lz); // del extremo de afuera hasta donde se tocó
  seccionEsquinero(m, l, w);
}
function seccionEsquinero(m, l, w) {
  if (w < 25) { aviso('La sección queda bajo 25 cm: toca más hacia el centro de la hoja.'); return; }
  const A0 = +m.ancho, P0 = +m.profundidad; let r = {};
  cambiar(() => {
    r = agregarSeccion(modelo, m, l, w); if (r.error) return;
    if (m.solucion !== '3') ajustarEsquineroConVecinos(modelo, m, { ancho: A0, profundidad: P0 }); // el lado vuelve a su largo: se achica la hoja
  });
  if (r.error) { aviso(r.error); return; }
  sel = { tipo: 'modulo', m: r.id }; render();
  const he = hojasEditables(cuerpoDe(m).m); aviso(`Sección de ${cm(w)} cm en el lado ${l === 'a' ? 1 : 2}${he ? `; la hoja quedó en ${cm(l === 'a' ? he.a : he.b)} cm` : ''}. Tócala para ponerle puertas, cajones, divisiones o repisas.`);
}
// ===================== sets prehechos (dueño, 2026-11-29) =====================
// En «Ver solo este mueble», el + (abajo a la izquierda) abre el panel de sets: se arrastra una silueta sobre una
// sección y la reemplaza por sus filas, con medidas estándar. Después se ajusta con las cotas y se sigue dividiendo.
const panelSets = $('#sets'), botonSets = $('#sets-mas');
panelSets.innerHTML = `<div class="ed-sets-cab"><b>Sets</b><button type="button" data-sets-cerrar title="Ocultar los sets">‹ Ocultar</button></div>
  <p class="ed-ayuda">Arrastra un set sobre una puerta, un cajón o un hueco: la reemplaza. Los <b>largos</b> ocupan todo el alto, al lado de la columna donde los sueltes. Si no cumple sus condiciones, te pregunto qué cambiar. Después ajusta las medidas con las cotas.</p>`
  + [...new Set(SETS.map((s) => s.grupo))].map((g) => `<p class="ed-sets-grupo">${g}</p><div class="ed-sets-lista">${SETS.filter((s) => s.grupo === g)
    .map((s) => `<button type="button" class="ed-set" data-set="${s.id}" title="${textoCondiciones(s)}">${silueta(s)}<span>${s.nombre}</span></button>`).join('')}</div>`).join('');
function ponerSets(abierto) {
  panelSets.hidden = !abierto; $('.ed-main').classList.toggle('con-sets', abierto); botonSets.setAttribute('aria-expanded', String(abierto));
}
function mostrarSets(abierto) { ponerSets(abierto); setTimeout(() => { render({ panel: false }); encuadrar(true); dibujarPlano(); }, 260); } // el dibujo toma el espacio nuevo
function verBotonSets() {
  const hay = !!aislado && (vista === '3d' || vista === 'frente' || vista === 'planta') && !v34;
  botonSets.hidden = !hay; if (!hay && !panelSets.hidden) ponerSets(false);
}
for (const ev of ['pointerdown', 'pointerup', 'wheel']) botonSets.addEventListener(ev, (e) => e.stopPropagation());
botonSets.addEventListener('click', (e) => { e.stopPropagation(); mostrarSets(panelSets.hidden); });
// Sección bajo el cursor: en Frente, la celda; en 3D, la que contiene el punto tocado (también en un hueco abierto)
function destinoSet(ev) {
  const bajo = st.bajo(ev.clientX, ev.clientY); if (!bajo || !lienzo.contains(bajo)) return null;
  if (vista === 'planta') { // soltar un set en Planta (dueño, 2026-12-29): cae en la columna que se toca; con varias filas, en la primera
    const h = bajo.closest('[data-tipo="huella"],[data-tipo="huella-solo"]'), m = h && modulo(h.dataset.m); if (!m || m.tipo === 'esquinero' || m.artefacto || !grupoAislado().some((x) => x.id === m.id)) return null;
    const r = plano.getBoundingClientRect(), [wx, wz] = mundo2d(ev.clientX - r.left, ev.clientY - r.top);
    const [lx] = girar(wx - +m.x, wz - +m.z, -(+m.rotacion || 0)), x = lx - cuerpoDe(m).dx, c = celdas(m).filter((k) => x >= k.x0 - .5 && x <= k.x1 + .5).sort((a, b) => a.fila - b.fila)[0];
    return c ? { m: m.id, col: c.col, fila: c.fila, x } : null;
  }
  const celda = bajo.closest('[data-tipo="celda"]');
  if (celda) {
    const m = modulo(celda.dataset.m), r = plano.getBoundingClientRect();
    return { m: m.id, col: +celda.dataset.col, fila: +celda.dataset.fila, x: mapa().x(ev.clientX - r.left) - xF(m) - cuerpoDe(m).dx };
  }
  if (vista !== '3d') return null;
  const p = st.pick(ev.clientX, ev.clientY), partes = p?.ref?.split('|'), m = partes && modulo(partes[0]);
  if (!m || !grupoAislado().some((x) => x.id === m.id)) return null;
  if (m.tipo === 'esquinero' || m.artefacto) return { m: m.id, esq: true, lado: m.tipo === 'esquinero' ? ladoDeRef(m, partes) : null };
  const [lx] = girar(p.x - +m.x, p.z - +m.z, -(+m.rotacion || 0)), cu = cuerpoDe(m), x = lx - cu.dx, y = p.y - (+m.elevacion || 0) - cu.dy;
  const tocada = partes[1] === 'f' ? frenteDe(m, +partes[2], +partes[3]) : null;
  if (tocada && !esSub(tocada)) return { m: m.id, col: +partes[2], fila: +partes[3], x };
  const c = celdas(m).find((k) => x >= k.x0 - .5 && x <= k.x1 + .5 && y >= k.y0 - .5 && y <= k.y1 + .5);
  return { m: m.id, col: c?.col, fila: c?.fila, x };
}
// De qué lado es la puerta de un esquinero bajo el cursor ('a' | 'b' | null)
function ladoDeRef(m, partes) {
  if (partes[1] === 'esq34') return /^p[AB]$/.test(partes[2]) ? partes[2][1].toLowerCase() : null;
  const f = partes[1] === 'esq' && /^\d+$/.test(partes[2]) ? frentesEsquinero(cuerpoDe(m).m)[+partes[2]] : null;
  return f && f.clase === 'puerta' ? f.lado.toLowerCase() : null;
}
// ----- sets largos (dueño, 2026-11-29): deciden su alto. Se vuelven una columna nueva de todo el alto, al lado más
// cercano de la columna donde se sueltan; la división se crea sola y lo demás de esa columna se angosta.
function aplicarSetLargo(set, d) {
  const l = largoEn(set, modulo(d.m), d); if (!l) return; if (l.error) { aviso(l.error); return; }
  const { m, col, lado } = l, nueva = lado === 'izq' ? col : col + 1, cu = cuerpoDe(m).m;
  const filas = filasDeSet(set, +cu.alto - Zde(m));
  if (!filas) { aviso(`«${set.nombre}» necesita al menos ${cm(altoMinimo(set))} cm de alto.`); return; }
  for (const f of filas) if (f.tipo === 'puerta') f.bisagra = lado === 'izq' ? 'izquierda' : 'derecha'; // bisagras hacia afuera de las demás
  const base = m.tiradores?.[0];
  cambiar(() => {
    reindexar(m, () => { m.columnas[col].ancho = +m.columnas[col].ancho - set.ancho; m.columnas.splice(nueva, 0, { ancho: set.ancho, frentes: filas }); });
    m.puertas_manual = true; // su ancho es el pedido: las puertas no se vuelven a igualar solas
    normalizar(m);
    if (base) filas.forEach((_, i) => rehacerTiradores(m, nueva, i, base));
  });
  unSoloPaso(d);
  sel = { tipo: 'frente', m: m.id, col: nueva, fila: 0 }; render();
  aviso(`«${set.nombre}» de ${cm(set.ancho)} cm a la ${lado === 'izq' ? 'izquierda' : 'derecha'}, con su división. Cambia el ancho con la cota; Ctrl+Z deshace.`);
}
// Franja que muestra dónde quedará un set largo, sobre el 3D o sobre el plano
const banda = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); banda.setAttribute('class', 'ed-banda'); lienzo.append(banda);
function marcarBanda(l) {
  banda.textContent = ''; if (!l || l.error) return;
  const m = l.m, cu = cuerpoDe(m), y0 = Zde(m), y1 = +cu.m.alto, base = lienzo.getBoundingClientRect();
  let puntos;
  if (vista === '3d') {
    const D = fondoTotal(cu.m) + .4, r = st.el.getBoundingClientRect();
    puntos = [[l.x0, y1], [l.x1, y1], [l.x1, y0], [l.x0, y0]].map(([x, y]) => {
      const [dx, dz] = girar(cu.dx + x, (cu.dz || 0) + D, +m.rotacion || 0), p = st.punto(+m.x + dx, (+m.elevacion || 0) + cu.dy + y, +m.z + dz);
      return [p.x + r.left - base.left, p.y + r.top - base.top];
    });
  } else {
    const M = mapa(), r = plano.getBoundingClientRect();
    puntos = [[l.x0, y1], [l.x1, y1], [l.x1, y0], [l.x0, y0]].map(([x, y]) => [M.X(xF(m) + cu.dx + x) + r.left - base.left, M.Y((+m.elevacion || 0) + cu.dy + y) + r.top - base.top]);
  }
  const f = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); f.setAttribute('points', puntos.map((p) => p.join(',')).join(' ')); banda.append(f);
}
function marcarSet(d, set) {
  for (const n of lienzo.querySelectorAll('.ed-set-destino')) n.classList.remove('ed-set-destino');
  marcarBanda(d && set?.largo ? largoEn(set, modulo(d.m), d) : null);
  if (!d || d.col == null || set?.largo) return;
  const q = vista === '3d' ? `.c3-f[data-ref="${d.m}|f|${d.col}|${d.fila}"]` : `[data-tipo="celda"][data-m="${d.m}"][data-col="${d.col}"][data-fila="${d.fila}"]`;
  for (const n of lienzo.querySelectorAll(q)) n.classList.add('ed-set-destino');
}
// Tiradores de una sección con las reglas automáticas, con el modelo y color que ya usa el mueble
function rehacerTiradores(m, col, fila, base = (m.tiradores || []).find((t) => t.col === col && t.fila === fila) || m.tiradores?.[0]) {
  m.tiradores = (m.tiradores || []).filter((t) => !(t.col === col && t.fila === fila));
  if (!base) return;
  const forma = /^boton/.test(base.modelo) ? 'boton' : /perfil/.test(base.modelo) ? 'perfil' : 'barra';
  for (const t of tiradoresCliente({ ...m, tiradores: [] }, { forma, color: base.color, largo: tiradorDef(base.modelo)?.largo })) {
    if (t.col === col && t.fila === fila) m.tiradores.push({ id: uid('t'), col, fila, dx: r1(t.dx), dy: r1(t.dy), rot: t.rot || 0, modelo: base.modelo, color: base.color });
  }
}
// Vuelve a ubicar con las reglas los tiradores que ya existen (solo donde ya hay uno; no agrega ni quita): una sección, un mueble o todos
function reubicarTiradores(muebles, celda = null) {
  for (const x of muebles) {
    if (!x || x.artefacto || x.tipo === 'esquinero' || !(x.tiradores || []).length) continue;
    const hechas = new Set();
    for (const t of [...x.tiradores]) {
      const k = `${t.col}|${t.fila}`;
      if (hechas.has(k) || (celda && (t.col !== celda[0] || t.fila !== celda[1]))) continue;
      hechas.add(k); rehacerTiradores(x, t.col, t.fila);
    }
  }
}
// Esquina con repisas extraíbles como tipo de puerta (dueño, 2026-12-02): al soltarla sobre una puerta de un basal se arma todo el
// sistema. Esa sección pasa a ser 1 puerta de todo el alto (2 bisagras de 180°, al lado contrario del rincón) y todo lo que había hacia el
// lado de la placa (divisiones, puertas, cajones) se junta en una sola placa fija; placa y puerta quedan de la misma medida.
function aplicarSetRincon(set, d) {
  const m = modulo(d.m);
  if (!m || m.tipo !== 'base' || (m.anexo && !m.anexo.brazo) || d.col == null) { avisoSets(`«${set.nombre}» va sobre una puerta de un basal recto (no en torres, aéreos, islas ni esquineros).`); return; }
  // Brazo de un esquinero (dueño, 2026-12-29): la placa fija va hacia el rincón del esquinero y la puerta del lado contrario;
  // un brazo de una sola columna se parte en 2 para poder armarlo
  const brazo = !!m.anexo?.brazo, haciaRincon = brazo ? ladoRincon(cuerpoDe(m).m) : null;
  const cD = brazo && set.lateral && m.columnas[d.col]; // en un brazo, el panel fijo es una división (dueño, 2026-12-29): la puerta se queda con su ancho
  if (cD && +cD.ancho >= 50) {
    const lado = haciaRincon === 'der' ? 'izq' : 'der', base = m.tiradores?.[0], limpia = (f) => { for (const k of ['hojas', 'escondida', 'bolsillo', 'tira', 'caja', 'travesano', 'niveles', 'montaje', 'pistones', 'rincon', 'una']) delete f[k]; return f; };
    cambiar(() => {
      reindexar(m, () => {
        const alto = cD.frentes.reduce((s, f) => s + (+f.alto || 0), 0), fp = limpia(cD.frentes[0]);
        Object.assign(fp, { tipo: 'puerta', alto, bisagra: lado === 'izq' ? 'derecha' : 'izquierda', rincon: { repisas: set.rincon, lateral: true, division: lado } }); cD.frentes = [fp];
      });
      normalizar(m); m.puertas_manual = true;
      if (base) rehacerTiradores(m, d.col, 0, base);
    });
    sel = { tipo: 'frente', m: m.id, col: d.col, fila: 0 }; render();
    aviso(`Carros en L con el panel fijo como división: la puerta de ${cm(+cD.ancho)} cm cubre los 2 compartimentos y se queda con su ancho. Cambia a placa de frente en el panel de la puerta; Ctrl+Z deshace.`);
    return;
  }
  let partido = false;
  if (brazo && m.columnas.length === 1) { const c0 = celdas(m).find((k) => k.col === 0 && k.fila === 0); if (c0) { cambiar(() => dividirV(m, 0, 0, c0.x)); partido = true; } }
  if (partido) d = { ...d, col: haciaRincon === 'der' ? 0 : m.columnas.length - 1 };
  const cs = m.columnas, j = d.col, n = cs.length, ancho = (a, b) => cs.slice(a, b).reduce((s, c) => s + +c.ancho, 0);
  // brazo (dueño, 2026-12-29): la placa es solo la columna de al lado, siempre hacia el rincón (las demás, como el cajón o especiero
  // de 24,5 junto al refrigerador, se quedan)
  const vecino = (lado) => (lado === 'der' ? (j + 1 < n ? +cs[j + 1].ancho : 0) : (j > 0 ? +cs[j - 1].ancho : 0));
  const lados = (brazo ? [['der', vecino('der')], ['izq', vecino('izq')]] : [['der', ancho(j + 1, n)], ['izq', ancho(0, j)]]).filter(([lado, w]) => w > .5 && (!brazo || lado === haciaRincon)).map(([lado, w]) => ({ lado, w, mitad: (w + +cs[j].ancho) / 2 }));
  if (!lados.length) { avisoSets('La placa fija va entre la puerta y el rincón: esta sección está en el extremo y no hay mueble hacia ese lado. Ponla sobre una puerta que tenga otra sección al lado.'); return; }
  const buenos = lados.filter((o) => o.mitad >= PLACA_MIN);
  if (!buenos.length) { avisoSets(`Placa y puerta quedan iguales y juntas suman ${cm(lados[0].w + +cs[j].ancho)} cm: cada una debe medir al menos ${PLACA_MIN} cm. Cambia el ancho del mueble o prueba en otra sección.`); return; }
  const hayPlaca = (lado) => cs.some((c, i) => (lado === 'der' ? i > j : i < j) && c.frentes.some((f) => f.tipo === 'panel')); // si ya hay una placa fija hacia un lado, ese es el lado del rincón
  const o = buenos.sort((a, b) => (hayPlaca(b.lado) - hayPlaca(a.lado)) || a.w - b.w)[0], der = o.lado === 'der', base = m.tiradores?.[0];
  const limpiar = (f) => { for (const k of ['hojas', 'escondida', 'bolsillo', 'tira', 'caja', 'travesano', 'niveles', 'montaje', 'pistones', 'rincon', 'una']) delete f[k]; return f; };
  let ref, puerta;
  cambiar(() => {
    reindexar(m, () => {
      const cols = m.columnas, idxs = cols.map((_, i) => i).filter((i) => (brazo ? i === (der ? j + 1 : j - 1) : (der ? i > j : i < j)));
      puerta = cols[j]; ref = cols[der ? j + 1 : j - 1];
      const alto = puerta.frentes.reduce((s, f) => s + (+f.alto || 0), 0), total = idxs.reduce((s, i) => s + +cols[i].ancho, 0);
      const fp = limpiar(puerta.frentes[0]); Object.assign(fp, { tipo: 'puerta', alto, bisagra: der ? 'derecha' : 'izquierda' }); puerta.frentes = [fp];
      const fr = limpiar(ref.frentes[0]); Object.assign(fr, { tipo: 'panel', alto, bisagra: 'izquierda', hojas: 2, rincon: { repisas: set.rincon, ...(set.lateral ? { lateral: true } : {}) } }); ref.frentes = [fr]; ref.ancho = total;
      m.columnas = cols.filter((c, i) => !idxs.includes(i) || c === ref); // las divisiones hacia la placa desaparecen
    });
    normalizar(m);
    const iP = m.columnas.indexOf(ref), iD = m.columnas.indexOf(puerta), no = igualarDelRincon(m, iP);
    if (no) setTimeout(() => aviso(no + ' Ctrl+Z deshace.'), 0);
    if (base) rehacerTiradores(m, iD, 0, base);
  });
  const iP = m.columnas.indexOf(ref);
  sel = { tipo: 'frente', m: m.id, col: iP, fila: 0 }; render();
  aviso(`Esquina con repisas extraíbles: placa fija de ${cm(+m.columnas[iP].ancho)} cm y puerta de la misma medida (sin divisiones hacia el lado de la placa). Cambia el ancho o las repisas en el panel de la placa; Ctrl+Z deshace.`);
}
// Cajones normales seguidos en una columna (los de un set): desde dónde, cuántos y cuánto alto suman
function grupoCajones(frentes, i) {
  const es = (f) => f?.tipo === 'cajon' && !f.caja;
  let a = i, b = i;
  while (es(frentes[a - 1])) a--;
  while (es(frentes[b + 1])) b++;
  return { i0: a, n: b - a + 1, alto: frentes.slice(a, b + 1).reduce((s, f) => s + (+f.alto || 0), 0) };
}
// «Cajones en este grupo» − n + (dueño, 2026-12-30): más o menos cajones que los del set, en la sección de cajones elegida
function bloqueCantidadCajones(m, u) {
  const f = u?.frente; if (f?.tipo !== 'cajon' || f.caja || m.tipo === 'esquinero') return '';
  const g = grupoCajones(u.frentes, u.i);
  return `<div class="ed-repisas"><span>Cajones en este grupo</span><button data-a="cajon-" title="Un cajón menos (los demás se agrandan)">−</button><b>${g.n}</b><button data-a="cajon+" title="Un cajón más (todos se achican)">+</button><small>${cm(g.alto)} cm de alto en total</small></div>
    <p class="ed-ayuda">Cambia cuántos cajones iguales caben en esta columna, más o menos que los del set. Mínimo ${MIN_FILA} cm de alto cada uno.</p>`;
}
function aplicarSet(set, d) {
  const e = d.lado && modulo(d.m);
  if (e?.tipo === 'esquinero' && admiteBrazo(e, d.lado)) { // soltado sobre una puerta del esquinero: ese brazo se arma como basal y recibe el set
    const b = armarBrazoEd(e, d.lado); if (!b) return;
    const n = hist.length; aplicarSet(set, { m: b.id, col: 0, fila: 0 }); if (hist.length > n) hist.pop(); // un solo paso para deshacer
    return;
  }
  const m = modulo(d.m); if (!m) return;
  if (set.rincon) { aplicarSetRincon(set, d); return; } // trae todo su sistema: no pasa por las condiciones de los sets normales
  const pendiente = revisarSolucion(set, m, d); // condiciones del taller: si no se cumplen, se pregunta
  if (pendiente) { preguntarSolucion(set, d, pendiente); return; }
  if (set.largo) { aplicarSetLargo(set, d); return; }
  if (m.tipo === 'esquinero' || m.artefacto) { aviso('Los sets van en las secciones de un mueble recto. En el esquinero, crea una sección con «+ Sección en el lado» y suelta el set ahí.'); return; }
  const u = ubicar(m, d.col, d.fila), viejo = u?.frente; if (!viejo || esSub(viejo)) return;
  const filas = filasDeSet(set, +viejo.alto);
  if (!filas) { aviso(`La sección mide ${cm(+viejo.alto)} cm de alto: «${set.nombre}» necesita al menos ${cm(altoMinimo(set))} cm.`); return; }
  const base = m.tiradores?.find((t) => t.col === d.col && t.fila === d.fila) || m.tiradores?.[0];
  if (u.frentes.length + filas.length > 99) return;
  const escondida = filas.find((f) => f.escondida), ancho = celdas(m).find((k) => k.col === d.col && k.fila === d.fila)?.w || 0;
  if (escondida) {
    const doble = escondida.tipo === 'puerta_doble', necesita = (doble ? 2 : 1) * (BOLSILLO + tablero(m)) + 12;
    if (m.tipo === 'isla') { aviso('La isla lleva sus puertas empotradas: no admite puertas escondidas.'); return; }
    if (ancho < necesita || (doble ? ancho > 2 * MAX_HOJA + .5 : ancho > MAX_HOJA + .5)) { aviso(`«${set.nombre}» va en una sección de ${cm(necesita)} a ${doble ? 2 * MAX_HOJA : MAX_HOJA} cm de ancho; esta mide ${cm(ancho)}.`); return; }
  }
  if (viejo.repisas != null && viejo.tipo !== 'cajon') for (const f of filas) if (f.tipo === 'puerta' || f.tipo === 'puerta_doble') f.repisas = viejo.repisas;
  cambiar(() => {
    const color = m.materiales?.[`f|${d.col}|${d.fila}`]; // el color de la sección pasa a sus filas nuevas
    reindexar(m, () => u.frentes.splice(u.i, 1, ...filas)); // lo de las filas de abajo se corre con ellas
    if (color) filas.forEach((_, i) => { m.materiales = { ...(m.materiales || {}), [`f|${d.col}|${d.fila + i}`]: color }; });
    normalizar(m); // primero las reglas (hojas de máximo 45 cm) y sobre eso los tiradores
    if (base) filas.forEach((_, i) => rehacerTiradores(m, d.col, d.fila + i, base));
  });
  unSoloPaso(d);
  sel = { tipo: 'frente', m: m.id, col: d.col, fila: d.fila }; render();
  aviso(`«${set.nombre}» en «${m.nombre}». Ajusta las medidas con las cotas; Dividir | y Dividir — siguen sirviendo. Ctrl+Z deshace.`);
}
// Cuando una solución no cumple sus condiciones (dueño, 2026-12-01: «preguntar cada vez»): se muestra qué habría que
// cambiar y él elige. Nada se mueve sin elegir; con los cambios hechos, todo se deshace en un solo paso.
const unSoloPaso = (d) => { if (d.desde != null) hist.splice(d.desde + 1); };
function preguntarSolucion(set, d, r) {
  const dlg = document.createElement('dialog'), desde = d.desde ?? hist.length; // uno nuevo por pregunta: una puede traer otra
  dlg.className = 'ed-dlg'; dlg.id = 'dlg-solucion';
  dlg.innerHTML = `<div class="ed-dlg-cab"><h2>${esc(set.nombre)}</h2><button type="button" data-op="no" aria-label="Cerrar">✕</button></div>
    <div class="ed-dlg-cuerpo"><p>${esc(r.problema)}</p>
      <p class="ed-ayuda">${r.opciones.length ? 'Elige qué cambio para que quepa. Ctrl+Z lo deshace.' : 'No hay un cambio seguro para que quepa aquí: prueba en otra sección.'}</p>
      <div class="ed-sol-ops">${r.opciones.map((o, i) => `<button type="button" data-op="${i}"><b>${esc(o.texto)}</b><span>${esc(o.detalle)}</span></button>`).join('')}</div>
      <div class="ed-botones"><button type="button" data-op="no">No poner la solución</button></div></div>`;
  let elegida = false;
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]'); if (!b) return;
    elegida = b.dataset.op !== 'no'; dlg.close();
    if (elegida) cumplir(set, { ...d, desde }, r.opciones[+b.dataset.op].plan);
  });
  dlg.addEventListener('close', () => { dlg.remove(); if (!elegida) volverA(desde); }); // se arrepintió: como estaba antes de soltarla
  document.body.append(dlg); dlg.showModal();
}
function volverA(desde) {
  if (hist.length <= desde) return;
  modelo = JSON.parse(hist[desde]); hist.length = desde; validarSel(); guardar(); render();
}
// La parte que sobra al dividir 2 puertas, si cabe en una hoja, queda con 1 puerta que abre hacia afuera (2 hojas ahí
// quedarían bajo los 15 cm)
function unaPuertaSiCabe(m, x, y, bisagra) {
  const k = celdas(m).find((q) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1), f = k && frenteDe(m, k.col, k.fila);
  if (!f || f.tipo !== 'puerta_doble' || f.escondida || k.w > MAX_HOJA + .35) return;
  const base = m.tiradores?.find((t) => t.col === k.col && t.fila === k.fila);
  f.tipo = 'puerta'; delete f.hojas; if (f.bisagra !== 'arriba' && f.bisagra !== 'abajo') f.bisagra = bisagra;
  if (base) rehacerTiradores(m, k.col, k.fila, base);
}
// Hace el cambio elegido y vuelve a intentar la solución (que puede preguntar por otra condición)
function cumplir(set, d, plan) {
  const m = modulo(d.m); if (!m) return;
  let s = set, n = d;
  if (plan.op === 'aceptar') n = { ...d, aceptado: [...(d.aceptado || []), plan.id] };
  else if (plan.op === 'col') n = { ...d, col: plan.col, x: undefined };
  else if (plan.op === 'otra') s = setPorId(plan.set);
  else if (plan.op === 'alto') cambiar(() => { const u = ubicar(m, d.col, d.fila); u.frente.alto = +u.frente.alto + plan.cm; u.frentes[u.i + plan.n].alto = +u.frentes[u.i + plan.n].alto - plan.cm; });
  else if (plan.op === 'columna') {
    cambiar(() => reindexar(m, () => { const u = ubicar(m, d.col, d.fila), f = u.frente; f.alto = u.frentes.reduce((a, x) => a + +x.alto, 0); delete f.division; m.columnas[d.col].frentes = [f]; }));
    n = { ...d, fila: 0 };
  } else if (plan.op === 'ancho' || plan.op === 'agrandar') {
    cambiar(() => { m.columnas[plan.col].ancho = +m.columnas[plan.col].ancho + plan.cm; if (plan.op === 'ancho') m.columnas[plan.j].ancho = +m.columnas[plan.j].ancho - plan.cm; else m.ancho = +m.ancho + plan.cm; m.puertas_manual = true; });
    n = { ...d, x: undefined };
  } else if (plan.op === 'partir') {
    const c = celdas(m).find((k) => k.col === d.col && k.fila === d.fila); if (!c) return;
    const izq = plan.lado === 'izq', centro = izq ? c.x0 + plan.ancho / 2 : c.x1 - plan.ancho / 2, alto = c.y;
    cambiar(() => {
      m.puertas_manual = true; dividirV(m, d.col, d.fila, izq ? c.x0 + plan.ancho : c.x1 - plan.ancho);
      unaPuertaSiCabe(m, izq ? c.x1 - .5 : c.x0 + .5, alto, izq ? 'derecha' : 'izquierda'); // lo que sobra
    });
    const k = celdas(m).find((q) => centro > q.x0 && centro < q.x1 && alto > q.y0 && alto < q.y1); if (!k) return;
    n = { ...d, col: k.col, fila: k.fila, x: undefined };
  }
  aplicarSet(s, n);
}
panelSets.addEventListener('click', (e) => {
  if (e.target.closest('[data-sets-cerrar]')) return mostrarSets(false);
  const b = e.target.closest('[data-set]'); if (b && e.detail === 0) setEnElegida(SETS.find((s) => s.id === b.dataset.set)); // con el teclado
});
// Lo que pasará al soltar el set ahí
function textoDestino(set, d) {
  if (!d) return set.largo ? 'Suelta el set sobre el mueble: ocupará todo el alto' : 'Suelta el set sobre una puerta, un cajón o un hueco del mueble';
  if (d.esq) return d.lado && admiteBrazo(modulo(d.m), d.lado) ? `Soltar «${set.nombre}» en el brazo del lado ${d.lado === 'a' ? 1 : 2}: se arma como un basal` : 'En el esquinero, suelta el set sobre una puerta de un brazo o en una sección';
  if (set.largo) { const l = largoEn(set, modulo(d.m), d); return !l ? '' : l.error ? `${l.error} Suéltalo y elige qué cambiar.` : `Soltar «${set.nombre}»: todo el alto, ${cm(set.ancho)} cm a la ${l.lado === 'izq' ? 'izquierda' : 'derecha'} de la columna ${l.col + 1}`; }
  return d.col == null ? 'Suelta el set sobre una puerta, un cajón o un hueco' : `Soltar «${set.nombre}» en columna ${d.col + 1} · ${nombreFila(d.fila)} de «${modulo(d.m).nombre}»`;
}
// Mensaje bien visible dentro del panel de sets (la barra de abajo se pasaba por alto: «toco el set y no pasa nada»)
function avisoSets(texto) {
  aviso(texto);
  let p = panelSets.querySelector('.ed-sets-aviso');
  if (!p) { p = document.createElement('p'); p.className = 'ed-sets-aviso'; p.setAttribute('role', 'alert'); panelSets.querySelector('.ed-sets-cab')?.after(p); }
  p.textContent = texto; clearTimeout(p._t); p._t = setTimeout(() => p.remove(), 9000);
}
function setEnElegida(set) {
  const lado = sel?.tipo === 'esq' ? ladoDeRef(modulo(sel.m), [sel.m, 'esq', String(sel.hoja)]) : null;
  if (sel?.tipo === 'frente' && grupoAislado().some((x) => x.id === sel.m)) aplicarSet(set, { m: sel.m, col: sel.col, fila: sel.fila });
  else if (lado && grupoAislado().some((x) => x.id === sel.m)) aplicarSet(set, { m: sel.m, lado, esq: true });
  else avisoSets('Primero toca una puerta, un cajón o un hueco del mueble (en el dibujo o en la lista de capas) y vuelve a tocar el set; o arrástralo sobre él.');
}
panelSets.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-set]'); if (!b || e.button > 0) return;
  e.preventDefault();
  const set = SETS.find((s) => s.id === b.dataset.set), x0 = e.clientX, y0 = e.clientY; let fantasma = null;
  const mover = (ev) => {
    if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 5) { fantasma = document.createElement('div'); fantasma.className = 'ed-fantasma-set'; fantasma.innerHTML = silueta(set); document.body.append(fantasma); }
    if (!fantasma) return;
    fantasma.style.left = `${ev.clientX}px`; fantasma.style.top = `${ev.clientY}px`;
    const d = destinoSet(ev); marcarSet(d, set);
    estadoEl.textContent = textoDestino(set, d);
  };
  const fin = (ev) => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
    marcarSet(null);
    if (!fantasma) { if (ev.type === 'pointerup') setEnElegida(set); return; } // un toque: en la sección elegida
    fantasma.remove();
    const d = ev.type === 'pointerup' && destinoSet(ev);
    if (d && (set.largo || d.col != null || d.esq)) aplicarSet(set, d); else aviso('No se soltó sobre una sección: no cambió nada.');
  };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
});
// Cotas sobre el mueble aislado en 3D: el alto de cada fila de la columna elegida y el ancho de esa columna
function cotasSeccion() {
  if (vista !== '3d' || !aislado || v34 || sel?.tipo !== 'frente') return null;
  const m = modulo(sel.m); if (!m || m.tipo === 'esquinero' || m.artefacto || !m.columnas?.[sel.col] || !grupoAislado().some((x) => x.id === m.id)) return null;
  const cu = cuerpoDe(m), D = fondoTotal(cu.m) + .3, col = sel.col;
  const mundo = (x, y) => { const [dx, dz] = girar(cu.dx + x, (cu.dz || 0) + D, +m.rotacion || 0); return { x: +m.x + dx, y: (+m.elevacion || 0) + cu.dy + y, z: +m.z + dz }; };
  const lista = ubicar(m, col, sel.fila)?.frentes; if (!lista) return null;
  const filas = celdas(m).filter((c) => c.col === col && ubicar(m, col, c.fila).frentes === lista), caras = (c) => [mundo(c.x0, c.y1), mundo(c.x1, c.y1), mundo(c.x0, c.y0)];
  const abajo = filas.reduce((a, c) => (c.y0 < a.y0 ? c : a), filas[0]);
  const cambia = (k, fila) => (v) => cambiar(() => aplicarCampo(m, k, v, { col, fila }));
  return [
    ...filas.map((c) => ({ cara: caras(c), en: mundo(c.x, c.y), texto: `↕ ${cm(c.h)}`, titulo: `Alto de esta sección (${nombreFila(c.fila)}), en cm`, valor: c.h, elegida: c.fila === sel.fila, escribir: cambia('f.alto', c.fila) })),
    // si la sección ocupa toda su parte, abajo al centro va la flecha de alto: la cota de ancho se corre a un lado
    { cara: caras(abajo), en: mundo(filas.length === 1 && ubicar(m, col, sel.fila).padre ? abajo.x0 + abajo.w * .08 : abajo.x, abajo.y0 - 4), texto: `↔ ${cm(abajo.w)}`, titulo: 'Ancho de la columna (cm)', valor: abajo.w, escribir: cambia('c.ancho', abajo.fila) },
  ];
}

// ----- selección múltiple
const idsSel = () => (sel?.tipo === 'multi' ? sel.ids : sel?.m && sel.tipo !== 'muro' ? [sel.m] : []);
function seleccionarVarios(ids, sumar = false) {
  const set = new Set(sumar ? [...idsSel(), ...ids] : ids);
  const lista = [...set];
  sel = lista.length >= 2 ? { tipo: 'multi', ids: lista } : lista.length ? { tipo: 'modulo', m: lista[0] } : null;
  render();
  if (lista.length >= 2) aviso(`${lista.length} módulos seleccionados. Mayús + clic agrega o quita.`);
}
function alternar(id) {
  const ids = idsSel();
  seleccionarVarios(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
}

function desdeRef(ref) {
  const [m, k, a, b, e, i] = ref.split('|');
  if (k === 'placa') return { tipo: 'placa', m, id: a };
  if (k === 'cuerpo' && /^dv\d+$/.test(a || '')) return { tipo: 'div', m, dir: leerDivision(+a.slice(2)) ? 's' : 'v', col: +a.slice(2), fila: 0 }; // división vertical (entre columnas, o corta)
  if (k === 'f' && e === 'div') return { tipo: 'div', m, dir: 'h', col: +a, fila: +b }; // división entre dos secciones
  if (k === 'f' && /^dh\d+$/.test(e || '')) return { tipo: 'divhoja', m, col: +a, fila: +b, i: +e.slice(2) }; // isla: división entre hojas
  if (k === 'cuerpo' && a) return /^p\d+$/.test(b || '') ? { tipo: 'pieza', m, p: a, parte: +b.slice(1) } : { tipo: 'pieza', m, p: a };
  if (k === 'f' && e === 'rep') return { tipo: 'repisa', m, col: +a, fila: +b, i: +i };
  if (m === 'muro') return /^z\d+$/.test(a || '') ? { tipo: 'muro', i: +k, z: +a.slice(1) } : { tipo: 'muro', i: +k };
  if (m === 'suelo') return { tipo: 'suelo' };
  if (m === 'vano') return { tipo: 'vano', i: +k, v: a };
  if (m === 'obj') return { tipo: 'objeto', o: k };
  if (k === 'a') return { tipo: 'artefacto', m, a };
  if (k === 'f') return { tipo: 'frente', m, col: +a, fila: +b };
  if (k === 'esq' && /^\d+$/.test(a || '')) return { tipo: 'esq', m, hoja: +a }; // hoja del esquinero (para sus flechas)
  if (k === 't') return { tipo: 'tirador', m, t: a };
  if (k === 'zocalo') return a && a !== 'pino' ? { tipo: k, m, cara: a } : { tipo: k, m };
  return { tipo: k, m };
}

// ===================== biblioteca de tiradores (arrastrar y soltar) =====================
const biblio = $('#biblio');
// Qué materiales de cubierta sirven para esta cubierta según sus reglas físicas (las mismas del Worker: el cliente
// no puede elegir los que no sirven). Postformado y los que se tratan como él siguen las reglas de siempre.
function bloqueMaterialesCub(m) {
  if (!materialesCub.length) return `<p class="ed-ayuda">${tokenGitHub() ? 'Cargando los materiales de cubierta…' : 'Entra a /admin/proyectos/ con GitHub para ver qué materiales de cubierta sirven con estos vuelos.'}</p>`;
  const cb = cubiertaDe(m), arts = artefactosDe(m);
  // el largo es el de la tira completa de ese muro (los muebles seguidos van en una sola cubierta; 2026-11-26)
  let largoTira = cb.x1 - cb.x0; try { const t = despiece(modelo).cubiertas.find((x) => (x.partes || [x]).some((p) => p.m === m.id)); if (t) largoTira = t.largo; } catch (e) {}
  const c = { largo: largoTira, vuelo_max: Math.max(cb.v.frente, cb.v.atras, cb.v.izq, cb.v.der), bajo: arts.filter((a) => String(a.tipo).startsWith('lavaplatos') && a.montaje === 'bajo').length };
  const ev = materialesCub.map((mt) => ({ mt, ...evaluarCubierta(c, mt) }));
  const fila = (e) => `<li class="ed-cub-${e.estado}"><b>${esc(e.mt.nombre)}</b>${e.motivos.length ? ` <small>${esc(e.motivos.join(' · '))}</small>` : ''}</li>`;
  const grupo = (est, tit) => { const l = ev.filter((e) => e.estado === est); return l.length ? `<p class="ed-ayuda" style="margin:8px 0 2px"><b>${tit}</b></p><ul class="ed-cub-lista">${l.map(fila).join('')}</ul>` : ''; };
  return `<details class="ed-cub-mats"${ev.some((e) => e.estado !== 'ok') ? ' open' : ''}><summary>Materiales de cubierta para este diseño</summary>
    ${grupo('ok', 'Sirven')}${grupo('refuerzo', 'Sirven con refuerzo')}${grupo('no', 'No sirven (el cliente no los puede elegir)')}
    <p class="ed-ayuda">Según las reglas de cada material en Configuración de precios. Solo avisa: el mueble no cambia.</p></details>`;
}
// Tiradores del catálogo de precios (Configuración de precios): se dibujan a escala con su medida y color reales
function botonTirador(id, def, nombre, color = null) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.tirador = id;
  const xs = def.piezas.map((p) => [p.x - p.w / 2, p.x + p.w / 2]).flat(), ys = def.piezas.map((p) => [p.y - p.h / 2, p.y + p.h / 2]).flat();
  const x0 = Math.min(...xs, -4), x1 = Math.max(...xs, 4), y0 = Math.min(...ys, -2), y1 = Math.max(...ys, 2);
  const fill = (p) => color || (p.z > 1.5 ? '#ece7dd' : '#8a857d');
  b.innerHTML = `<svg viewBox="${x0 - 1} ${-y1 - 1} ${x1 - x0 + 2} ${y1 - y0 + 2}" preserveAspectRatio="xMidYMid meet">${def.piezas.map((p) => `<rect x="${p.x - p.w / 2}" y="${-p.y - p.h / 2}" width="${p.w}" height="${p.h}" rx=".3" fill="${fill(p)}"${color ? ' stroke="#ece7dd" stroke-width=".15"' : ''}/>`).join('')}</svg>${esc(nombre)}`;
  return b;
}
function pintarBiblio() {
  biblio.replaceChildren();
  const cat = catalogoTir.map((c, i) => ({ c, i, def: c.forma !== 'sin' && tiradorDef(modeloCatalogo(c)) })).filter((x) => x.def);
  if (cat.length) {
    const t = document.createElement('p'); t.className = 'ed-ayuda ed-biblio-tit'; t.textContent = 'Catálogo (a escala, con su precio en Configuración de precios)'; biblio.append(t);
    for (const { c, i, def } of cat) { const b = botonTirador(modeloCatalogo(c), def, c.nombre, c.color); b.dataset.cat = i; b.title = `${c.nombre}${+c.precio ? ` · $${Number(c.precio).toLocaleString('es-CL')}` : ''}`; biblio.append(b); }
    const t2 = document.createElement('p'); t2.className = 'ed-ayuda ed-biblio-tit'; t2.textContent = 'Básicos'; biblio.append(t2);
  }
  for (const [id, def] of Object.entries(TIRADORES)) biblio.append(botonTirador(id, def, def.nombre));
}
pintarBiblio();
let codigosCholguan = null; // colores de cholguán de la configuración (se leen con la sesión de GitHub)
let precioPlegable = null;
let precioDiagonal = null;
let precioPiston = null; // null = precios sin cargar (sin sesión de GitHub)
let preciosCanto = null; // herrajes de la configuración, para avisar si falta el precio de un espesor de tapacanto
// El precio de base es el del blanco de 0,45 mm y el del color de 1 mm; los demás espesores tienen el suyo opcional
const sinPrecioCanto = (t) => !!preciosCanto && t.mm !== (t.tono === 'blanco' ? .45 : 1) && !(+preciosCanto[claveCantoPrecio(t.tono, t.mm)] > 0);
function aplicarPrecios(cfg) {
  if (cfg) precioPiston = +cfg.herrajes?.piston_gas || 0;
  if (cfg) preciosCanto = cfg.herrajes || {};
  if (cfg) precioPlegable = +cfg.herrajes?.bisagra_plegable || 0;
  if (cfg) precioDiagonal = +cfg.herrajes?.bisagra_diagonal || 0;
  if (cfg) { cfgTapa = cfg; if (!stockPlancha) leerStockPlanchas(); }
  if (cfg) { conPlancha = new Set((cfg.planchas || []).filter((x) => x?.codigo && x.codigo !== '*').map((x) => x.codigo)); pintarSelMel(); }
  listaCholguan = (cfg?.cholguan || []).filter((x) => x?.codigo && x.codigo !== '*');
  codigosCholguan = cfg?.cholguan ? new Set(listaCholguan.map((x) => x.codigo)) : null;
  catalogoTir = (cfg?.tiradores || []).filter((t) => t?.nombre); materialesCub = (cfg?.cubiertas_materiales || []).filter((x) => x?.id); catalogoCub = (cfg?.cubiertas || []).filter((x) => x?.nombre && x.oculta !== true);
  pintarBiblio(); if (!$('#tab-mat').hidden) pintarMateriales(); if (sel?.tipo === 'cubierta') props();
}
leerPreciosBase().then(aplicarPrecios).then(leerCatalogo).then((cat) => { // catálogo de Imperial: todos sus colores y medidas
  if (!cat) return;
  catImperial = cat; pintarSelMel(); if (!$('#tab-mat').hidden) pintarMateriales();
}).catch(() => {});
// Precios con lo elegido del catálogo encima. espesorExcel: la plancha de ese espesor va primero (Excel de Imperial)
let espesorExcel = 0;
async function leerPrecios() {
  const cfg = conCatalogo(await leerPreciosBase(), catImperial || await leerCatalogo(), modelo); if (!cfg || !espesorExcel) return cfg;
  return { ...cfg, planchas: [...(cfg.planchas || [])].sort((a, b) => (+(b.espesor || 15) === espesorExcel) - (+(a.espesor || 15) === espesorExcel)) };
}
biblio.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-tirador]'); if (!b) return;
  e.preventDefault();
  const id = b.dataset.tirador, cat = b.dataset.cat != null ? catalogoTir[+b.dataset.cat] : null;
  const fantasma = document.createElement('div');
  fantasma.className = 'ed-fantasma'; fantasma.textContent = cat?.nombre || tiradorDef(id)?.nombre || id;
  document.body.append(fantasma);
  const mover = (ev) => { fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px'; };
  mover(e);
  const soltar = (ev) => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
    fantasma.remove();
    const bajo = st.bajo(ev.clientX, ev.clientY);
    let m, ci, fi, punto = null;
    const celda = bajo?.closest?.('[data-tipo="celda"]');
    const cara = bajo?.closest?.('[data-ref]');
    if (celda) {
      m = modulo(celda.dataset.m); ci = +celda.dataset.col; fi = +celda.dataset.fila;
      const M = mapa(), r = plano.getBoundingClientRect();
      punto = local(m, { x: M.x(ev.clientX - r.left), y: M.y(ev.clientY - r.top) });
    } else if (cara && cara.dataset.ref.includes('|f|')) {
      const s = desdeRef(cara.dataset.ref); m = modulo(s.m); ci = s.col; fi = s.fila;
    } else { aviso('Suelta el tirador sobre una puerta o un cajón.'); return; }
    const t = ubicarTirador(m, ci, fi, id, punto);
    if (cat) { t.color = cat.color || t.color; t.nombre = cat.nombre; } // del catálogo: su color y su nombre
    cambiar(() => m.tiradores.push(t));
    sel = { tipo: 'tirador', m: m.id, t: t.id }; render();
  };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
});

// ===================== panel de capas (árbol) =====================
function arbol() {
  const fuera = fueraCliente();
  const tipoN = nombreFrente;
  const act = (s) => (sel && JSON.stringify(s) === JSON.stringify(sel) ? ' aria-current="true"' : '');
  const btn = (s, cls, html) => `<button class="${cls}" data-sel='${esc(JSON.stringify(s))}'${act(s)}>${html}</button>`;
  const W = murosDe(modelo.espacio);
  const hEsp = W.length ? `<div class="n0" style="padding:4px 6px;font-size:.78rem;color:var(--muted)">Espacio · ${W.length} muros</div>${W.map((w) => btn({ tipo: 'muro', i: w.i }, 'n1', `${esc(w.etiqueta || `Muro ${w.i + 1}`)} <small>${cm(w.largo)}</small>`) + vanosDe(w).map((v) => btn({ tipo: 'vano', i: w.i, v: v.id }, 'n3', `${VANOS[v.tipo].nombre} <small>${cm(v.ancho)}×${cm(v.alto)}</small>`)).join('')).join('')}<hr style="border:0;border-top:1px solid var(--line);margin:8px 0">` : '';
  const hObj = (modelo.objetos || []).length ? `<div class="n0" style="padding:4px 6px;font-size:.78rem;color:var(--muted)">Electrodomésticos</div>${modelo.objetos.map((o) => btn({ tipo: 'objeto', o: o.id }, 'n1', `${esc(o.nombre)} <small>${cm(o.ancho)}×${cm(o.alto)}</small>`)).join('')}<hr style="border:0;border-top:1px solid var(--line);margin:8px 0">` : '';
  $('#arbol').innerHTML = hEsp + hObj + modelo.modulos.map((m) => {
    const Z = Zde(m);
    let h = btn({ tipo: 'modulo', m: m.id }, 'n0', `<b>${esc(m.nombre)}</b> <small>${cm(m.ancho)}×${cm(m.alto)}×${cm(m.profundidad)}</small>${m.grupo ? `<span class="ed-tag">${esc(m.grupo_nombre || 'agrupado')}</span>` : ''}${fuera.has(m.id) ? '<span class="ed-tag ed-tag-fuera" title="El cliente lo desmarcó en «Muebles a cotizar»">no lo cotiza</span>' : ''}`);
    if (m.artefacto) return h;
    if (Z > 0) h += btn({ tipo: 'zocalo', m: m.id }, 'n1', `Zócalo <small>${cm(Z)}</small>`);
    h += btn({ tipo: 'cuerpo', m: m.id }, 'n1', 'Cuerpo');
    const csA = celdas(m); // cada frente con su medida final (la del corte); las puertas dobles, por hoja
    m.columnas.forEach((_, ci) => {
      h += `<div class="n2" style="padding:4px 0 2px 30px;font-size:.72rem">Columna ${ci + 1}</div>`;
      for (const k of csA.filter((x) => x.col === ci)) { // de arriba abajo; las de adentro de una fila dividida, marcadas
        const f = frenteDe(m, ci, k.fila) || { tipo: k.tipo }, F = k.tipo !== 'abierto' ? medidaFrente(m, k) : null;
        const med = F ? `${F.hojas > 1 ? `${F.hojas} × ` : ''}${cm(F.hoja)}×${cm(F.h)}` : `${cm(k.w)}×${cm(k.h)}`;
        h += btn({ tipo: 'frente', m: m.id, col: ci, fila: k.fila }, 'n3', `${k.fila >= 1000 ? '↳ ' : ''}${tipoN(f)} <small>${med}</small>`);
      }
    });
    (m.tiradores || []).filter((t) => !t.esq).forEach((t) => { h += btn({ tipo: 'tirador', m: m.id, t: t.id }, 'n1', `↳ ${esc(t.nombre || tiradorDef(t.modelo)?.nombre || t.modelo)} <small>c${t.col + 1}·f${cortoFila(t.fila)}</small>`); });
    if (m.cubierta) h += btn({ tipo: 'cubierta', m: m.id }, 'n1', 'Cubierta');
    for (const a of artefactosDe(m)) h += btn({ tipo: 'artefacto', m: m.id, a: a.id }, 'n3', `${ARTEFACTOS[a.tipo].nombre} <small>${cm(a.ancho)}×${cm(a.fondo)}</small>`);
    return h;
  }).join('<hr style="border:0;border-top:1px solid var(--line);margin:8px 0">') || '<p class="ed-vacio">Sin módulos. Usa <b>Dibujar módulo</b>.</p>';
}
$('#arbol').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sel]'); if (!b) return;
  sel = JSON.parse(b.dataset.sel); render();
});

// ===================== panel de propiedades =====================
const num = (k, label, v, { u = 'cm', step = .5, min = 0, cls = '' } = {}) => // cls 'resaltado' marca el campo de la cara elegida
  `<label class="ed-campo ${cls}">${label}<span class="u" data-u="${u}"><input type="number" data-k="${k}" value="${r1(+v || 0)}" step="${step}" min="${min}"></span></label>`;
const opciones = (k, label, v, obj, cls = '') =>
  `<label class="ed-campo ${cls}">${label}<select data-k="${k}">${Object.entries(obj).map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;

// Desfases de un muro (dueño, 2026-12-25): tramos que no están a ras del resto, medidos desde el extremo izquierdo mirando desde adentro
function bloqueDesfases(w) {
  const F = Array.isArray(w.desfases) ? w.desfases : [];
  const fila = (f, j) => `<div class="ed-campos">${num(`w.f.${j}.desde`, 'Desde', f.desde, { min: 0 })}${num(`w.f.${j}.hasta`, 'Hasta', f.hasta, { min: 0 })}${num(`w.f.${j}.cm`, 'Retraído (− = adelantado)', f.cm, { min: -100, step: .1 })}<button data-a="desf-del:${j}" class="peligro" title="Quitar este desfase">Quitar</button></div>`;
  return `<p class="sub" style="margin-top:10px">Desfases del muro</p>${F.map(fila).join('')}
    <div class="ed-botones"><button data-a="desf-add">Agregar desfase</button>${(w.vanos || []).length ? '<button data-a="desf-vano" title="Desde donde empieza la ventana o puerta hasta el final del muro">Desde la ventana hasta el final</button>' : ''}</div>
    <p class="ed-ayuda">Un tramo del muro que está más atrás (positivo) o más adelante (negativo) que el resto, medido en terreno. Se mueve el muro en Planta y en 3D; los muebles siguen tomando la línea del muro entero.</p>`;
}

function props() {
  panelLuces();
  const P = $('#props');
  if (sel?.tipo !== 'frente') { ocultarElemento(); if (!sel) elementoVisto = null; }
  if (!sel) {
    P.innerHTML = `<div class="ed-vacio"><p>Selecciona una pieza en la vista o en las capas.</p>
      <p>Para crear: vista <b>Frente</b> → <b>Dibujar módulo</b> <kbd>M</kbd> y arrastra.<br>Para dividir: <kbd>D</kbd> columnas, <kbd>H</kbd> filas, y clic en un frente.<br>Medidas: arrastra los divisores o escríbelas aquí en cm.</p>
      <p><kbd>Supr</kbd> borra · <kbd>Ctrl Z</kbd> deshace · <kbd>R</kbd> gira un tirador 90° · flechas mueven 1 cm (Mayús: 10).</p></div>`;
    return;
  }
  if (sel.tipo === 'placa') {
    const m = modulo(sel.m), pl = m?.placas?.find((x) => x.id === sel.id); if (!pl) { sel = null; return props(); }
    P.innerHTML = `<div class="ed-props"><p class="tit">Placa de 15 mm</p><p class="sub">${esc(nombrePlaca(m, pl.lado))} · ${esc(m.nombre)}</p>
      <div class="ed-botones"><button data-a="quitar-placa" class="peligro">Quitar placa (Supr)</button></div>
      <p class="ed-ayuda">Está dentro de la medida del mueble: el cuerpo es 1,5 cm más chico por ese lado. Los números sobre la placa son sus medidas: tócalos para cambiarlas (vista 3D, de frente a la placa). Arrastra otro material encima para cambiarle el color, o sobre un canto para su tapacanto.</p></div>`;
    return;
  }
  if (sel.tipo === 'objeto') {
    const o = objeto(sel.o); if (!o) { sel = null; return props(); }
    const ap = apoyosEn(+o.x, +o.z);
    P.innerHTML = `<div class="ed-props"><p class="tit">${esc(o.nombre)}</p><p class="sub">Electrodoméstico · referencia, sin precio</p>
      <div class="ed-campos">
        <label class="ed-campo ancho2">Nombre<input type="text" data-k="o.nombre" value="${esc(o.nombre)}"></label>
        <label class="ed-campo ancho2">Modelo<select data-k="o.tipo">${Object.entries(OBJETOS).map(([k, d]) => `<option value="${k}"${k === o.tipo ? ' selected' : ''}>${d.nombre}</option>`).join('')}</select></label>
        ${num('o.ancho', 'Ancho', o.ancho)}${num('o.alto', 'Alto', o.alto)}${num('o.fondo', 'Fondo', o.fondo)}${num('o.elevacion', 'Altura del piso', o.elevacion)}
        ${num('o.x', 'Posición X', o.x, { min: -9999 })}${num('o.z', 'Posición Z', o.z, { min: -9999 })}${num('o.rotacion', 'Giro', o.rotacion, { u: '°', step: 90, min: -360 })}
        ${o.tipo === 'colgante' ? num('o.cable', 'Largo del cable', o.cable) : opciones('o.color', 'Color', o.color || '', { '': 'Como cocina y encimeras', acero: 'Acero inoxidable', negro: 'Negro', blanco: 'Blanco' }, 'ancho2')}
      </div>
      ${/mesa|libre/.test(OBJETOS[o.tipo]?.apoyo) && cercanos(modelo, o).length ? '<div class="ed-botones"><button data-a="obj-sitios" class="ed-primario">Ponerlo en una sección cercana</button></div>' : ''}
      ${sitioDe(modelo, o) ? '<div class="ed-botones"><button data-a="obj-centrar">Centrar donde está apoyado</button></div>' : ''}
      <p class="sub" style="margin-top:12px">Apoyar en</p>
      <div class="ed-botones">${ap.map((a) => `<button data-a="apoyar:${a.y}"${Math.abs(a.y - +o.elevacion) < .5 ? ' class="ed-primario"' : ''}>${esc(a.nombre)} <small>${cm(a.y)}</small></button>`).join('')}</div>
      <p class="sub" style="margin-top:12px">Productos recomendados para el cliente</p>
      <p class="ed-ayuda">Cuando el cliente toque este electrodoméstico en su portal, verá estos links a la derecha. Pega el link del producto en la tienda.</p>
      ${(o.links || []).map((l, i) => `<div class="ed-campos ed-link">
        <label class="ed-campo ancho2">Nombre<input type="text" data-k="o.links.${i}.nombre" value="${esc(l.nombre || '')}" placeholder="Ej.: Freezer horizontal 200 L"></label>
        <label class="ed-campo">Tienda<input type="text" data-k="o.links.${i}.tienda" value="${esc(l.tienda || '')}" placeholder="Ej.: Falabella"></label>
        <label class="ed-campo">Precio<input type="number" min="0" step="1000" data-k="o.links.${i}.precio" value="${+l.precio || ''}" placeholder="opcional"></label>
        <label class="ed-campo ancho2">Link<input type="url" data-k="o.links.${i}.url" value="${esc(l.url || '')}" placeholder="https://…"></label>
        <div class="ed-botones ancho2"><button data-a="obj-link-del:${i}" class="peligro">Quitar este link</button></div>
      </div>`).join('')}
      <div class="ed-botones"><button data-a="obj-link-add"${(o.links || []).length >= 6 ? ' disabled' : ''}>+ Agregar link</button></div>
      <div class="ed-botones"><button data-a="obj-girar">⟳ 90°</button><button data-a="obj-duplicar">Duplicar</button><button data-a="obj-borrar" class="peligro">Eliminar</button></div>
      <p class="ed-ayuda">Arrástralo libre en Planta: al soltarlo a menos de 50 cm de un mueble se ofrecen sus secciones. También en Frente (también en altura: al soltarlo se apoya en la superficie de abajo).</p></div>`;
    return;
  }
  if (sel.tipo === 'artefacto') {
    const m = modulo(sel.m), a = m && artefactosDe(m).find((x) => x.id === sel.a);
    if (!a) { sel = m ? { tipo: 'modulo', m: m.id } : null; return props(); }
    const def = ARTEFACTOS[a.tipo], esq = m.tipo === 'esquinero', W = +m.ancho, Dc = zonasCubierta(m)[0].z1;
    const pos = !a.giro ? 'lado1' : Math.abs(a.giro) === 45 ? 'rincon' : 'lado2';
    P.innerHTML = `<div class="ed-props"><p class="tit">${def.nombre}</p><p class="sub">Sobre la cubierta de ${esc(m.nombre)}${esq ? ' (en L)' : ` · ${cm(W)} × ${cm(Dc)} cm`}</p>
      ${esq ? `<p class="sub" style="margin-top:8px">Posición en la L</p><div class="ed-botones">${[['lado1', 'Lado 1'], ['rincon', 'En el rincón (45°)'], ['lado2', 'Lado 2']].map(([k, t]) => `<button data-a="art-pos:${k}"${pos === k ? ' class="ed-primario"' : ''}>${t}</button>`).join('')}</div>
      <p class="ed-ayuda">De frente a un lado de la L o girado mirando al rincón. También puedes arrastrarlo en Planta: al pasar al otro lado se gira solo.</p>` : ''}
      <div class="ed-campos">
        <label class="ed-campo ancho2">Modelo<select data-k="a.tipo">${DE_CUBIERTA.map((k) => `<option value="${k}"${k === a.tipo ? ' selected' : ''}>${ARTEFACTOS[k].nombre}</option>`).join('')}</select></label>
        ${num('a.ancho', 'Ancho', a.ancho)}${num('a.fondo', 'Fondo', a.fondo)}
        ${esq ? '' : `${num('a.desde', 'Al costado izq.', a.desde, { min: -999 })}${num('a.hasta', 'Al costado der.', r1(W - a.x1), { min: -999 })}
        ${num('a.frente', 'Al canto (frente)', a.frente)}${num('a.atras', 'A la pared (fondo)', r1(a.z0))}`}
        ${def.agujero ? `${opciones('a.hoyo_lado', 'Agujero de la manguera', a.hoyo_lado || 'derecha', { derecha: 'A la derecha del aparato', izquierda: 'A la izquierda', atras: 'Atrás', frente: 'Adelante' }, 'ancho2')}${num('a.hoyo_diametro', 'Agujero: diámetro', agujeroDe(a, def).diametro)}${num('a.hoyo_dist', 'Agujero: distancia al aparato', r1(+a.hoyo_dist >= 0 && a.hoyo_dist !== undefined && a.hoyo_dist !== '' ? +a.hoyo_dist : 3), { min: 0 })}` : ''}
        ${def.cubas ? opciones('a.lado', 'Escurridor', a.lado || 'derecha', { derecha: 'A la derecha', izquierda: 'A la izquierda' }, 'ancho2') : ''}
        ${def.cubas ? opciones('a.montaje', 'Montaje (sacado en la cubierta)', a.montaje || 'sobrepuesto', { sobrepuesto: 'Sobrepuesto', bajo: 'Bajo cubierta (pulido)' }, 'ancho2') : ''}
        ${def.cubas ? opciones('a.cuba_unica', 'Cuba', a.cuba_unica ? 'si' : 'no', { no: 'Según el modelo (con escurridor)', si: 'Una sola, de todo el largo' }, 'ancho2') : ''}
        ${def.cubas ? (() => { const c0 = caladosLavaplatos(a, def)[0]; return `${num('a.calado_ancho', 'Calado: ancho por cuba', c0.ancho)}${num('a.calado_fondo', 'Calado: fondo', c0.fondo)}${num('a.calado_atras', 'Pestaña atrás', c0.z0)}${num('a.calado_frente', 'Pestaña adelante', r1((+a.fondo || def.fondo) - c0.z1))}`; })() : ''}
      </div>
      <div class="ed-botones">${esq ? '' : '<button data-a="centrar-art">Centrar en el mueble</button>'}<button data-a="borrar-art" class="peligro">Eliminar</button></div>
      <p class="ed-ayuda">Arrástralo en Planta (o hacia los lados en Frente): se mueve libre por las cubiertas y puede quedar sobre la unión de dos muebles si la cubierta sigue. Donde no hay cubierta no se deja. Las flechas lo mueven (Mayús: 10 cm).</p></div>`;
    return;
  }
  if (sel.tipo === 'divhoja') { // isla: división entre dos hojas de una sección
    const m = modulo(sel.m); if (!m) { sel = null; return props(); }
    P.innerHTML = `<div class="ed-props"><p class="tit">División entre puertas</p><p class="sub">${esc(m.nombre)} · columna ${sel.col + 1}, ${nombreFila(sel.fila)}, entre las hojas ${sel.i} y ${sel.i + 1}</p>
      <div class="ed-botones"><button data-a="quitar-divhoja" class="peligro">Quitar esta división (Supr)</button></div>
      <p class="ed-ayuda">Va fija a la base, a la trasera y al soporte delantero. Si la quitas, las dos hojas quedan con 3 mm de aire entre ellas. Para cambiar el color de su canto, suelta un material sobre el canto.</p>${bloqueMaterial()}</div>`;
    return;
  }
  if (sel.tipo === 'div') {
    const m = modulo(sel.m); if (!m) { sel = null; return props(); }
    P.innerHTML = `<div class="ed-props"><p class="tit">División ${sel.dir === 'h' ? 'horizontal' : sel.dir === 's' ? 'vertical corta' : 'vertical'}</p>
      <p class="sub">${esc(m.nombre)} · ${sel.dir === 'v' ? `entre las columnas ${sel.col + 1} y ${sel.col + 2}` : sel.dir === 's' ? (() => { const d = leerDivision(sel.col); return `columna ${d.col + 1}, ${nombreFila(d.fila)}, entre las partes ${d.i + 1} y ${d.i + 2}`; })() : `columna ${sel.col + 1}, bajo la ${nombreFila(sel.fila)}`}</p>
      ${sel.dir === 'h' ? (() => { const on = divisionesH(m).some((d) => d.col === sel.col && d.fila === sel.fila);
        return `<p class="sub" style="margin-top:10px">Tablero de división</p>
      <div class="ed-botones"><button data-a="div-tablero:1"${on ? ' class="ed-primario"' : ''}>Lleva división fija</button><button data-a="div-tablero:0"${on ? '' : ' class="ed-primario"'}>Sin tablero</button></div>
      <p class="ed-ayuda">La división fija va justa y atornillada entre los costados. Aparece sola cuando una de las dos secciones es abierta; aquí la pones o la quitas (ej. entre dos puertas de una torre).</p>${on ? bloqueMaterial() : ''}`; })() : ''}
      <div class="ed-botones"><button data-a="borrar-div" class="peligro">Unir las dos secciones (Supr)</button></div>
      <p class="ed-ayuda">Al unirlas, las dos secciones quedan en una. En Frente, arrástrala para cambiar las medidas.</p></div>`;
    return;
  }
  if (sel.tipo === 'vano') {
    const x = vanoSel(); if (!x) { sel = null; return props(); }
    const { w, v } = x, def = VANOS[v.tipo];
    P.innerHTML = `<div class="ed-props"><p class="tit">${def.nombre}</p><p class="sub">Muro ${w.i + 1}${w.etiqueta ? ' · ' + esc(w.etiqueta) : ''} · ${cm(w.largo)} cm</p>
      <div class="ed-campos">
        <label class="ed-campo ancho2">Modelo<select data-k="v.tipo">${Object.entries(VANOS).map(([k, d]) => `<option value="${k}"${k === v.tipo ? ' selected' : ''}>${d.nombre}</option>`).join('')}</select></label>
        ${num('v.ancho', 'Ancho', v.ancho)}${num('v.alto', 'Alto', v.alto)}
        ${def.puerta ? '' : num('v.antepecho', 'Antepecho (desde el piso)', v.antepecho, { min: 0 })}
        ${num('v.desde', 'Desde el extremo izq.', v.desde, { min: 0 })}${num('v.hasta', 'Hasta el extremo der.', Math.round((w.largo - v.desde - v.ancho) * 10) / 10, { min: 0 })}
      </div>
      ${def.puerta ? `<p class="sub" style="margin-top:12px">Hacia dónde abre</p>
      <div class="ed-botones"><button data-a="vano-abre:adentro" class="${v.abre === 'adentro' ? 'ed-primario' : ''}">Hacia adentro</button><button data-a="vano-abre:afuera" class="${v.abre === 'afuera' ? 'ed-primario' : ''}">Hacia afuera</button></div>
      ${def.hojas === 1 ? `<div class="ed-botones"><button data-a="vano-bis:izq" class="${v.bisagra === 'izq' ? 'ed-primario' : ''}">Bisagra a la izquierda</button><button data-a="vano-bis:der" class="${v.bisagra === 'der' ? 'ed-primario' : ''}">Bisagra a la derecha</button></div>` : ''}
      <p class="ed-ayuda">Izquierda y derecha, mirando la puerta desde adentro. El editor avisa cuánto pasillo queda entre el canto de la puerta abierta y lo más cercano, y si te conviene abrirla hacia el otro lado.</p>` : ''}
      <div class="ed-botones"><button data-a="centrar-vano">Centrar en el muro</button><button data-a="borrar-vano" class="peligro">Eliminar</button></div>
      ${def.hojas ? `<p class="sub" style="margin-top:12px">${def.puerta ? 'Color de la puerta' : 'Color del marco'}</p>${bloqueMaterial()}` : ''}
      <p class="ed-ayuda">Medidas en cm. Arrástrala en la vista Frente del muro; las flechas la mueven (Mayús: 10 cm). Para cambiarle el color, arrastra un material de la pestaña «Materiales» sobre ella.</p></div>`;
    return;
  }
  if (sel.tipo === 'medida') {
    const md = (modelo.medidas || []).find((x) => x.id === sel.id); if (!md) { sel = null; return props(); }
    const L = Math.hypot(md.b[0] - md.a[0], md.b[1] - md.a[1]);
    P.innerHTML = `<div class="ed-props"><p class="tit">Medida · ${cm(L)} cm</p><p class="sub">Huincha · vista ${md.vista === 'planta' ? 'Planta' : 'Frente'}</p>
      <div class="ed-botones"><button data-a="borrar-medida" class="peligro">Borrar medida (Supr)</button></div>
      <p class="ed-ayuda">Las medidas quedan guardadas en el proyecto como cotas de referencia; no las ve el cliente.</p></div>`;
    return;
  }
  if (sel.tipo === 'multi') {
    const mods = sel.ids.map(modulo).filter(Boolean);
    P.innerHTML = `<div class="ed-props"><p class="tit">${mods.length} módulos</p><p class="sub">Selección múltiple</p>
      <ul class="ed-sel-lista">${mods.map((m) => `<li>${esc(m.nombre)} <small>${cm(m.ancho)} × ${cm(m.alto)}</small></li>`).join('')}</ul>
      <div class="ed-botones"><button data-a="unir" class="ed-primario">Unir en un mueble</button><button data-a="agrupar">Agrupar como un mueble (en L)</button><button data-a="borrar-multi" class="peligro">Eliminar ${mods.length}</button></div>
      <p class="ed-ayuda" id="unir-aviso"><b>Unir</b>: módulos uno junto al otro en la misma pared, con el mismo alto y zócalo; quedan con un solo cuerpo y una sola cubierta.<br><b>Agrupar</b>: muebles que miran hacia cualquier lado (en L, una torre junto a un basal…), tocándose o uno frente al otro con un espacio sin nada entre medio; cada parte conserva su forma, pero se mueven y giran juntas.</p></div>`;
    return;
  }
  if (sel.tipo === 'suelo') { // suelo del espacio: su material (palmeta, baldosa…) se elige en la pestaña Materiales
    const a = acabadosEn('suelo')[0];
    P.innerHTML = `<div class="ed-props"><p class="tit">Suelo</p><p class="sub">Espacio</p>
      <div class="ed-material-pieza"><i class="ed-esfera" style="${a ? esferaAcab(a, 28) : 'background:#2a2826'}"></i><span style="flex:1">${a ? `<b>${esc(a.nombre || PATRONES[a.patron]?.nombre || '')}</b>` : '<small>Sin material</small>'}</span><button data-a="ver-materiales">Cambiar…</button></div>
      <p class="ed-ayuda">Elige una palmeta, baldosa o porcelanato en la pestaña Materiales (clic en la esfera, o arrástrala al suelo). Supr le quita el material.</p></div>`;
    return;
  }
  if (sel.tipo === 'muro') {
    const w = murosDe(modelo.espacio)[sel.i];
    if (!w) { sel = null; return props(); }
    P.innerHTML = `<div class="ed-props"><p class="tit">${esc(w.etiqueta || `Muro ${w.i + 1}`)}</p><p class="sub">Espacio · muro ${w.i + 1}</p>
      <div class="ed-campos">
        <label class="ed-campo ancho2">Etiqueta (solo la ves tú)<input type="text" data-k="w.etiqueta" value="${esc(w.etiqueta)}" placeholder="Ej: Tabique, Ladrillo princesa"></label>
        ${num('w.largo', 'Largo', w.largo)}${num('w.espesor', 'Espesor', w.espesor)}
        ${num('w.alto', 'Alto de este muro', w.alto)}${num('e.alto', 'Alto general', modelo.espacio.alto || 240)}
      </div>
      <label class="ed-check"><input type="checkbox" data-k="e.cerrado"${modelo.espacio.cerrado ? ' checked' : ''}> Espacio cerrado (une el último muro con el primero)</label>
      <label class="ed-check"><input type="checkbox" data-k="w.sol"${w.sol ? ' checked' : ''}> ☀ La luz entra por este muro</label>
      <p class="ed-ayuda">Define desde dónde caen las sombras en el 3D (aquí y en el portal): la luz entra por este muro y las sombras van hacia el otro lado; los frentes apoyados en él quedan a contraluz. Se marca un solo muro (también uno eliminado, para un lado abierto). Sin marca, la luz entra por delante y a la izquierda. En Planta lo muestra un sol.</p>
      <div class="ed-botones">${w.oculto
        ? '<button data-a="restaurar-muro" class="ed-primario">Restaurar este muro</button>'
        : `<button data-a="ver-muro" class="ed-primario">Ver de frente</button>${w.tramo != null ? '<button data-a="invertir-muro" title="Cambia hacia qué lado mira la cara interior">Invertir lado</button>' : ''}<button data-a="eliminar-muro" class="peligro">Eliminar este muro</button>`}<button data-a="borrar-muros" class="peligro">Borrar todos los muros</button></div>
      ${w.tramo != null ? '<p class="ed-ayuda">Muro suelto: arrastra sus puntas en Planta; si acercas una a la punta de otro muro, se pegan (y si es el extremo del contorno, se une a él).</p>' : ''}
      ${w.oculto ? '<p class="ed-ayuda">Muro eliminado: no se dibuja ni lo ve el cliente. Queda punteado en Planta para poder restaurarlo.</p>' : ''}
      <p class="ed-ayuda">Cambiar el largo corre los muros que siguen y mantiene la escuadra. El cliente ve los muros, pero no las etiquetas.</p>
      ${w.oculto ? '' : bloqueDesfases(w)}
      ${w.oculto ? '' : bloqueZonasMuro(w)}</div>`;
    return;
  }
  const m = modulo(sel.m); if (!m) { sel = null; return props(); }
  if (m.tipo === 'esquinero') { P.innerHTML = panelEsquinero(m); return; }
  let h = '';
  if ((sel.tipo === 'modulo' || sel.tipo === 'cuerpo') && m.artefacto) {
    P.innerHTML = `<div class="ed-props"><p class="tit">${esc(m.nombre)}</p><p class="sub">Artefacto de piso</p>
      <div class="ed-campos">
        ${opciones('artefacto', 'Modelo', m.artefacto, Object.fromEntries(Object.entries(ARTEFACTOS).filter(([, d]) => d.zona === 'piso').map(([k, d]) => [k, d.nombre])), 'ancho2')}
        ${num('ancho', 'Ancho', m.ancho)}${num('alto', 'Alto', m.alto)}${num('profundidad', 'Fondo', m.profundidad)}
        ${num('x', 'Posición X', m.x, { min: -9999 })}${num('z', 'Posición Z (fondo)', m.z, { min: -9999 })}${num('rotacion', 'Giro en planta', m.rotacion, { u: '°', step: 90, min: -360 })}
      </div>
      <div class="ed-botones"><button data-a="girar-">⟲ 90°</button><button data-a="girar+">⟳ 90°</button><button data-a="borrar-modulo" class="peligro">Eliminar</button></div>
      <p class="ed-ayuda">En Frente, mantén el clic y arrástrala hacia los lados: las cotas muestran la distancia al mueble, puerta o muro más cercano.</p></div>`;
    return;
  }
  if (sel.tipo === 'modulo' || sel.tipo === 'cuerpo') {
    const pl = leerPlantilla(m);
    const defP = PLANTILLAS[pl?.t] || {}, esIsla = pl?.t?.startsWith('isla');
    const bloquePl = pl ? `<div class="ed-plantilla"><p class="sub">${esc(defP.nombre || 'Cocina de referencia')} · se ajusta sola</p>
      <div class="ed-campos">
        ${[...defP.medidas, 'fondo', 'alto', 'zocalo', ...(pl.p.aereos ? ['altoAereo', 'sepAereo', 'fondoAereo'] : []), 'x', 'z']
          .map((k) => `<label class="ed-campo">${(esIsla && { largoA: 'Largo de la isla', fondo: 'Fondo (lado cocina)', alto: 'Alto (sin cubierta)' }[k]) || ETIQUETAS[k]}<span class="u" data-u="${k === 'lamparas' ? 'un.' : 'cm'}"><input type="number" step="${k === 'lamparas' ? 1 : .5}" min="0" data-pk="${k}" value="${pl.p[k] ?? 0}"></span></label>`).join('')}
        ${(defP.extra || []).filter((k) => SELECTS[k]).map((k) => `<label class="ed-campo ancho2">${ETIQUETAS[k]}<select data-pk="${k}">${Object.entries(SELECTS[k]).map(([v, n]) => `<option value="${v}"${pl.p[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}
      </div>
      ${(defP.opciones || []).map((k) => `<label class="ed-check"><input type="checkbox" data-pk="${k}"${pl.p[k] ? ' checked' : ''}> ${ETIQUETAS[k]}</label>`).join('')}
      ${!esIsla ? `<label class="ed-check"><input type="checkbox" data-pk="aereos"${pl.p.aereos ? ' checked' : ''}> Muebles aéreos</label>
      <label class="ed-check"><input type="checkbox" data-pk="lavaplatos"${pl.p.lavaplatos ? ' checked' : ''}> Lavaplatos (80 cm)</label>
      <label class="ed-check"><input type="checkbox" data-pk="cocina"${pl.p.cocina ? ' checked' : ''}> Hueco para cocina (76 cm)</label>` : ''}
      <div class="ed-botones"><button data-a="desagrupar">Desagrupar (editar libre)</button><button data-a="borrar-cocina" class="peligro">Eliminar ${esIsla ? 'esta isla' : 'esta cocina'}</button></div>
      </div>` : '';
    const bloqueG = bloqueGrupo(m);
    h = `${bloquePl}${bloqueG}<p class="tit">${esc(m.nombre)}</p><p class="sub">${sel.tipo === 'cuerpo' ? 'Cuerpo' : 'Módulo'}</p>
      ${m.anexo?.brazo ? `<p class="ed-ayuda">Brazo de un esquinero, con las reglas de un basal. El alto, el zócalo y el fondo los pone el esquinero; si cambias el ancho, ese lado se alarga o se acorta.</p>${+m.anexo.franja > 0 ? `<div class="ed-campos">${num('franja', 'Espacio en el rincón (cajones)', m.franja ?? m.anexo.franja, { cls: 'ancho2' })}</div><p class="ed-ayuda">Del canto del cajón a la puerta del otro brazo, para que no tope con su tirador: de partida, lo que sale el tirador + 1 cm (${cm(m.anexo.franja)}). Lo tapa una tira del color del frente.</p>` : ''}` : ''}
      <div class="ed-campos">
        <label class="ed-campo ancho2">Nombre<input type="text" data-k="nombre" value="${esc(m.nombre)}"></label>
        ${opciones('tipo', 'Tipo', m.tipo, { base: 'Base', aereo: 'Aéreo', torre: 'Torre', isla: 'Isla' }, 'ancho2')}
        ${num('ancho', 'Ancho', m.ancho)}${num('alto', 'Alto', m.alto)}
        ${num('profundidad', 'Profundidad', m.profundidad)}${num('zocalo', 'Zócalo', m.zocalo)}
        ${num('x', 'Posición X', m.x, { min: -9999 })}${num('z', 'Posición Z (fondo)', m.z, { min: -9999 })}
        ${num('elevacion', 'Altura del piso', m.elevacion)}${num('rotacion', 'Giro en planta', m.rotacion, { u: '°', step: 90, min: -360 })}
        ${opciones('tablero', 'Tablero', String(+m.tablero || 15), { 15: 'Melamina 15 mm', 18: 'Melamina 18 mm', 20: 'Melamina 20 mm (Imperial no la vende)' }, 'ancho2')}
        ${num('costados_atras', 'Costados alargados atrás', m.costados_atras || 0)}
        ${m.tipo === 'isla' ? `${num('costado_grosor', 'Grosor de los costados', grosorCostado(m), { min: 1.5, step: .5 })}<p class="ed-ayuda" style="grid-column:span 2;margin:0">Isla: el ancho es el total; los costados son dobles (2 caras con tiras entre ellas y una tapa adelante) y engruesan hacia adentro. Las puertas van empotradas, con una división en cada unión, y se ajustan solas. Trasera de melamina 15 mm.</p>` : ''}
        ${opciones('costados', 'Costados visibles', m.costados || '', { '': `Como el general (${PALETA.costados.opciones[colorDe(modelo.colores, 'costados')][0].toLowerCase()})`, frente: 'Igual a la melamina', cuerpo: 'Como el cuerpo' }, 'ancho2')}
      </div>
      ${bloqueListaPiezas(m)}
      ${bloqueTechoSoportes(m)}
      ${bloquePuertas(m)}
      ${bloqueRepisas(m)}
      <label class="ed-check"><input type="checkbox" data-k="cubierta"${m.cubierta ? ' checked' : ''}> Lleva cubierta</label>
      <div class="ed-botones"><button data-a="girar-" title="Girar 90° a la izquierda (R)">⟲ 90°</button><button data-a="girar+" title="Girar 90° a la derecha">⟳ 90°</button><button data-a="duplicar">Duplicar →</button><button data-a="borrar-modulo" class="peligro">${m.anexo?.brazo ? 'Volver a la puerta del esquinero' : m.anexo ? 'Quitar esta sección del esquinero' : 'Eliminar módulo'}</button></div>`;
  } else if (sel.tipo === 'soporte') {
    h = `<p class="tit">Soporte delantero</p><p class="sub">${esc(m.nombre)} · tablero horizontal de 10 cm bajo la cubierta o el techo</p>
      <p class="ed-ayuda">Elige su color abajo («Cambiar…») o arrastra un material encima.</p>
      <div class="ed-botones"><button data-a="quitar-soporte" class="peligro">Quitar el soporte (Supr)</button></div>`;
  } else if (sel.tipo === 'zocalo') {
    const z = marcoZocalo(m);
    h = `<p class="tit">Zócalo</p><p class="sub">${esc(m.nombre)} · marco de 4 lados · ${cm(z.x1 - z.x0)} × ${cm(z.z1 - z.z0)} cm</p>
      <div class="ed-campos">${num('zocalo', 'Alto', m.zocalo)}${num('zocalo_retiro', 'Retiro del frente', z.frente)}
        ${num('zocalo_atras', 'Retiro de atrás', z.atras)}${num('zocalo_izq', 'Retiro izquierdo', z.izq)}${num('zocalo_der', 'Retiro derecho', z.der)}</div>
      ${bloqueCarasZocalo(m)}
      <div class="ed-botones">${vista !== 'inferior' ? '<button data-a="ver-abajo" class="ed-primario">Ver desde abajo</button>' : ''}<button data-a="zocalo-centrar">Centrar a los lados</button></div>
      <p class="ed-ayuda">Cada retiro es cuánto entra el zócalo desde ese borde del mueble. Desde abajo puedes arrastrar cada lado o el marco completo.</p>`;
  } else if (sel.tipo === 'frente') {
    const u = ubicar(m, sel.col, sel.fila), col = u?.columna, f = u?.frente;
    if (!f || esSub(f)) { sel = { tipo: 'modulo', m: m.id }; return props(); }
    const tieneBis = f.tipo === 'puerta' || f.tipo === 'puerta_doble', esc2 = esEscondida(f) && m.tipo !== 'isla', ab = !esc2 && esAbatible(f);
    h = `<div class="ed-campos">
        ${opciones('f.tipo', 'Tipo', f.tipo, TIPOS_FRENTE, 'ancho2')}
        ${tieneBis && m.tipo !== 'isla' ? opciones('f.escondida', 'Apertura', f.escondida ? '1' : '', { '': 'Normal', 1: 'Escondida (se guarda en un bolsillo)' }, 'ancho2') : ''}
        ${esc2 ? num('f.bolsillo', 'Ancho libre del bolsillo', f.bolsillo || BOLSILLO, { min: 3 }) + num('f.tira', 'Tira: ancho de corte', f.tira || TIRA, { min: 3 }) : ''}
        ${esc2 && f.tipo === 'puerta' ? opciones('f.bisagra', 'Lado del bolsillo (bisagras)', f.bisagra === 'derecha' ? 'derecha' : 'izquierda', { izquierda: 'Izquierda', derecha: 'Derecha' }, 'ancho2') : ''}
        ${tieneBis && !esc2 ? opciones('f.bisagra', 'Bisagra', f.tipo === 'puerta_doble' && !ab ? 'izquierda' : f.bisagra || 'izquierda', f.tipo === 'puerta_doble' ? { izquierda: 'A los lados (abren desde el centro)', arriba: 'Arriba (abatibles)', abajo: 'Abajo (abatibles)' } : { izquierda: 'Izquierda', derecha: 'Derecha', arriba: 'Arriba (abatible)', abajo: 'Abajo (abatible)' }, 'ancho2') : ''}
        ${ab && f.bisagra === 'arriba' ? opciones('f.pistones', 'Pistones a gas por hoja', String(f.pistones == null ? 2 : f.pistones), { 2: '2 (uno a cada lado)', 1: '1', 0: 'Sin pistón' }, 'ancho2') : ''}
        ${f.tipo === 'cajon' ? opciones('f.caja', 'Tipo de cajón', f.caja || '', { '': 'Normal', tablas: 'De tablas (vertical)', especiero: 'Especiero (vertical)', ...(f.caja === 'basurero' ? { basurero: 'Basurero extraíble (Kutz)' } : {}), ...(f.caja === 'tachos' ? { tachos: 'Con 2 tachos de basura' } : {}) }, 'ancho2') : ''}
        ${esEspeciero(f) ? opciones('f.niveles', 'Niveles para frascos', String(nivelesEspeciero(f)), { 2: '2 niveles', 3: '3 niveles', 4: '4 niveles' }) : ''}
        ${esExtraible(f) ? num('f.travesano', esEspeciero(f) ? 'Alto de las barandas' : 'Alto de los travesaños', f.travesano || TRAVESANO, { min: 3 }) : ''}
        ${(f.tipo === 'puerta' || f.tipo === 'puerta_doble') && !ab && !esc2 ? opciones('f.tope', 'Tope de apertura', String(f.tope || ''), { '': 'Sin tope (lo que dé la bisagra)', 105: '105°', 100: '100°', 95: '95°', 90: '90°', 85: '85°', 80: '80°' }, 'ancho2') : ''}
        ${f.tipo === 'cajon' ? opciones('f.montaje', 'Frente del cajón', f.montaje || 'sobre', { sobre: 'Sobre los cantos (como una puerta)', dentro: 'Dentro de las separaciones' }, 'ancho2') : ''}
        ${num('f.alto', 'Alto del frente', f.alto)}${num('c.ancho', u.padre ? 'Ancho de esta parte' : 'Ancho de columna', col.ancho)}
      </div>
      ${(f.tipo === 'panel' || f.rincon?.division) && (m.tipo === 'base' && (!m.anexo || m.anexo.brazo)) && !u.padre ? bloqueRincon(m, sel.col, f) : ''}
      ${esc2 ? avisoEscondida(m, sel.col, sel.fila) : ''}
      ${esEspeciero(f) ? '<p class="ed-ayuda">Especiero: base, una repisa por nivel con una baranda a cada lado, pieza de atrás y un travesaño arriba para el tercer riel. Se cobran 2 juegos de correderas. Cada pieza y su medida está en la lista de abajo.</p>' : ''}
      ${tieneBis && !esc2 ? `<p class="ed-ayuda">${ab ? (f.bisagra === 'arriba' ? 'Bisagras arriba: se levanta, con pistones a gas.' : 'Bisagras abajo: se abre hacia abajo.') + ' Cada hoja mide máximo 45 cm de ancho: si la sección es más ancha lleva varias, una al lado de otra.' : f.tipo === 'puerta_doble' ? 'Las hojas abren hacia los lados desde el centro. En Planta se ve el arco de apertura.' : `Bisagra = el lado donde van las bisagras: la puerta abre hacia el otro lado (${f.bisagra === 'derecha' ? 'esta abre hacia la izquierda' : 'esta abre hacia la derecha'}). En Planta se ve el arco de apertura y se puede tocar.`}</p>` : ''}
      ${f.tipo !== 'cajon' && !esRincon(f) ? (() => {
        const rincon = esquineroDelRincon(modelo, m, sel.col, sel.fila); // puerta del rincón del space corner
        const n = rincon ? repisasTrap(rincon) : celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila)?.repisas || 0;
        return `<div class="ed-repisas"><span>${rincon ? 'Repisas del trapecio' : 'Repisas'}</span><button data-a="rep-" title="Quitar una repisa">−</button><b>${n}</b><button data-a="rep+" title="Agregar una repisa">+</button>
          ${rincon ? '' : f.tipo !== 'abierto' ? '<button data-a="quitar-puerta">Quitar puerta (sección abierta)</button>' : '<button data-a="poner-puerta">Poner puerta</button>'}</div>
          <p class="ed-ayuda">${rincon ? 'Van en el compartimento del rincón, repartidas parejo; se ven al abrir la puerta.' : f.tipo === 'abierto' ? 'Sin puerta: se ve el interior blanco y las repisas completas hasta el fondo.' : 'Detrás de la puerta: actívalas en Capas → Repisas para verlas punteadas.'}</p>`;
      })() : ''}
      ${bloqueCantidadCajones(m, u)}
      ${f.tipo === 'puerta_doble' ? (() => {
        const n = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila)?.hojas || 2;
        return `<div class="ed-repisas"><span>Puertas (hojas)</span><button data-a="hoja-" title="Una hoja menos">−</button><b>${n}</b><button data-a="hoja+" title="Una hoja más">+</button><small>${cm(medidaFrente(m, celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila)).hoja)} cm c/u</small></div>
          <p class="ed-ayuda">Máximo ${MAX_HOJA} cm por hoja: con ${cm(col.ancho)} cm van al menos ${hojasMin(+col.ancho)}.</p>`;
      })() : ''}
      ${m.anexo?.brazo ? (() => { // brazo de esquinero: 1 o 2 puertas, según prefiera
        if (modulo(m.anexo.esq)?.solucion === '3' && !u.padre && sel.col === (ladoRincon(m) === 'izq' ? 0 : m.columnas.length - 1)) // space corner: la del rincón es siempre 1
          return `<p class="ed-ayuda">Space corner: junto al rincón va <b>una puerta</b> de todo el alto (hasta ${MAX_HOJA_BRAZO} cm), sin divisiones, para llegar a todo el trapecio. Si quieres cajones, parte con «Dividir |» y ármalos al otro lado.</p>`;
        const w = +u.columna.ancho; if (esAbatible(f) || w <= MAX_HOJA + .35) return '';
        if (f.tipo === 'puerta_doble' && w <= MAX_HOJA_BRAZO + .35) return `<div class="ed-botones"><button data-a="brazo-una">Dejar 1 sola puerta</button></div><p class="ed-ayuda">Una puerta de ${cm(w)} cm, como la del esquinero (hasta ${MAX_HOJA_BRAZO}): abre desde afuera y el rincón queda abierto.</p>`;
        return f.tipo === 'puerta' && f.una ? '<div class="ed-botones"><button data-a="brazo-dos">Volver a 2 puertas</button></div><p class="ed-ayuda">Con 2 puertas, la del rincón se afirma en una división.</p>' : '';
      })() : ''}
      <div class="ed-botones">
        ${m.tipo === 'isla' && f.sin_div?.length ? '<button data-a="poner-divhojas">Volver a poner las divisiones entre hojas</button>' : ''}
        <button data-a="div-h">Dividir en 2 filas</button><button data-a="div-v">Dividir en 2 columnas</button>
        ${u.i < u.frentes.length - 1 ? '<button data-a="unir-abajo">Unir con el de abajo</button>' : ''}
        ${u.padre ? (u.parte < u.padre.columnas.length - 1 ? '<button data-a="unir-der">Unir con la parte de la derecha</button>' : '') : sel.col < m.columnas.length - 1 ? '<button data-a="unir-der">Unir columna con la derecha</button>' : ''}
        ${m.anexo ? `<button data-a="quitar-seccion-esq" class="peligro">${m.anexo.brazo ? 'Volver a la puerta del esquinero' : 'Quitar toda la sección del esquinero'}${unaSeccion(m) ? ' (Supr)' : ''}</button>` : ''}
      </div>`;
  } else if (sel.tipo === 'tirador') {
    const t = m.tiradores.find((k) => k.id === sel.t);
    if (!t) { sel = null; return props(); }
    // Modelo: los del catálogo de precios (a escala y con su color) y los de la biblioteca básica
    const enCat = catalogoTir.findIndex((c) => c.nombre === t.nombre);
    const modelos = { ...Object.fromEntries(catalogoTir.map((c, i) => [`cat|${i}`, `${c.nombre}`])), ...Object.fromEntries(Object.entries(TIRADORES).map(([k, v]) => [k, `Básico · ${v.nombre}`])) };
    if (enCat < 0 && !modelos[t.modelo]) modelos[t.modelo] = tiradorDef(t.modelo)?.nombre || t.modelo;
    const colores = { negro: 'Negro mate', acero: 'Acero', dorado: 'Dorado', blanco: 'Blanco' };
    if (!colores[t.color]) colores[t.color] = t.color;
    h = `<p class="tit">${esc(t.nombre || tiradorDef(t.modelo)?.nombre || t.modelo)}</p><p class="sub">Tirador · columna ${t.col + 1} · ${nombreFila(t.fila)}${tiradorDef(t.modelo) ? ` · ${cm(tiradorDef(t.modelo).largo)} cm de largo` : ''}</p>
      <div class="ed-campos">
        ${opciones('t.modelo', 'Modelo', enCat >= 0 ? `cat|${enCat}` : t.modelo, modelos, 'ancho2')}
        ${opciones('t.color', 'Color', t.color, colores, 'ancho2')}
        ${num('t.dx', 'Desde el centro →', t.dx, { min: -999 })}${num('t.dy', 'Desde el centro ↑', t.dy, { min: -999 })}
        ${num('t.rot', 'Giro', t.rot, { u: '°', step: 1, min: -360 })}
      </div>
      <div class="ed-botones"><button data-a="rot-">⟲ 90°</button><button data-a="rot+">⟳ 90°</button><button data-a="centrar">Centrar</button><button data-a="borrar-tirador" class="peligro">Eliminar</button></div>`;
  } else if (sel.tipo === 'pieza') {
    const quitable = ['piso', 'techo', 'fondo', 'izq', 'der'].includes(sel.p);
    const esTrasera = sel.p === 'fondo', tmS = traseraMelamina(m);
    h = `<p class="tit">${esTrasera ? 'Trasera' : NOMBRE_PIEZA[sel.p] || (/^brt/.test(sel.p) ? 'Tira de ajuste del rincón' : /^br\d/.test(sel.p) ? 'División del brazo (la pone la sección que se afirma)' : sel.p)}</p><p class="sub">${esc(m.nombre)} · ${esTrasera ? (tmS ? 'melamina de 15 mm por detrás' : 'cholguán de 3 mm por detrás') : `tablero de ${+m.tablero || 15} mm`}</p>
      ${esTrasera ? bloqueTrasera(m) : ''}
      ${sel.p === 'piso' ? '<p class="ed-ayuda">Si el mueble va apoyado sobre una cubierta u otro mueble, puedes quitar la base: el interior llega hasta abajo.</p>' : ''}
      ${sel.p === 'izq' || sel.p === 'der' ? `<div class="ed-campos">${opciones('tablero', 'Grosor de la melamina', String(+m.tablero || 15), { 15: '15 mm', 18: '18 mm', 20: '20 mm' }, 'ancho2')}</div><p class="ed-ayuda">Vale para todo el cuerpo del mueble (costados, base, divisiones y repisas): el interior se recalcula solo.</p>` : ''}
      ${sel.p === 'izq' || sel.p === 'der' ? bloquePartes(m, sel) : quitable ? '<div class="ed-botones"><button data-a="quitar-pieza" class="peligro">Quitar esta pieza (Supr)</button></div>' : ''}${bloqueMaterial()}`;
  } else if (sel.tipo === 'repisa') {
    const c = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila);
    h = `<p class="tit">Repisa ${sel.i + 1} de ${c.repisas}</p><p class="sub">${esc(m.nombre)} · columna ${sel.col + 1}, ${nombreFila(sel.fila)}</p>
      ${(() => { const fija = repisaFija(m, c, sel.i); return `<p class="sub" style="margin-top:10px">¿Cómo va?</p>
      <div class="ed-botones"><button data-a="rep-tipo:fija"${fija ? ' class="ed-primario"' : ''}>Fija (justa, atornillada)</button><button data-a="rep-tipo:movil"${fija ? '' : ' class="ed-primario"'}>Móvil (más corta)</button></div>
      <p class="ed-ayuda">Fija: ancho interior exacto y fondo completo, se atornilla. Móvil: 2 mm más corta de ancho y 1 cm menos de fondo, para correrla por dentro sobre soportes; en 3D lleva una raya roja en el canto.</p>`; })()}
      <div class="ed-botones"><button data-a="quitar-repisa" class="peligro">Quitar esta repisa (Supr)</button><button data-a="ver-seccion">Ver la sección</button></div>
      <p class="ed-ayuda">Las repisas se reparten parejo en el alto de la sección.</p>${bloqueMaterial()}`;
  } else if (sel.tipo === 'cubierta') {
    const cb = cubiertaDe(m), lados = { frente: 'Frente', atras: 'Atrás', izq: 'Izquierda', der: 'Derecha' };
    const ladosReb = m.tipo === 'esquinero' ? { a: 'Frente, lado 1', b: 'Frente, lado 2', atras_a: 'Atrás, lado 1', atras_b: 'Atrás, lado 2', ...(puntaLibre(m, 'a') ? { fin_a: 'Punta, lado 1' } : {}), ...(puntaLibre(m, 'b') ? { fin_b: 'Punta, lado 2' } : {}) } : lados;
    h = `<p class="tit">Cubierta</p><p class="sub">${esc(m.nombre)} · ${cm(cb.x1 - cb.x0)} × ${cm(cb.z1 - cb.z0)} cm</p>
      <p class="sub" style="margin-top:10px">Vuelos: cuánto sobresale del mueble${sel.cara ? ` · cara elegida: ${lados[sel.cara].toLowerCase()}` : ''}</p>
      <div class="ed-campos">${Object.entries(lados).map(([k, n]) => num(`v.${k}`, n, cb.v[k], { cls: sel.cara === k ? 'resaltado' : '' })).join('')}</div>
      <p class="sub" style="margin-top:10px">Reborde por canto (0 = sin reborde, mín. ${REBORDE_MIN} cm)</p>
      <div class="ed-campos">${Object.entries(ladosReb).map(([k, n]) => num(`reborde.${k}`, n, rebordeDe(m, k), { min: 0, step: .5, cls: sel.cara === k ? 'resaltado' : '' })).join('')}</div>
      <p class="ed-ayuda">Un faldón que cuelga bajo el canto que elijas, del mismo material de la cubierta. La medida es el alto total que se ve del canto. Toca un canto de la cubierta para resaltarlo. Por ahora solo se dibuja: no cambia el precio.</p>
      <label class="ed-check"><input type="checkbox" data-k="cubierta_sinterizada"${m.cubierta_sinterizada ? ' checked' : ''}> Cubierta de sinterizado (terciado 15 mm + pegamento + sinterizado 12 mm = ${CT_SIN} cm)</label>
      ${sinterizada(m) ? `<div class="ed-campos">${num('cubierta_regrueso', `Regrueso (mín. ${REGRUESO_MIN})`, regruesoDe(m), { min: REGRUESO_MIN, step: .5 })}</div>
      <p class="ed-ayuda">Tira frontal de sinterizado unida a 45° con la cubierta: al terciado se le descuentan 12 mm de fondo. Las puertas y cajones de arriba bajan ${arribaFrentes(m)} cm del borde del mueble para dejar 2 cm de aire bajo la tira o el reborde.</p>` : ''}
      <label class="ed-check"><input type="checkbox" data-k="cubierta_respaldo"${m.cubierta_respaldo ? ' checked' : ''}> Lleva respaldo (tira contra el muro; se ve en el 3D y va en la hoja de corte)</label>
      ${m.cubierta_respaldo ? `<div class="ed-campos">${num('cubierta_respaldo_alto', `Alto del respaldo (mín. ${RESPALDO_MIN})`, respaldoAlto(m), { min: RESPALDO_MIN, step: .5 })}</div>
      <p class="ed-ayuda">Puede cubrir un solo mueble o seguir por los muebles vecinos con respaldo; cada pieza cabe en la plancha de sinterizado de ${PLANCHA_SIN.largo} × ${PLANCHA_SIN.ancho} cm (si el tramo es más largo se parte en piezas iguales).</p>` : ''}
      ${bloqueTapaSube(m)}
      ${bloqueMaterialesCub(m)}
      <div class="ed-botones"><button data-a="barra-desayuno" class="ed-primario">Barra de desayuno (${sel.cara && sel.cara !== 'frente' ? lados[sel.cara].toLowerCase() : 'atrás'}: 60 cm)</button></div>
      <p class="ed-ayuda">En 3D cada vuelo tiene su flecha: arrástrala o tócala para escribir los cm. Al tocar un canto, la vista gira hacia ese lado. En Planta también puedes arrastrar sus bordes.</p>
      <p class="sub" style="margin-top:10px">Agregar sobre la cubierta</p>
      <div class="ed-biblio ed-plantillas">${DE_CUBIERTA.map((k) => `<button type="button" data-a="art:${k}">${ARTEFACTOS[k].nombre}</button>`).join('')}</div>
      ${artefactosDe(m).map((a) => `<button class="ed-fila-art" data-a="ver-art:${a.id}">${ARTEFACTOS[a.tipo].nombre} <small>${cm(a.ancho)} × ${cm(a.fondo)}</small></button>`).join('')}
      <div class="ed-botones"><button data-a="quitar-cubierta" class="peligro">Quitar cubierta</button></div>`;
  }
  if (sel.tipo === 'frente') { // sus características van a la izquierda; aquí queda lo del mueble
    const f = ubicar(m, sel.col, sel.fila).frente, n = nombreElemento(f);
    mostrarElemento(m, f, h + bloqueMaterial());
    h = `<p class="tit">${esc(n)}</p><p class="sub">${esc(m.nombre)}</p><p class="ed-ayuda">Medidas, material, bisagras, tapacanto y tiradores están a la izquierda, en «${esc(n)}».</p>
      <div class="ed-botones"><button data-a="ver-elemento">‹ Ver sus características</button></div>
      ${bloqueCantidadCajones(m, ubicar(m, sel.col, sel.fila))}`;
  }
  if (['cubierta', 'cuerpo', 'modulo', 'soporte'].includes(sel.tipo)) h += bloqueMaterial();
  // Con una parte elegida también se ven las medidas del mueble y todas sus piezas (dueño, 2026-11-28)
  if (m && !m.artefacto && ['frente', 'pieza', 'soporte', 'repisa', 'zocalo', 'cubierta', 'div', 'divhoja', 'tirador'].includes(sel.tipo)) h += bloqueMedidas(m) + bloqueListaPiezas(m);
  if (['frente', 'cuerpo', 'modulo', 'repisa', 'cubierta'].includes(sel.tipo) && !m.artefacto) h += bloqueLuces(m);
  // Techo y soporte también al tocar una sección, una pieza o el soporte (ej. el nicho del microondas)
  if (['modulo', 'cuerpo', 'frente', 'pieza', 'soporte', 'repisa', 'zocalo'].includes(sel.tipo) && m && !m.artefacto) h += bloqueAbrir(m);
  if (m && !m.artefacto && sel.tipo !== 'artefacto') h += bloqueAislar(m); // «Ver solo este mueble» al tocar cualquier parte
  if (m && sel.tipo !== 'artefacto' && !['modulo', 'cuerpo'].includes(sel.tipo)) h += bloqueGrupo(m); // desagrupar desde cualquier parte
  // Girar el mueble desde cualquiera de sus partes (en 3D, al tocar el mueble se elige una parte y antes no había cómo girarlo)
  if (['frente', 'pieza', 'soporte', 'repisa', 'zocalo', 'cubierta'].includes(sel.tipo) && m && !m.artefacto) {
    h += `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Girar el mueble · ${esc(m.nombre)}</p>
      <div class="ed-botones"><button data-a="girar-" title="Girar 90° a la izquierda (R)">⟲ 90°</button><button data-a="girar+" title="Girar 90° a la derecha">⟳ 90°</button></div>
      <p class="ed-ayuda">Gira el mueble completo (también con la tecla R).</p></div>`;
  }
  if (['frente', 'pieza', 'soporte', 'repisa'].includes(sel.tipo) && m && !m.artefacto) h += bloqueTechoSoportes(m);
  // Piezas quitadas del cuerpo (se pueden restaurar)
  if ((sel.tipo === 'modulo' || sel.tipo === 'cuerpo') && m.quitar?.length) {
    h += `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Piezas quitadas: ${m.quitar.map((p) => (NOMBRE_PIEZA[p] || p).toLowerCase()).join(', ')}</p><div class="ed-botones"><button data-a="restaurar-piezas">Restaurar piezas</button></div></div>`;
  }
  // En frentes, zócalo y tiradores también se muestran las medidas generales del módulo.
  if (sel.tipo === 'frente' || sel.tipo === 'zocalo' || sel.tipo === 'tirador') {
    h += `<p class="sub" style="margin-top:14px">Módulo · ${esc(m.nombre)}</p>
      <div class="ed-campos">${num('ancho', 'Ancho', m.ancho)}${num('alto', 'Alto', m.alto)}${num('profundidad', 'Profundidad', m.profundidad)}${sel.tipo === 'zocalo' ? '' : num('zocalo', 'Zócalo', m.zocalo)}</div>`;
  }
  P.innerHTML = `<div class="ed-props">${h}</div>`;
}

// Costado en partes (dueño, 2026-11-25): se divide con un corte horizontal (a una altura) o vertical (a un fondo) y se
// borran las partes que no van (ej. la caja del refrigerador apoyada en el mesón). Cada parte que queda es una pieza.
function bloquePartes(m, s) {
  const ps = partesCostado(m, s.p), bc = bordesCostado(m), i = ps ? s.parte : 0;
  const lista = ps ? ps.map((q, j) => { const r = rectParte(q, bc); return `<button data-a="parte:${j}"${j === s.parte ? ' class="ed-primario"' : ''}>Parte ${j + 1} · ${cm(r.y1 - r.y0)} alto × ${cm(r.z1 - r.z0)} fondo</button>`; }).join('') : '';
  const r = i != null && rectParte((ps || [{}])[i] || {}, bc);
  const campo = (eje, nombre, v) => `<label class="ed-campo">${nombre}<span class="u" data-u="cm"><input type="number" step=".5" data-corte="${eje}" value="${cm(v)}"></span></label>`;
  return `<div class="ed-plantilla" style="margin-top:10px"><p class="sub">${ps ? `Costado en ${ps.length} parte${ps.length > 1 ? 's' : ''}` : 'Dividir el costado'}</p>
    ${ps ? `<div class="ed-botones">${lista}</div>` : ''}
    ${r ? `<p class="ed-ayuda">${ps ? `Parte ${i + 1}: ` : ''}de ${cm(r.y0)} a ${cm(r.y1)} cm de alto (desde abajo del mueble) y de ${cm(r.z0)} a ${cm(r.z1)} cm de fondo (desde atrás).</p>
    <div class="ed-campos">${campo('y', 'Corte horizontal a (alto)', (r.y0 + r.y1) / 2)}${campo('z', 'Corte vertical a (fondo)', (r.z0 + r.z1) / 2)}</div>
    <div class="ed-botones"><button data-a="cortar:y">Cortar horizontal</button><button data-a="cortar:z">Cortar vertical</button>${ps ? '<button data-a="borrar-parte" class="peligro">Borrar esta parte (Supr)</button>' : ''}</div>`
    : '<p class="ed-ayuda">Elige una parte (aquí o tocándola en 3D) para cortarla o borrarla.</p>'}
    <div class="ed-botones">${ps ? '<button data-a="unir-costado">Volver a una pieza</button>' : ''}<button data-a="quitar-pieza" class="peligro">Quitar el costado completo</button></div>
    <p class="ed-ayuda">Corta el costado y borra lo que no va (ej. la parte de abajo, donde se apoya en el mesón). Las medidas son desde abajo del mueble y desde atrás. Cada parte que queda se pide a Imperial como pieza aparte.</p></div>`;
}
function cortarCostado(eje) {
  const m = modulo(sel.m), s = { ...sel }; if (!m) return;
  const v = parseFloat($('#props [data-corte="' + eje + '"]')?.value);
  const ps = partesCostado(m, s.p) || [{ y0: null, y1: null, z0: null, z1: null }], i = s.parte ?? 0, q = ps[i];
  if (!q) return;
  const r = rectParte(q, bordesCostado(m)), a = r[`${eje}0`], b = r[`${eje}1`];
  if (!(isFinite(v) && v > a + 1 && v < b - 1)) { aviso(`El corte tiene que quedar dentro de la parte: entre ${cm(a + 1)} y ${cm(b - 1)} cm.`); return; }
  const n = Math.round(v * 10) / 10;
  cambiar(() => { m.partes = { ...(m.partes || {}), [s.p]: [...ps.slice(0, i), { ...q, [`${eje}1`]: n }, { ...q, [`${eje}0`]: n }, ...ps.slice(i + 1)] }; });
  sel = { ...s, parte: i }; render();
  aviso(eje === 'y' ? `Costado cortado a ${cm(n)} cm de alto: elige la parte que no va y bórrala (Supr).` : `Costado cortado a ${cm(n)} cm de fondo: elige la parte que no va y bórrala (Supr).`);
}
function borrarParte() {
  const m = modulo(sel.m), s = { ...sel }, ps = m && partesCostado(m, s.p); if (!ps || s.parte == null || !ps[s.parte]) return;
  cambiar(() => {
    const resto = ps.filter((_, j) => j !== s.parte);
    if (resto.length) m.partes = { ...m.partes, [s.p]: resto };
    else { delete m.partes[s.p]; m.quitar = [...new Set([...(m.quitar || []), s.p])]; } // sin partes = sin costado
    if (m.partes && !Object.keys(m.partes).length) delete m.partes;
  });
  sel = partesCostado(m, s.p) ? { tipo: 'pieza', m: m.id, p: s.p, parte: null } : { tipo: 'modulo', m: m.id };
  render(); aviso('Parte del costado borrada (Ctrl+Z la trae de vuelta).');
}
// Mueble seleccionado en 3D (dueño, 2026-11-25), como en el portal: los demás quedan semitransparentes (se siguen
// pudiendo tocar) y, con el mueble ya seleccionado, un clic en una puerta o un cajón lo abre o lo cierra para llegar a
// las repisas y divisiones de adentro. El esquinero se abre en su vista 3/4 por dentro.
let abiertosEd = { id: null, claves: [], activo: false };
function focoEditor() {
  if (vista !== '3d' || v34 || !sel?.m || sel.tipo === 'multi' || sel.tipo === 'artefacto') return null;
  const m = modulo(sel.m); return m && !m.artefacto ? m.id : null;
}
const gruposAbre = (pref) => [...st.rig.querySelectorAll('[data-esq-anim]')].filter((g) => (!g.dataset.esqMod || g.dataset.esqMod === abiertosEd.id) && (pref === '*' || g.dataset.esqAnim === pref || g.dataset.esqAnim.startsWith(pref + '|')));
// qué parte de un esquinero mueve cada una de sus hojas
function claveHojaEsq(m, i) {
  const cu = cuerpoDe(m).m, g = geoEsquinero(cu), f = frentesEsquinero(cu, g)[i]; if (!f || g.sol === '4') return null;
  return g.sol === '1' ? 'giro' : g.sol === '2c' ? 'pl' : f.clase === 'cajon' ? `c${f.cajon}` : f.lado === 'A' ? 'pA' : 'pB';
}
// Un toque en una puerta o cajón del esquinero ya elegido lo abre o lo cierra, como en un basal (dueño, 2026-11-29)
function abrirEsqConToque(cara, nuevo) {
  const [id, tipo] = (cara?.dataset.ref || '').split('|'), m = modulo(id);
  if (!m || m.tipo !== 'esquinero' || id !== focoEditor() || herr !== 'sel') return false;
  const movil = tipo === 'esq34' ? cara.closest('[data-esq-anim]')?.dataset.esqAnim : null;
  const key = movil || (tipo === 'esq' && nuevo?.tipo === 'esq' ? claveHojaEsq(m, nuevo.hoja) : null); if (!key) return false;
  if (nuevo?.tipo === 'esq') sel = nuevo;
  if (abiertoEd(key)) cerrarEd(key); else abrirEd(key);
  return true;
}
// Esquina con cajones escondidos: los movimientos tienen orden (puerta → jaula → base → cajones) y al guardar, el inverso
function partesRincon(m, r) {
  const k = `${m.id}|rinc|${r.col}|`, n = Array.from({ length: r.n }, (_, i) => i);
  return { puerta: `${m.id}|f|${r.puerta}|0`, jaula: r.modo === 'repisas' ? '' : `${k}jaula`, carro: r.modo === 'repisas' ? '' : `${k}carro`, e: n.map((i) => `${k}e${i}`), m: n.map((i) => `${k}m${i}`),
    tapadas: celdas(m).filter((c) => (r.s > 0 ? c.col > r.puerta : c.col < r.puerta)).map((c) => `${m.id}|f|${c.col}|${c.fila}`) }; // la puerta abierta queda sobre estas
}
function mover(g, abrir, base = 0) { g.style.transitionDelay = `${base + (+(abrir ? g.dataset.esperaAbre : g.dataset.esperaCierra) || 0)}s`; g.style.transform = abrir ? g.dataset.abierto : g.dataset.cerrado; }
function secuenciaAbrir(pasos) { // pasos = grupos de claves; cada paso parte cuando termina el anterior
  const nuevos = pasos.map((p) => p.filter((k) => k && !abiertoEd(k))).filter((p) => p.length); if (!nuevos.length) return;
  abiertosEd.activo = true; render(); abiertosEd.claves = [...abiertosEd.claves, ...nuevos.flat()];
  requestAnimationFrame(() => requestAnimationFrame(() => {
    let t = 0;
    for (const p of nuevos) { const gs = p.flatMap(gruposAbre); gs.forEach((g) => mover(g, true, t)); t += Math.max(0, ...gs.map((g) => (+g.dataset.esperaAbre || 0) + (parseFloat(g.style.transitionDuration) || .9))); }
  }));
}
function secuenciaCerrar(pasos) {
  const quitar = pasos.map((p) => p.filter((k) => k && abiertoEd(k))).filter((p) => p.length); if (!quitar.length) return;
  const fuera = quitar.flat();
  if (abiertosEd.claves.includes('*')) abiertosEd.claves = [...new Set(gruposAbre('*').map((g) => g.dataset.esqAnim))];
  abiertosEd.claves = abiertosEd.claves.filter((k) => !fuera.some((f) => k === f || k.startsWith(`${f}|`)));
  let t = 0;
  for (const p of quitar) { const gs = p.flatMap(gruposAbre); gs.forEach((g) => mover(g, false, t)); t += Math.max(0, ...gs.map((g) => (+g.dataset.esperaCierra || 0) + (parseFloat(g.style.transitionDuration) || .9))); }
  props(); clearTimeout(cerrarEd.t);
  cerrarEd.t = setTimeout(() => { abiertosEd.activo = abiertosEd.claves.length > 0; render(); }, t * 1000);
}
const cerrarRincon = (p, conPuerta) => secuenciaCerrar([p.e, [p.carro], p.m, [p.jaula], ...(conPuerta ? [[p.puerta]] : [])]);
function cerrarTodoEd() { // con rincón, se guarda en orden
  const m = modulo(sel?.m), r = m && rincones(m).find((k) => !k.error); if (!r) { cerrarEd('*'); return; }
  const p = partesRincon(m, r), resto = celdas(m).map((c) => `${m.id}|f|${c.col}|${c.fila}`).filter((k) => k !== p.puerta);
  secuenciaCerrar(r.modo === 'repisas' ? [p.e, p.m, [p.puerta, ...resto]] : [p.e, [p.carro], p.m, [p.jaula], [p.puerta, ...resto]]);
}
// Un toque en una parte del rincón (o en la puerta, o en lo que queda tapado por ella)
function abrirRinconConToque(cara, nuevo) {
  const m = modulo(nuevo?.m); if (!m || m.id !== focoEditor() || herr !== 'sel') return false;
  const key = cara?.closest('[data-esq-anim]')?.dataset.esqAnim || '';
  for (const r of rincones(m).filter((q) => !q.error)) {
    const p = partesRincon(m, r), frente = nuevo.tipo === 'frente' ? `${m.id}|f|${nuevo.col}|${nuevo.fila}` : '';
    if (!key.startsWith(`${m.id}|rinc|${r.col}|`)) {
      if (frente === p.puerta && abiertoEd(p.puerta)) { sel = nuevo; if (r.modo === 'repisas') secuenciaCerrar([p.e, p.m, [p.puerta]]); else cerrarRincon(p, true); return true; }
      if (r.modo === 'repisas' && frente === p.puerta) { secuenciaCerrar([p.tapadas]); secuenciaAbrir([[p.puerta]]); return true; }
      if (r.modo === 'repisas' && frente === `${m.id}|f|${r.col}|0` && abiertoEd(p.puerta)) { if (p.e.every(abiertoEd)) secuenciaCerrar([p.e]); else secuenciaAbrir([p.m, p.e]); return true; } // la de la esquina espera a que salga la principal
      if (frente === `${m.id}|f|${r.col}|0` && abiertoEd(p.jaula)) { if (abiertoEd(p.carro)) secuenciaCerrar([p.e, [p.carro]]); else secuenciaAbrir([[p.carro]]); return true; } // la base, escondida tras la placa, se pide tocándola
      if (p.tapadas.includes(frente) && abiertoEd(p.puerta) && !abiertoEd(frente)) { aviso('Ese frente queda detrás de la puerta del rincón abierta: ciérrala primero.'); return true; }
      continue;
    }
    if (r.modo === 'repisas') {
      const iE = p.e.indexOf(key), iM = p.m.indexOf(key);
      if (iE >= 0 || iM >= 0) {
        if (!abiertoEd(p.puerta)) return true;
        if (iE >= 0) { // la de la esquina no se abre si la principal de su nivel no salió
          if (abiertoEd(key)) cerrarEd(key); else if (abiertoEd(p.m[iE])) abrirEd(key); else { aviso('Primero saca la repisa principal de este nivel: la de la esquina pasa por su lugar.'); }
        } else if (abiertoEd(key)) secuenciaCerrar([[p.e[iM]], [key]]); // la principal no se guarda con la de la esquina afuera
        else abrirEd(key);
        return true;
      }
      return true;
    }
    if (p.e.includes(key) && abiertoEd(p.carro)) { if (abiertoEd(key)) cerrarEd(key); else abrirEd(key); }
    else if (key === p.carro || p.e.includes(key)) { if (abiertoEd(p.carro)) secuenciaCerrar([p.e, [p.carro]]); else secuenciaAbrir([[p.puerta], [p.jaula], [p.carro]]); }
    else if (p.m.includes(key) && abiertoEd(p.jaula)) { if (abiertoEd(key)) cerrarEd(key); else abrirEd(key); }
    else if (abiertoEd(p.jaula)) secuenciaCerrar([p.e, [p.carro], p.m, [p.jaula]]);
    else secuenciaAbrir([[p.puerta], [p.jaula]]);
    return true;
  }
  return false;
}
// Botones del rincón
function alternarRincon(m, soloJaula) {
  const r = m && rincones(m).find((k) => !k.error); if (!r || m.id !== focoEditor()) return;
  const p = partesRincon(m, r), rp = r.modo === 'repisas', pasos = rp ? (soloJaula ? [[p.puerta], p.m] : [[p.puerta], p.m, p.e]) : soloJaula ? [[p.puerta], [p.jaula]] : [[p.puerta], [p.jaula], [p.carro], p.e];
  if (pasos.flat().every(abiertoEd)) { if (rp) { secuenciaCerrar(soloJaula ? [p.m] : [p.e, p.m]); return; } if (soloJaula) secuenciaCerrar([p.e, [p.carro], p.m, [p.jaula]]); else secuenciaCerrar([p.e, [p.carro]]); return; }
  secuenciaCerrar([p.tapadas]); secuenciaAbrir(pasos);
}
function abrirTodoEd() {
  const m = modulo(sel?.m), r = m && rincones(m).find((k) => !k.error); if (!r) { abrirEd('*'); return; }
  const p = partesRincon(m, r), otros = celdas(m).filter((c) => c.col !== r.puerta).map((c) => `${m.id}|f|${c.col}|${c.fila}`).filter((k) => !p.tapadas.includes(k));
  secuenciaCerrar([p.tapadas]); secuenciaAbrir(r.modo === 'repisas' ? [[p.puerta, ...otros], p.m, p.e] : [[p.puerta, ...otros], [p.jaula], [p.carro], [...p.e, ...p.m]]);
}
const abiertoEd = (key) => abiertosEd.claves.some((k) => k === '*' || k === key || key.startsWith(k + '|'));
function abrirEd(key) { // dibuja las puertas como hojas que giran (cerradas) y las abre con su animación
  abiertosEd.activo = true; render();
  abiertosEd.claves = key === '*' ? ['*'] : [...abiertosEd.claves, key];
  requestAnimationFrame(() => requestAnimationFrame(() => gruposAbre(key).forEach((g) => mover(g, true))));
}
function cerrarEd(key) {
  if (key === '*') abiertosEd.claves = [];
  else if (abiertosEd.claves.includes('*')) { // estaba todo abierto: quedan abiertas las demás
    const todas = [...new Set(gruposAbre('*').map((g) => g.dataset.esqAnim))];
    abiertosEd.claves = todas.filter((k) => !(k === key || k.startsWith(key + '|')));
  } else abiertosEd.claves = abiertosEd.claves.filter((k) => !(k === key || k.startsWith(key + '|')));
  const gs = gruposAbre(key); gs.forEach((g) => mover(g, false));
  props(); clearTimeout(cerrarEd.t);
  cerrarEd.t = setTimeout(() => { abiertosEd.activo = abiertosEd.claves.length > 0; render(); }, gs.length ? 900 : 0);
}
function alternarFrenteEd(s) {
  const key = `${s.m}|f|${s.col}|${s.fila}`;
  if (abiertoEd(key)) cerrarEd(key); else abrirEd(key);
}
function bloqueAbrir(m) {
  if (vista !== '3d' || v34 || (m.tipo === 'esquinero' && !geoEsquinero(m).sol)) return '';
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Puertas y cajones</p>
    <div class="ed-botones"><button data-a="abrir-todo">Abrir todo</button><button data-a="cerrar-todo">Cerrar todo</button></div>
    ${rincones(m).some((r) => !r.error && r.modo === 'repisas') ? '<div class="ed-botones"><button data-a="rinc-jaula">Repisas de la puerta</button><button data-a="rinc-escondidos">Repisas de la placa</button></div>' : rincones(m).some((r) => !r.error) ? `<div class="ed-botones"><button data-a="rinc-jaula">${rincones(m).some((r) => r.modo === 'lateral') ? 'Carro de adelante' : 'Sacar / guardar la jaula'}</button><button data-a="rinc-escondidos">${rincones(m).some((r) => r.modo === 'lateral') ? 'Carro de atrás y cajones' : 'Cajones escondidos'}</button></div>` : ''}
    <p class="ed-ayuda">Con el mueble seleccionado, toca una puerta o un cajón para abrirlo o cerrarlo, como en el portal del cliente: así llegas a las repisas y divisiones de adentro.</p></div>`;
}

// Mueble agrupado (dueño, 2026-11-28): sacar solo este o separar todo, al tocar cualquier parte (también el esquinero)
function bloqueGrupo(m) {
  if (!m?.grupo) return '';
  const g = grupoDe(m), sec = !!m.anexo, e = m.tipo === 'esquinero';
  const esq = sec ? m.anexo.esq : e ? m.id : null;
  if (sec && g.every((x) => x.id === esq || x.anexo?.esq === esq)) return ''; // sección de un esquinero sin más muebles: es parte de él
  const otros = g.filter((x) => x.id !== esq && x.anexo?.esq !== esq && x.id !== m.id).length; // muebles que quedarían en el grupo
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Parte de un mueble agrupado · ${g.length} piezas</p>
    <label class="ed-campo">Nombre del mueble<input type="text" data-k="grupo_nombre" value="${esc(m.grupo_nombre || 'Mueble en L')}"></label>
    <div class="ed-botones"><button data-a="sel-grupo">Seleccionar el mueble completo</button>${otros > 1 && !sec ? `<button data-a="sacar-grupo">Sacar ${e ? 'el esquinero' : 'este mueble'} del grupo</button>` : ''}<button data-a="desagrupar-mueble">Separar todo</button></div>
    <p class="ed-ayuda">Agrupados se mueven y giran juntos. ${otros > 1 && !sec ? `<b>Sacar del grupo</b> suelta solo ${e ? 'el esquinero (con sus secciones)' : 'este mueble'}; ` : ''}<b>Separar todo</b> deja cada mueble libre para moverlo aparte.${sec ? ' Esta sección es parte del esquinero: se mueve con él.' : ''} Ctrl+Z lo deshace.</p></div>`;
}

// Ver solo este mueble, desde sus 4 lados (dueño, 2026-11-25)
function bloqueAislar(m) {
  if (v34 || vista === 'inferior') return '';
  if (vista === 'planta' && !(aislado && grupoAislado().some((x) => x.id === m.id))) return `<div class="ed-plantilla" style="margin-top:12px"><div class="ed-botones"><button data-a="aislar">Ver solo este mueble</button></div><p class="ed-ayuda">En Planta, solo este mueble con sus medidas.</p></div>`;
  const conG = grupoConOtros(m);
  if (!aislado || !grupoAislado().some((x) => x.id === m.id)) return `<div class="ed-plantilla" style="margin-top:12px"><div class="ed-botones"><button data-a="aislar">Ver solo este mueble</button>${conG ? '<button data-a="aislar-grupo">Ver solo este grupo</button>' : ''}</div>
    <p class="ed-ayuda">Oculta lo demás para trabajar este mueble${conG ? ' (o todo su grupo)' : ''}: en 3D lo ves de frente, atrás y de cada lado, y lo divides y le cambias puertas, cajones y repisas; en el plano (Frente), con cotas.</p></div>`;
  return `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">${aisladoG ? `Solo el grupo · ${esc(m.grupo_nombre || 'Mueble en L')}` : 'Solo este mueble'}</p>
    ${conG ? `<div class="ed-botones"><button data-a="aislar"${aisladoG ? '' : ' class="ed-primario"'}>Solo este mueble</button><button data-a="aislar-grupo"${aisladoG ? ' class="ed-primario"' : ''}>Solo este grupo</button></div>` : ''}
    ${vista === '3d' ? '<div class="ed-botones"><button data-a="lado:frente">Frente</button><button data-a="lado:atras">Atrás</button><button data-a="lado:izq">Izquierda</button><button data-a="lado:der">Derecha</button></div>' : ''}
    <div class="ed-botones">${vista !== 'frente' ? '<button data-a="aislar-plano" class="ed-primario">Editar en Frente</button>' : ''}${vista !== '3d' ? '<button data-a="aislar-3d">Verlo en 3D</button>' : ''}${vista !== 'planta' ? '<button data-a="aislar-planta">Medir en Planta</button>' : ''}<button data-a="aislar-salir">Volver al proyecto (Esc)</button></div>
    <p class="ed-ayuda">${vista === 'planta' ? 'Planta solo para medir: ancho de cada columna, fondo sin y con puertas, cubierta, bolsillos y hacia dónde abren las puertas. Con la Huincha tomas otras medidas, con «Dividir |» dibujas divisiones rectas y desde el panel de sets sueltas soluciones sobre el mueble.' : vista === '3d' ? 'Aquí mismo: Dividir | o Dividir — de la barra y clic en una puerta o cajón lo parte donde tocas (imán a la mitad); toca una sección para cambiarla a puerta, cajón o abierta, y una división + Supr para quitarla. En el plano (Frente) además hay cotas y se arrastran las divisiones.' : 'Usa Dividir | y Dividir — de la barra, arrastra las divisiones o escribe las cotas.'}${aisladoG && vista === 'frente' ? ' En el plano se ve el mueble elegido del grupo; toca otro en 3D para editarlo.' : ''}${m.tipo === 'esquinero' || m.anexo ? ' Las secciones de los lados del esquinero se eligen en su panel y se editan una a una.' : ''}</p></div>`;
}
function verLado(m, lado) { // gira la cámara para mirar esa cara del mueble (por el camino corto)
  const r = +m.rotacion || 0, obj = { frente: -r, atras: 180 - r, izq: 90 - r, der: -90 - r }[lado];
  const [, ry] = st.angles, d = ((((obj - ry) % 360) + 540) % 360) - 180;
  st.view(-12, ry + d);
}
// Deja a la vista solo ese mueble (botón del panel y «Solo mueble» de la barra de vistas)
function aislarMueble(m) {
  aisladoG = false; aislado = m.id;
  if (vista === 'planta') { pan2d.planta = [0, 0]; zoom = 1; render(); encuadrar(true); dibujarPlano(); aviso(`Solo «${m.nombre}» en Planta: mide, dibuja divisiones rectas («Dividir |») y suelta soluciones desde el panel de sets. Esc vuelve al proyecto.`); return; }
  if (vista === 'frente') { pan2d.frente = [0, 0]; zoom = 1; render(); encuadrar(true); dibujarPlano(); aviso(`Solo «${m.nombre}» en el plano: divídelo y agrégale puertas, cajones o repisas. Esc vuelve al proyecto.`); return; }
  render(); encuadrar(true); verLado(m, 'frente'); aviso(`Solo «${m.nombre}»: míralo desde sus 4 lados; Dividir | o Dividir — y clic en una puerta o cajón lo parte aquí mismo. Esc vuelve al proyecto.`); return;
}
function salirAislado() { aislado = null; aisladoG = false; if (herr.startsWith('div')) setHerr('sel'); render(); encuadrar(true); dibujarPlano(); estadoEl.textContent = ayuda(); }

// Lo que pasó con el basal que ocupaba ese lado (vecinos.js)
function textoAbsorbido(a) {
  const w = a?._libre;
  if (w == null) return 'todo el basal (puerta lateral)';
  return `«${esc(a.nombre || 'basal')}» fuera${w > .05 ? `, ${cm(w)} cm libres en el muro` : w < -.05 ? `, el lado se pasa ${cm(-w)} cm del muro` : ' (puerta lateral)'}`;
}
// Panel del módulo esquinero: solución de esquina, medidas de cada lado y cajones
function panelEsquinero(m) {
  const g = geoEsquinero(m), S = SOLUCIONES[g.sol], sug = medidasSugeridas(m);
  const bot = (k, n) => `<button data-a="esq-sol:${k}"${g.sol === k ? ' class="ed-primario"' : ''}>${n}</button>`;
  return `<div class="ed-props"><p class="tit">${esc(m.nombre)}</p><p class="sub">${g.aereo ? 'Esquinero aéreo' : 'Módulo esquinero'} · ${S ? esc(S.nombre) : 'sin solución elegida'}</p>
    <p class="sub" style="margin-top:10px">Solución de esquina</p>
    <div class="ed-botones">${(g.aereo ? ORDEN_AEREO : ORDEN_SOLUCIONES).map((k) => bot(k, `${k} · ${SOLUCIONES[k].nombre}`)).join('')}${bot('', 'Sin elegir')}</div>
    ${g.aereo ? '<p class="ed-ayuda">Aéreo: lleva base y techo (en L, calado en el taller), sin zócalo ni cubierta, 3 soportes de 10 cm (adelante arriba en melamina; atrás arriba y abajo en pino, para anclar al muro) y puertas 1 cm bajo el alto total. Solo 2a o 2b.</p>' : ''}
    <p class="ed-ayuda">${S ? esc(S.ayuda) : 'Mientras no se elija, se ve un «?» rojo en el rincón y el cliente ve «precio por confirmar».'}</p>
    ${bloqueHojaLarga(m)}${bloqueTapas(m)}
    <div class="ed-campos">
      <label class="ed-campo ancho2">Nombre<input type="text" data-k="nombre" value="${esc(m.nombre)}"></label>
      ${num('ancho', 'Largo lado 1 (muro de atrás)', m.ancho)}${num('profundidad', 'Largo lado 2 (muro del costado)', m.profundidad)}
      ${num('fondo_a', 'Fondo del lado 1', g.fa)}${num('fondo_b', 'Fondo del lado 2', g.fb)}
      ${num('alto', 'Alto', m.alto)}${g.aereo ? num('elevacion', 'Altura desde el piso', m.elevacion) : num('zocalo', 'Zócalo', m.zocalo)}
      ${opciones('trasera_a', 'Trasera del lado 1', g.melA ? 'melamina' : '', { '': 'Cholguán 3 mm', melamina: 'Melamina 15 mm' })}${opciones('trasera_b', 'Trasera del lado 2', g.melB ? 'melamina' : '', { '': 'Cholguán 3 mm', melamina: 'Melamina 15 mm' })}
      ${opciones('esquina', 'Rincón del muro', m.esquina === 'izq' ? 'izq' : 'der', { der: 'A la derecha', izq: 'A la izquierda' }, 'ancho2')}
      ${!g.aereo && +m.zocalo > 0 ? (() => { const zx = extremosZocaloEsq(g, m); return `<p class="ed-ayuda ancho2" style="margin:6px 0 0"><b>Zócalo</b> (pino; retiros desde la cara de cada pieza)</p>
        ${num('zocalo_retiro', 'Retiro del frente', m.zocalo_retiro ?? 5)}${num('zocalo_ext_a', 'Retiro extremo lado 1', zx.ra)}${num('zocalo_ext_b', 'Retiro extremo lado 2', zx.rb)}
        <p class="ed-ayuda ancho2" style="margin:0">Extremo = la punta de cada lado (junto al lateral). 2 cm por defecto; 0 lo deja a ras, por ejemplo en la punta de una península.</p>
        <div class="ancho2">${bloqueCarasZocalo(m)}</div>`; })() : ''}
      ${(() => { const he = hojasEditables(cuerpoDe(m).m); if (!he) return ''; if (he.iguales) return num('esq_hoja_a', 'Hojas de la puerta en L (iguales)', cm(Math.max(he.a, he.b)).replace(',', '.')) + num('esq_diametro', 'Diámetro de las bandejas', cm(2 * bandejaGiratoria(g).r).replace(',', '.')); const t = g.sol === '3' ? 'Puerta lateral' : 'Hoja'; return (he.union === 'a' || he.armado?.a ? '' : num('esq_hoja_a', `${t} del lado 1`, cm(he.a).replace(',', '.'))) + (he.union === 'b' || he.armado?.b ? '' : num('esq_hoja_b', `${t} del lado 2`, cm(he.b).replace(',', '.'))); })()}
      ${g.sol === '1' ? num('soporte_alto', 'Alto de la barra delantera', g.sop) : ''}
      ${g.sol === '2c' ? opciones('bisagra_en', 'La puerta se abre desde', m.bisagra_en === 'b' ? 'b' : '', { '': 'Lado 1 (muro de atrás)', b: 'Lado 2 (muro del costado)' }, 'ancho2') + num('bis_mueble', 'Bisagras 165° al mueble', m.bis_mueble ?? 2, { u: 'un', step: 1 }) + num('bis_hojas', 'Bisagras entre hojas', m.bis_hojas ?? 2, { u: 'un', step: 1 }) : ''}
      ${g.sol === '2a' || g.sol === '2c' ? `<div class="ed-repisas ancho2"><span>Repisas en L</span><button data-a="esq-rep-" title="Quitar una repisa">−</button><b>${repisasL(m)}</b><button data-a="esq-rep+" title="Agregar una repisa">+</button></div>` : ''}
      ${S?.niveles ? opciones('niveles', 'Cajones por lado', String(g.niveles), { 2: '2 cajones', 3: '3 cajones' }, 'ancho2') : ''}
      ${S?.frenteCajon ? num('frente_cajon', 'Frente del cajón (por lado)', g.ld) : ''}
      ${g.sol === '3' ? opciones('hojas_lateral', 'Hojas de la puerta lateral', String(m.hojas_lateral || 'auto'), { auto: 'Automático (2 sobre 60 cm)', 1: '1 hoja', 2: '2 hojas' }, 'ancho2') : ''}
      ${g.sol === '3' ? `<div class="ed-repisas ancho2"><span>Repisas del trapecio (cada lado)</span><button data-a="esq-trap-" title="Quitar una repisa">−</button><b>${repisasTrap(m)}</b><button data-a="esq-trap+" title="Agregar una repisa">+</button></div>` : ''}
      ${bloqueBrazos(m)}
      ${g.sol && !g.aereo ? `<div class="ancho2"><p class="ed-ayuda" style="margin:6px 0 4px"><b>Secciones después de ${g.sol === '3' ? 'la puerta lateral' : 'la hoja'}</b> (se editan como un basal: puertas, cajones, divisiones, repisas${g.sol === '3' ? '' : '; el lado se alarga lo que mide la sección'})</p><div class="ed-botones">${['a', 'b'].filter((l) => m.union?.lado !== l && !m[`brazo_${l}`]).map((l) => (g[`an${l}`] ? `<button data-a="esq-sec-ver:${l}">Editar la sección del lado ${l === 'a' ? 1 : 2} (${cm(g[`an${l}`])} cm)</button>` : `<button data-a="esq-sec:${l}">+ Sección en el lado ${l === 'a' ? 1 : 2}</button>`)).join('')}</div><p class="ed-ayuda">Para quitarla, elígela y bórrala: ${g.sol === '3' ? 'la puerta lateral vuelve a ocupar ese espacio' : 'el lado se acorta y el basal de al lado crece'}. Su ancho se cambia en su panel.</p></div>` : ''}
      ${bloqueUnion(m)}
      ${num('x', 'Posición X', m.x, { min: -9999 })}${num('z', 'Posición Z (fondo)', m.z, { min: -9999 })}
      ${num('rotacion', 'Giro en planta', m.rotacion, { u: '°', step: 90, min: -360 })}
    </div>
    ${bloqueListaPiezas(m)}
    ${g.aereo ? '' : `<label class="ed-check"><input type="checkbox" data-k="cubierta"${m.cubierta ? ' checked' : ''}> Lleva cubierta (en L)</label>`}
    ${g.aereo || !m.cubierta ? '' : (() => { const u = vuelosEsquinero(m); return `<p class="ed-ayuda" style="margin:8px 0 4px"><b>Cuánto sale la cubierta del mueble</b> (también con las flechas, tocando la cubierta)</p><div class="ed-campos">${num('vuelo_a', 'Frente, lado 1', u.a)}${num('vuelo_b', 'Frente, lado 2', u.b)}${num('vuelo_atras_a', 'Atrás, lado 1', u.atrasA)}${num('vuelo_atras_b', 'Atrás, lado 2', u.atrasB)}${puntaLibre(m, 'a') ? num('vuelo_fin_a', 'Punta, lado 1', u.finA) : ''}${puntaLibre(m, 'b') ? num('vuelo_fin_b', 'Punta, lado 2', u.finB) : ''}</div>`; })()}
    ${!m.cubierta ? '' : `<p class="ed-ayuda" style="margin:8px 0 4px"><b>Reborde por canto</b> (0 = sin reborde, mín. ${REBORDE_MIN} cm; faldón bajo el canto, solo dibujo)</p><div class="ed-campos">${Object.entries({ a: 'Frente, lado 1', b: 'Frente, lado 2', atras_a: 'Atrás, lado 1', atras_b: 'Atrás, lado 2', ...(puntaLibre(m, 'a') ? { fin_a: 'Punta, lado 1' } : {}), ...(puntaLibre(m, 'b') ? { fin_b: 'Punta, lado 2' } : {}) }).map(([k, n]) => num(`reborde.${k}`, n, rebordeDe(m, k), { min: 0, step: .5 })).join('')}</div>`}
    ${g.aereo || !m.cubierta ? '' : `<p class="ed-ayuda" style="margin:8px 0 4px"><b>Unión de la cubierta en el rincón</b></p><div class="ed-botones"><button data-a="union-cub:90"${modelo.union_cubierta !== '45' ? ' class="ed-primario"' : ''}>90° (recta estándar)</button><button data-a="union-cub:45"${modelo.union_cubierta === '45' ? ' class="ed-primario"' : ''}>45° (ingletada)</button></div>
    <p class="ed-ayuda">Vale para todo el proyecto y el cliente la puede cambiar en su portal (pestaña Cubierta). La 45° cuesta más (mecanizado y desperdicio en diagonal); si el material de la cubierta no la permite, se cobra en 90°. Cada brazo es una sola tira hasta donde terminan los muebles de ese muro.</p>`}
    ${g.aereo || !m.cubierta ? '' : `<label class="ed-check"><input type="checkbox" data-k="cubierta_sinterizada"${m.cubierta_sinterizada ? ' checked' : ''}> Cubierta de sinterizado (terciado 15 mm + pegamento + sinterizado 12 mm = ${CT_SIN} cm)</label>
    ${sinterizada(m) ? `<div class="ed-campos">${num('cubierta_regrueso', `Regrueso (mín. ${REGRUESO_MIN})`, regruesoDe(m), { min: REGRUESO_MIN, step: .5 })}</div><p class="ed-ayuda">Tira frontal de sinterizado unida a 45° con la cubierta, en los frentes de la L: al terciado se le descuentan 12 mm de fondo. Las puertas y cajones de arriba bajan ${arribaFrentes(m)} cm del borde del mueble para dejar 2 cm de aire bajo la tira o el reborde.</p>` : ''}`}
    ${g.aereo || !m.cubierta ? '' : `<label class="ed-check"><input type="checkbox" data-k="cubierta_respaldo"${m.cubierta_respaldo ? ' checked' : ''}> Lleva respaldo (tira contra cada muro de la L; se ve en el 3D y va en la hoja de corte)</label>
    ${m.cubierta_respaldo ? `<div class="ed-botones"><label class="ed-check"><input type="checkbox" data-k="resp_lado.a"${m.cubierta_respaldo_sin?.a ? '' : ' checked'}> Tira del lado 1</label><label class="ed-check"><input type="checkbox" data-k="resp_lado.b"${m.cubierta_respaldo_sin?.b ? '' : ' checked'}> Tira del lado 2</label></div>` : ''}
    ${m.cubierta_respaldo ? `<div class="ed-campos">${num('cubierta_respaldo_alto', `Alto del respaldo (mín. ${RESPALDO_MIN})`, respaldoAlto(m), { min: RESPALDO_MIN, step: .5 })}</div><p class="ed-ayuda">Si el muro sigue con otro mueble que también lleva respaldo, van en una sola tira.</p>` : ''}`}
    ${bloqueAbrir(m)}
    ${g.sol ? (v34?.id === m.id
      ? `<div class="ed-plantilla" style="margin-top:12px"><p class="sub">Vista 3/4 · abrir y cerrar</p><div class="ed-botones">${partesInterior(m, g).map((p) => `<button data-a="esq34:${p.key}"${v34.abiertos.includes(p.key) ? ' class="ed-primario"' : ''}>${esc(p.nombre)}</button>`).join('')}</div>
        <div class="ed-botones"><button data-a="esq34-salir">Salir de la vista 3/4</button></div><p class="ed-ayuda">También con un clic sobre el cajón o la puerta. Arrastra para girarla un poco (hasta 35° a cada lado); Esc sale.</p></div>`
      : '<div class="ed-botones"><button data-a="esq34-entrar" class="ed-primario">Ver por dentro (vista 3/4)</button></div>') : ''}
    <div class="ed-botones"><button data-a="esq-sugerido">Medidas sugeridas (${sug.ancho} × ${sug.profundidad})</button><button data-a="girar-" title="Girar 90° a la izquierda (R)">⟲ 90°</button><button data-a="girar+" title="Girar 90° a la derecha">⟳ 90°</button><button data-a="borrar-modulo" class="peligro">Eliminar</button></div>
    ${S && !['1', '3'].includes(g.sol) || g.sol === '1' ? `<p class="ed-ayuda">Línea de aire en el rincón entre las dos hojas: ${cm(luzRincon(g) * 10)} mm (mínimo 3 mm; crece si el ancho de la hoja no la deja girar).</p>` : ''}
    ${g.sol === '1' ? '<p class="ed-ayuda">La puerta pasa bajo la barra delantera (7 cm por defecto) y sobre la base, con 3 mm de aire arriba, abajo y a los lados: si cambias la barra, la puerta se ajusta sola.</p>' : ''}
    ${g.sol === '1' ? (() => { const b = bandejaGiratoria(g), hz = holgurasBandeja(g, b); return `<p class="ed-ayuda">Bandejas: Ø ${cm(2 * b.r)} cm (se piden cuadradas de ${cm(2 * b.r)} × ${cm(2 * b.r)}). Cada hoja mide el radio más 3 cm desde donde se juntan. De su borde a los costados: ${cm(hz.latA)} y ${cm(hz.latB)} cm; a las traseras: ${cm(hz.trasA)} y ${cm(hz.trasB)} cm. Las puertas mandan: al cambiar el diámetro o la hoja, cambian las 2 hojas, el esquinero y el basal de al lado. En Planta, toca la bandeja para ver sus cotas.${(() => { const he = hojasEditables(cuerpoDe(m).m); return he && Math.abs(he.a - he.b) > .5 ? ` Ojo: las 2 hojas deben ser iguales (hoy ${cm(he.a)} y ${cm(he.b)}); escribe la hoja para igualarlas.` : ''; })()}</p>`; })() : ''}
    ${g.sol === '3' ? (() => { const k = cajonSpaceCorner(g), c = CORREDERAS_LARGOS.filter((l) => l <= Math.min(k.latA, k.latB)).pop(); return `<p class="ed-ayuda">Cajón en diagonal: caja de ${cm(Math.min(k.latA, k.latB))} cm de largo, pasillo de ${cm(k.pasillo)} cm. Corredera: ${c ? `${c} cm` : 'ninguna cabe'}${c && Math.min(k.latA, k.latB) - c > 10 ? ' (la caja es bastante más larga: si quieres, busca una corredera más larga en Imperial)' : ''}.</p>`; })() : ''}
    ${(() => { const he = hojasEditables(cuerpoDe(m).m); if (!he) return ''; const fuera = [he.union === 'a' || he.armado?.a ? null : he.a, he.union === 'b' || he.armado?.b ? null : he.b].some((w) => w != null && (w < he.rango[0] - .15 || w > he.rango[1] + .15)); return `<p class="ed-ayuda${fuera ? ' ed-error' : ''}">${g.sol === '3' ? 'Puertas laterales' : 'Hojas'}: de ${he.rango[0]} a ${he.rango[1]} cm cada una${fuera ? ' · alguna está fuera de ese rango' : ''}. Al cambiar una, el lado se alarga o se acorta y el rincón queda en su lugar.</p>`; })()}
    ${bloqueAislar(m)}${bloqueGrupo(m)}
    <p class="ed-ayuda">Lado 1 = el que va junto al muro de atrás; lado 2 = el que sale hacia adelante junto al muro del costado. El fondo de cada lado es el del cuerpo, como la profundidad de un basal. Al cambiar un largo, el rincón queda en su lugar.</p>
    <p class="ed-ayuda">Agrupado con basales: al cambiar el tipo, el largo de cada muro se mantiene y el basal de al lado se achica o crece. Si sus puertas quedarían bajo 25 cm o sus cajones bajo 30, el space corner lo absorbe (después de su puerta lateral). Ctrl+Z lo deshace.</p>${g.ana || g.anb || m.absorbido_a || m.absorbido_b ? `<p class="ed-ayuda">Absorbió: ${[['a', 'lado 1'], ['b', 'lado 2']].filter(([l]) => g[`an${l}`] || m[`absorbido_${l}`]).map(([l, n]) => `${n}, ${g[`an${l}`] ? `anexo de ${cm(g[`an${l}`])} cm` : textoAbsorbido(m[`absorbido_${l}`])}`).join(' · ')}.</p>` : ''}</div>`;
}
// Una hoja del esquinero más ancha que su máximo no se puede fabricar: arriba del panel va la salida, armar ese brazo como basal
function bloqueHojaLarga(m) {
  const he = hojasEditables(cuerpoDe(m).m); if (!he?.rango) return '';
  return ['a', 'b'].filter((l) => he[l] > he.rango[1] + .15 && admiteBrazo(m, l) && !m[`brazo_${l}`] && !m[`anexo_${l}`]).map((l) => { const n = l === 'a' ? 1 : 2; return `<div class="ed-plantilla" style="margin-top:12px">
    <p class="sub">⚠ La puerta del lado ${n} mide ${cm(he[l])} cm</p>
    <p class="ed-ayuda ed-error">Una hoja llega hasta ${he.rango[1]} cm. Para repartirla en puertas, cajones, divisiones o repisas, ármala como un basal.</p>
    <div class="ed-botones"><button data-a="esq-brazo:${l}" class="ed-primario">Armar el lado ${n} como un basal</button></div></div>`; }).join('');
}
// Advertencia de tapa fija junto a la puerta giratoria (dueño, 2026-12-07): sin confirmarla no se publica
function bloqueTapas(m) {
  return tapasFijas(m).map((t) => `<div class="ed-plantilla" style="margin-top:12px">
    <p class="sub">${t.ok ? '✓ Tapa fija confirmada' : '⚠ Advertencia: tapa fija'}</p>
    <p class="ed-ayuda${t.ok ? '' : ' ed-error'}">Sobran ${cm(t.ancho)} cm junto a la hoja del lado ${t.n}: queda una tapa fija.${t.ok ? '' : ' Sin confirmarla no se puede publicar el proyecto.'}</p>
    <div class="ed-botones"><button data-a="tapa-ok:${t.l}"${t.ok ? '' : ' class="ed-primario"'}>${t.ok ? 'Quitar la confirmación' : `Confirmar la tapa de ${cm(t.ancho)} cm`}</button></div>
    ${t.ok ? '' : `<p class="ed-ayuda">Si no la quieres: deja el lado ${t.n} en ${cm(t.sinTapa)} cm (sin sobrante)${t.conSeccion ? ` o en ${cm(t.conSeccion)} cm (queda una sección para puertas o cajones)` : ''}, o cambia el diámetro de las bandejas.</p>`}</div>`).join('');
}
// Brazos del esquinero armados como basal (dueño, 2026-11-29)
function bloqueBrazos(m) {
  if (!geoEsquinero(m).sol) return '';
  const bot = ['a', 'b'].map((l) => { const n = l === 'a' ? 1 : 2; return m[`brazo_${l}`] ? `<button data-a="esq-sec-ver:${l}">Editar el brazo del lado ${n}</button>` : admiteBrazo(m, l) && !m[`anexo_${l}`] ? `<button data-a="esq-brazo:${l}">Armar el brazo ${n} como un basal</button>` : ''; }).join('');
  return bot ? `<div class="ancho2"><p class="ed-ayuda" style="margin:6px 0 4px"><b>Brazos como un basal (puertas y cajones)</b></p><div class="ed-botones">${bot}</div><p class="ed-ayuda">La puerta de ese lado pasa a ser un basal que divides como cualquiera. En «Ver solo este mueble» también con Dividir — sobre la puerta, o arrastrando un set. Solo lo que se afirma (cajones, huecos) lleva división hacia el rincón; lo demás queda abierto.</p></div>` : '';
}
// Compartimento compartido entre 2 space corner frente a frente (dueño, 2026-11-29)
function bloqueUnion(m) {
  if (m.aereo || m.solucion !== '3') return '';
  const u = m.union, titulo = '<p class="ed-ayuda" style="margin:6px 0 4px"><b>Compartimento compartido</b>';
  if (u) {
    const w = anchoPuertaCentral(m), una = String((u.dueno ? m : modulo(u.con))?.union_hojas) !== '2', fuera = una ? w < 35 - .15 || w > 60 + .15 : w / 2 > 60 + .15;
    const d = u.dueno ? m : modulo(u.con), dos = String(d?.union_hojas) === '2';
    return `<div class="ancho2">${titulo} por el lado ${nombreLado(u.lado)} con «${esc(u.nombre)}»: sin los 2 costados del centro, ${dos ? `2 puertas iguales de ${cm((w - .3) / 2 + .15)} cm` : `una sola puerta de ${cm(w)} cm`}, repisa en trapecio isósceles de una pieza y soportes de lado a lado. Las diagonales de los cajones quedan.</p></div>
      ${u.dueno ? opciones('union_hojas', 'Puerta compartida', dos ? '2' : '', { '': '1 puerta', 2: '2 puertas iguales' }, 'ancho2') + (dos ? '' : opciones('union_bisagra', 'La puerta cuelga de la diagonal de', m.union_bisagra === 'otro' ? 'otro' : '', { '': 'Este esquinero', otro: `El otro («${u.nombre}»)` }, 'ancho2')) + num('bis_diagonal', 'Bisagras de 45° por puerta', m.bis_diagonal ?? 2, { u: 'un', step: 1 }) : ''}
      <div class="ancho2">${fuera ? `<p class="ed-ayuda ed-error">${una ? `La puerta compartida mide ${cm(w)} cm: fuera del rango de 35 a 60.` : `Cada puerta compartida mide más de 60 cm.`} Cambia el «Frente del cajón» de alguno de los 2.</p>` : ''}<div class="ed-botones"><button data-a="union-ir">${u.dueno ? 'Ir al otro esquinero' : 'Ir al que lleva la puerta'}</button><button data-a="union-separar">Separar compartimentos</button></div></div>`;
  }
  const cs = ['a', 'b'].flatMap((l) => candidatosUnion(modelo, m, l).map((c) => ({ ...c, l })));
  return `<div class="ancho2">${titulo}</p>${cs.length ? `<div class="ed-botones">${cs.map((c) => `<button data-a="union:${c.l}:${c.id}:${c.lado}">Unir con «${esc(c.nombre)}» (mi lado ${nombreLado(c.l)}): una sola puerta</button>`).join('')}</div>` : ''}<p class="ed-ayuda" style="margin:0">Une 2 space corner que estén frente a frente en el mismo muro (tocándose o a menos de 30 cm), con el mismo fondo, alto y zócalo.</p></div>`;
}
// ----- vista fija 3/4 del interior de un esquinero (dueño, 2026-11-22/25): la cámara mira el rincón desde la
// habitación en diagonal y no se puede girar; clic en un cajón o puerta lo abre o lo cierra (o el botón del panel).
const GIRO_34 = 35; // grados que se puede girar a cada lado en la vista 3/4
function entrar34(m) {
  if (vista !== '3d') setVista('3d');
  v34 = { id: m.id, abiertos: geoEsquinero(m).sol === '1' ? ['auto'] : [] }; // la puerta giratoria parte girando sola
  sel = { tipo: 'modulo', m: m.id };
  const r = +m.rotacion || 0;
  const y0 = (m.esquina === 'izq' ? -45 : 45) - r; // mira el rincón en diagonal; se puede girar un poco (dueño, 2026-11-28)
  st.lock(false); st.limits(-60, -8); st.yawLimits(y0 - GIRO_34, y0 + GIRO_34); st.set(-30, y0);
  render(); encuadrar(true); giroAuto();
  aviso('Vista 3/4: arrastra para girarla un poco; clic en un cajón o una puerta para abrirlo o cerrarlo, y en la trasera u otra placa para ponerle luz. Esc sale.');
}
function salir34(redibujar = true) {
  if (!v34) return;
  v34 = null; st.lock(vista !== '3d'); st.yawLimits(); if (vista === '3d') st.limits(-70, INCLINA);
  panelLuces();
  if (redibujar) { render(); encuadrar(true); }
}
// Puerta giratoria «girar sola» (dueño, 2026-11-25): la puerta en L y sus 2 bandejas giran en círculo sin parar.
// Son 14 caras (2 bandejas de 1 cara + 2 hojas de 6) y solo cambia el transform del grupo: lo anima el navegador
// sin volver a dibujar ni a pintar, así que casi no pesa.
function giroAuto() {
  const g = st.rig.querySelector('[data-esq-anim="giro"]'); if (!g) return;
  g.getAnimations().forEach((a) => a.cancel());
  if (!v34?.abiertos.includes('auto')) return;
  const paso = (deg) => ({ transform: g.dataset.cerrado.replace(/rotateY\([^)]*\)/, `rotateY(${deg}deg)`) });
  g.animate([paso(0), paso(360)], { duration: 14000, iterations: Infinity, easing: 'linear' });
}
// Clic en una hoja de la puerta giratoria (dueño, 2026-11-25): da una vuelta completa hacia el lado de la otra hoja
// (la de la derecha gira hacia la izquierda y al revés) y se detiene al volver a quedar cerrada.
function vuelta34(hoja) {
  const g = st.rig.querySelector('[data-esq-anim="giro"]'); if (!g || !v34) return;
  v34.abiertos = v34.abiertos.filter((k) => k !== 'auto' && k !== 'giro');
  g.getAnimations().forEach((a) => a.cancel()); g.style.transform = g.dataset.cerrado;
  const izq = modulo(v34.id)?.esquina === 'izq', s = (hoja === 'B' ? -1 : 1) * (izq ? -1 : 1);
  const paso = (deg) => ({ transform: g.dataset.cerrado.replace(/rotateY\([^)]*\)/, `rotateY(${deg}deg)`) });
  g.animate([paso(0), paso(360 * s)], { duration: 7000, iterations: 1, easing: 'ease-in-out' });
  props();
}
// Tocar la trasera, la base, un costado, el techo o un soporte en la vista 3/4 abre las luces de esa cara (dueño, 2026-11-29)
function tocarPlaca34(cara) {
  const [id, ...r] = (cara?.dataset.ref || '').split('|'), sub = r.join('|');
  v34.placa = id === v34.id && cara.dataset.cara && /^(cuerpo|soporte)\|/.test(sub) ? { ref: sub, cara3d: cara.dataset.cara } : null;
  panelLuces();
}
function alternar34(key) {
  if (!v34) return;
  if (key === 'vueltaA' || key === 'vueltaB') { vuelta34(key.slice(-1)); return; }
  if (key === 'auto' || (key === 'giro' && !alternar34.boton)) { // girar sola: prende o apaga (también con clic en la puerta)
    v34.abiertos = v34.abiertos.includes('auto') ? v34.abiertos.filter((k) => k !== 'auto') : [...v34.abiertos.filter((k) => k !== 'giro'), 'auto'];
    const g = st.rig.querySelector('[data-esq-anim="giro"]'); if (g) g.style.transform = g.dataset.cerrado;
    giroAuto(); props(); return;
  }
  if (key === 'giro') { v34.abiertos = v34.abiertos.filter((k) => k !== 'auto'); giroAuto(); }
  const abierto = !v34.abiertos.includes(key);
  v34.abiertos = abierto ? [...v34.abiertos, key] : v34.abiertos.filter((k) => k !== key);
  for (const g of st.rig.querySelectorAll(`[data-esq-anim="${key}"][data-esq-mod="${v34.id}"]`)) g.style.transform = abierto ? g.dataset.abierto : g.dataset.cerrado;
  props();
}
// Cambia el largo del lado 1 de un esquinero sin mover el rincón (con el rincón a la derecha, el origen se corre)
// Agrega un esquinero en el primer rincón libre del espacio (dos muros en escuadra que se tocan)
// Módulo para freezer (dueño, 2026-12-29): basal con la cubierta que sube con pistones, la conservadora arrimada al fondo y la placa trasera fija
function agregarFreezer() {
  const def = OBJETOS.conservadora, W = 64.5, P = 60, L = limites(modelo, { conMuros: false });
  const m = nuevoModulo({ x: r1(L.x1 + 10), pz: 0, rotacion: 0, ancho: W, alto: 90, profundidad: P });
  Object.assign(m, { nombre: 'Módulo para freezer', quitar: ['fondo'], tapa_sube: true, cubierta: true, vuelo_atras: 20, vuelo_frente: 4 });
  m.columnas = [{ ancho: W, frentes: [{ tipo: 'panel', alto: 90 - m.zocalo }] }];
  const o = { id: uid('o'), tipo: 'conservadora', nombre: def.nombre, ancho: 54.5, alto: 83, fondo: 47, elevacion: 0, rotacion: 0 };
  const [dx, dz] = girar(W / 2, 1.5 + o.fondo / 2, 0); o.x = r1(m.x + dx); o.z = r1(m.z + dz); // pegada al fondo, junto a la placa trasera
  cambiar((d) => { d.modulos.push(m); d.objetos = [...(d.objetos || []), o]; });
  sel = { tipo: 'modulo', m: m.id };
  agregarPlaca(m.id, 'atras', BLANCA);
  if (vista === 'frente') setVista('planta');
  render(); encuadrar(true);
  aviso('Módulo para freezer agregado: cubierta que sube con pistones, placa trasera fija y conservadora al fondo. Cambia las medidas de la conservadora en Planta; revisa su ventilación.');
}
function agregarEsquinero(aereo = false) {
  const ws = murosDe(modelo.espacio).filter((w) => !w.oculto), cerca = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3;
  const ocupado = (p) => modelo.modulos.some((x) => x.tipo === 'esquinero' && !!x.aereo === aereo && huella(x).some((q) => cerca(q, p)));
  // esquinero aéreo (dueño, 2026-11-25): a la altura de los aéreos que ya hay (o 151,8 cm: 88 + 3,8 de cubierta + 60)
  const otroAereo = modelo.modulos.find((x) => x.tipo === 'aereo');
  const m = nuevoEsquinero(uid(), aereo ? { aereo: true, elevacion: otroAereo ? +otroAereo.elevacion : 151.8, alto: otroAereo ? +otroAereo.alto : 70 } : {});
  let ok = false;
  for (const A of ws) {
    const E = ejeMuro(A), fin = [E.O[0] + A.largo * E.u[0], E.O[1] + A.largo * E.u[1]];
    for (const B of ws) {
      if (B === A || Math.abs(A.n[0] * B.n[0] + A.n[1] * B.n[1]) > .05) continue; // en escuadra
      const toca = (p) => cerca(B.a, p) || cerca(B.b, p), hacia = B.n[0] * E.u[0] + B.n[1] * E.u[1];
      if (toca(fin) && hacia < -.9 && !ocupado(fin)) { m.esquina = 'der'; m.x = r1(fin[0] - m.ancho * E.u[0]); m.z = r1(fin[1] - m.ancho * E.u[1]); m.rotacion = E.rot; ok = true; break; }
      if (toca(E.O) && hacia > .9 && !ocupado(E.O)) { m.esquina = 'izq'; m.x = r1(E.O[0]); m.z = r1(E.O[1]); m.rotacion = E.rot; ok = true; break; }
    }
    if (ok) break;
  }
  if (!ok) m.x = modelo.modulos.reduce((a, x) => Math.max(a, +x.x + +x.ancho), 0);
  cambiar((d) => d.modulos.push(m));
  sel = { tipo: 'modulo', m: m.id };
  if (vista === 'frente') setVista('planta');
  render(); encuadrar(true);
  if (aereo) { aviso(ok ? 'Esquinero aéreo agregado en un rincón, a la altura de los aéreos. Elige 2a o 2b en el panel derecho.' : 'No encontré un rincón libre entre dos muros: muévelo a la esquina en Planta. Elige 2a o 2b en el panel derecho.'); return; }
  aviso(ok ? 'Esquinero agregado en un rincón. Elige su solución en el panel derecho y ajusta el largo y el fondo de cada lado.' : 'No encontré un rincón libre entre dos muros: muévelo a la esquina en Planta. Elige su solución en el panel derecho.');
}

// Cambios desde los campos
// Aplica una medida o propiedad a un módulo. s indica la pieza (col, fila, t) cuando corresponde.
// Lo usan el panel derecho y la edición directa en las cotas.
// Cubierta que sube con pistones sobre una conservadora (dueño, 2026-12-12)
function bloqueTapaSube(m) {
  if (m.tipo === 'esquinero' || m.tipo === 'isla' || m.artefacto) return '';
  const on = !!m.tapa_sube, cons = on ? conservadorasBajo(modelo, m) : [], pl = on ? pistonDe(m) : null, cm1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  return `<label class="ed-check" title="La cubierta de granito va en un bastidor que sube con 2 pistones a gas y arrastra la tapa de la conservadora que hay debajo"><input type="checkbox" data-k="tapa_sube"${on ? ' checked' : ''}> Cubierta que sube con pistones (sobre una conservadora)</label>
    ${on ? `<div class="ed-campos">${num('tapa_grados', 'Apertura si está despejado', pl.grados, { u: '°', min: 5, step: 1 })}${num('tapa_piston', 'Pistón extendido', pl.La, { min: 15, step: 1 })}${num('tapa_comprimido', 'Pistón comprimido', pl.Lc, { min: 8, step: .1 })}${num('tapa_abajo_dz', 'Apoyo de abajo: hacia adelante', pl.A.z, { step: .5 })}${num('tapa_abajo_dy', 'Apoyo de abajo: bajo la bisagra', -pl.A.y, { step: .5 })}${num('tapa_espesor', 'Espesor del granito', pl.dim.espesor, { step: .5, min: 1 })}${num('tapa_densidad', 'Densidad del material', pl.dim.dens, { u: 'kg/m³', step: 50, min: 300 })}${num('tapa_extra', 'Peso extra (bastidor, tapa)', pl.dim.extra, { u: 'kg', step: 1, min: 0 })}${num('tapa_fuerza', 'Fuerza del pistón elegido (0 = la recomendada)', +m.tapa_fuerza > 0 ? +m.tapa_fuerza : 0, { u: 'N', step: 10, min: 0 })}</div>
    ${resumenPiston(pl, cm1)}
    ${cons.length ? '<div class="ed-botones"><button type="button" data-a="cons-alinear">Arrimar la conservadora al fondo del mueble</button></div><p class="ed-ayuda">Si la conservadora queda cerca del frente, su tapa (que cuelga bajo la cubierta) choca con el frente al subir y frena la apertura. Este botón la deja pegada al fondo del mueble (junto a la placa trasera si la hay). Revisa en obra la ventilación.</p>' : ''}
    <p class="ed-ayuda">${cons.length ? `Sube con ${cons.length === 1 ? 'la conservadora' : 'las conservadoras'} de abajo: el mueble, el bastidor y los pistones cargan todo el peso del granito (unos 30 a 35 kg) y la tapa original solo cuelga y sube arrastrada. ` : '<b>No hay una conservadora bajo esta cubierta</b>: ponla dentro del mueble (Planta) y que su tapa llegue al borde de arriba. '}Bisagra arriba y atrás. En 3D, con el mueble elegido, toca la cubierta para subirla o bajarla (o «Abrir todo»). El revisor de aperturas avisa si algo de arriba la frena (ej. un aéreo).</p>` : ''}`;
}
function aplicarCampo(m, k, v, s = {}) {
  if (k.startsWith('f.') || k.startsWith('c.')) {
    const col = m.columnas[s.col], u = s.fila != null ? ubicar(m, s.col, s.fila) : null, fr = u ? u.frentes : col.frentes, i = u ? u.i : s.fila; // también secciones dentro de secciones
    if (k === 'f.tipo') { if (v !== 'panel') delete fr[i].rincon; fr[i].tipo = v; if (v === 'abierto') m.tiradores = m.tiradores.filter((t) => !(t.col === s.col && t.fila === s.fila)); }
    if (k === 'f.escondida') {
      if (v) {
        if (fr[i].tipo === 'puerta_doble' && +fr[i].hojas > 2) return aviso('Las puertas escondidas van de a 2 como máximo: usa una sección de hasta 90 cm.');
        fr[i].escondida = true; if (fr[i].bisagra !== 'derecha') fr[i].bisagra = 'izquierda';
      } else { delete fr[i].escondida; delete fr[i].bolsillo; delete fr[i].tira; }
    }
    if (k === 'f.bolsillo' || k === 'f.tira') { const n = k.slice(2), def = n === 'bolsillo' ? BOLSILLO : TIRA; if (v < 3) return aviso('Mínimo 3 cm.'); if (+v === def) delete fr[i][n]; else fr[i][n] = v; }
    if (k === 'f.rincon') {
      if (!v) { delete fr[i].rincon; return; }
      if (fr.length !== 1) return aviso('La placa fija debe ocupar todo el alto de su columna.');
      if (!fr[i].rincon?.division && !columnasPuerta(m, s.col).length) return aviso('Al lado de la placa debe ir una puerta de todo el alto.');
      const antes = fr[i].rincon || {}, nuevo = !fr[i].rincon, repisas = /^[rvl]/.test(String(v)), lat = String(v)[0] === 'l';
      const afinado = Object.fromEntries(['borde', 'arriba', 'aire', 'atras', 'corredera'].filter((n) => lat && antes[n] != null).map((n) => [n, antes[n]]));
      fr[i].rincon = { ...(antes.hacia ? { hacia: antes.hacia } : {}), ...(antes.division ? { division: antes.division } : {}), ...(repisas ? { repisas: +String(v).slice(1), ...(String(v)[0] === 'v' ? { video: true } : {}), ...(lat ? { lateral: true, ...afinado } : {}) } : { cajones: +v }) };
      if (nuevo && !antes.division) { const no = igualarDelRincon(m, s.col); if (no) { delete fr[i].rincon; return aviso(no); } setTimeout(() => aviso('La puerta quedó de la misma medida que la placa y entre ambas se quita la división. Ctrl+Z deshace.'), 0); }
    }
    if (k === 'f.pmodo') { const no = v === 'div' ? aDivision(m, s.col) : aPlaca(m, s.col); if (no) return aviso(no); setTimeout(() => aviso(v === 'div' ? 'Panel fijo como división: la puerta cubre los 2 lados y no hay placa de frente. Ctrl+Z deshace.' : 'Panel fijo como placa de frente, igual que la puerta. Ctrl+Z deshace.'), 0); }
    if (k === 'f.hacia') { if (fr[i].rincon) { fr[i].rincon.hacia = v; const no = igualarDelRincon(m, s.col); if (no) return aviso(no); } }
    if (/^f\.rinc_/.test(k) && fr[i].rincon?.lateral) { // perillas del carro que se corre
      const n = k.slice(7);
      if (n === 'atras' || n === 'corredera') { if (v) fr[i].rincon[n] = +v; else delete fr[i].rincon[n]; }
      else if (n === 'borde') fr[i].rincon.borde = Math.min(BORDE_LATERAL.max, Math.max(BORDE_LATERAL.min, +v));
      else fr[i].rincon[n] = Math.max(0, +v);
    }
    if (k === 'f.placa') { const no = igualarDelRincon(m, s.col, +v); if (no) return aviso(no); }
    if (k === 'f.pistones') { if (+v === 2) delete fr[i].pistones; else fr[i].pistones = +v; }
    if (k === 'f.bisagra') ponerBisagra(m, fr[i], s.col, s.fila, v);
    if (k === 'f.tope') { if (+v) fr[i].tope = +v; else delete fr[i].tope; }
    if (k === 'f.montaje') { if (v === 'dentro') fr[i].montaje = 'dentro'; else delete fr[i].montaje; }
    if (k === 'f.caja') { // cambia la orientación del tirador
      if (v) fr[i].caja = v; else { delete fr[i].caja; delete fr[i].travesano; }
      if (v !== 'especiero') delete fr[i].niveles;
      if ((m.tiradores || []).some((t) => t.col === s.col && t.fila === s.fila)) rehacerTiradores(m, s.col, s.fila);
    }
    if (k === 'f.niveles') { if (+v === 3) delete fr[i].niveles; else fr[i].niveles = +v; }
    if (k === 'f.travesano') { if (v < 3) return aviso('Un travesaño mide al menos 3 cm.'); if (+v === TRAVESANO) delete fr[i].travesano; else fr[i].travesano = v; }
    if (k === 'f.alto') { // el vecino de abajo (o de arriba si es el último) absorbe la diferencia
      const q = filaQueCambia(m, s.col, s.fila); if (!q) return;
      const lista = q.frentes, a = q.i, j = a < lista.length - 1 ? a + 1 : a - 1;
      if (j < 0) return aviso('Este frente ocupa todo el alto: cambia el alto del módulo.');
      const vecino = r1(+lista[j].alto - (v - +lista[a].alto));
      if (v < altoMinimoFila(lista[a], 5) - .05 || vecino < altoMinimoFila(lista[j], 5) - .05) return aviso('No cabe: una sección quedaría con menos de 5 cm.');
      lista[a].alto = v; lista[j].alto = vecino;
      if (q.id !== s.fila) setTimeout(() => aviso(`Cambió el alto de toda la fila (lo que va lado a lado mide lo mismo): ${cm(v)} cm, y la ${j > a ? 'de abajo' : 'de arriba'} queda en ${cm(vecino)} cm. Ctrl+Z deshace.`), 0);
    }
    if (k === 'c.ancho') { // la columna vecina absorbe la diferencia
      medidaManual(m); // medida a mano: el mueble ya no iguala sus puertas solo
      const cols = u?.padre ? u.padre.columnas : m.columnas, n = u?.padre ? u.parte : s.col, j = n < cols.length - 1 ? n + 1 : n - 1;
      if (j < 0) return aviso('Esta columna ocupa todo el ancho: cambia el ancho del módulo.');
      const d = v - +cols[n].ancho;
      if (+cols[j].ancho - d < 5 || v < 5) return aviso('No cabe: la columna vecina quedaría con menos de 5 cm.');
      cols[n].ancho = v; cols[j].ancho = +cols[j].ancho - d;
    }
  } else if (k.startsWith('t.')) {
    const t = m.tiradores.find((x) => x.id === s.t);
    if (k === 't.modelo' && String(v).startsWith('cat|')) { // tirador del catálogo: modelo a escala, su color y su nombre
      const c = catalogoTir[+String(v).slice(4)];
      if (c) { t.modelo = modeloCatalogo(c); t.color = c.color || t.color; t.nombre = c.nombre; }
    } else { t[k.slice(2)] = v; if (k === 't.modelo') delete t.nombre; }
  } else if ((k === 'esq_hoja_a' || k === 'esq_hoja_b') && m.tipo === 'esquinero') { // ancho de una hoja: cambia el largo de ese lado
    const cu = cuerpoDe(m).m, he = hojasEditables(cu); if (!he) return;
    const ea = +m.ancho - +cu.ancho, ep = +m.profundidad - +cu.profundidad; // lo que ocupan las placas en cada lado
    if (v < he.rango[0] || v > he.rango[1]) return aviso(`Cada ${geoEsquinero(m).sol === '3' ? 'puerta lateral' : 'hoja'} va de ${he.rango[0]} a ${he.rango[1]} cm.`);
    // las puertas mandan (dueño, 2026-11-26): el lado cambia y el basal de al lado se achica o crece
    let A = +m.ancho, P = +m.profundidad;
    if (he.iguales) { A = r1(he.anchoPara(v) + ea); P = r1(he.profundidadPara(v) + ep); } // puerta giratoria: las 2 hojas iguales
    else if (k === 'esq_hoja_a') A = r1(he.anchoPara(v) + ea); else P = r1(he.profundidadPara(v) + ep);
    const av = ajustarEsquineroConVecinos(modelo, m, { ancho: A, profundidad: P });
    const h2 = !he.iguales && hojasEditables(cuerpoDe(m).m), real = h2 && (k === 'esq_hoja_a' ? h2.a : h2.b);
    if (real && Math.abs(real - v) > .05) { // en el space corner el frente del cajón puede cambiar con el largo: se corrige la diferencia
      const d = r1(v - real); av.push(...ajustarEsquineroConVecinos(modelo, m, { ancho: r1(+m.ancho + (k === 'esq_hoja_a' ? d : 0)), profundidad: r1(+m.profundidad + (k === 'esq_hoja_b' ? d : 0)) }));
    }
    if (av.length) setTimeout(() => aviso(av.join('; ') + '.'), 0);
  } else if (k === 'esq_diametro' && m.tipo === 'esquinero') { // diámetro de las bandejas (puerta giratoria): las hojas lo siguen
    const cu = cuerpoDe(m).m, he = hojasEditables(cu); if (!he?.iguales) return;
    const ea = +m.ancho - +cu.ancho, ep = +m.profundidad - +cu.profundidad;
    const h = Math.round((v / 2 + PASA_BANDEJA) * 10) / 10; // cada hoja sale 3 cm de la bandeja (dueño, 2026-12-07)
    if (h < he.rango[0] || h > he.rango[1]) return aviso(`El diámetro va de ${cm(2 * (he.rango[0] - PASA_BANDEJA))} a ${cm(2 * (he.rango[1] - PASA_BANDEJA))} cm (hojas de ${he.rango[0]} a ${he.rango[1]}).`);
    const av = ajustarEsquineroConVecinos(modelo, m, { ancho: r1(he.anchoPara(h) + ea), profundidad: r1(he.profundidadPara(h) + ep) }); if (av.length) setTimeout(() => aviso(av.join('; ') + '.'), 0);
  } else if (k === 'ancho' && m.tipo === 'esquinero') {
    if (v < 30) return aviso('Largo mínimo del lado: 30 cm.');
    const av = ajustarEsquineroConVecinos(modelo, m, { ancho: v, profundidad: +m.profundidad }); if (av.length) setTimeout(() => aviso(av.join('; ') + '.'), 0);
  } else if (k === 'profundidad' && m.tipo === 'esquinero') {
    if (v < 30) return aviso('Largo mínimo del lado: 30 cm.');
    const av = ajustarEsquineroConVecinos(modelo, m, { ancho: +m.ancho, profundidad: v }); if (av.length) setTimeout(() => aviso(av.join('; ') + '.'), 0);
  } else if (k === 'ancho') {
    if (v < 10) return aviso('Ancho mínimo: 10 cm.');
    const k2 = v / (+m.ancho || 1); m.columnas.forEach((c) => { c.ancho = +c.ancho * k2; }); m.ancho = v;
  } else if (k === 'alto') {
    if (v < Zde(m) + 10) return aviso('El alto tiene que superar el zócalo en al menos 10 cm.');
    m.alto = v; // normalizar() reparte los frentes en el nuevo alto
  } else if (k === 'cuerpo') { // alto del mueble sin zócalo ni cubierta
    if (v < 10) return aviso('El mueble mide al menos 10 cm de alto.');
    m.alto = r1(v + Zde(m));
  } else if (k === 'total') { // zócalo + mueble + cubierta: lo que sobra de la cubierta lo toma el mueble
    const alto = r1(v - cubiertaDeAlto(m)); if (alto < Zde(m) + 10) return aviso('La altura total tiene que dejar al menos 10 cm de mueble sobre el zócalo y bajo la cubierta.');
    m.alto = alto;
  } else if (k === 'zocalo') {
    if (v < 0 || v > +m.alto - 10) return aviso('El zócalo tiene que dejar al menos 10 cm de cuerpo.');
    if (v > ZOCALO_MAX && v > (+m.zocalo || 0)) return aviso(`El zócalo se agranda hasta ${ZOCALO_MAX} cm.`);
    m.zocalo = v;
  } else if (m.tipo === 'esquinero' && ['profundidad', 'esquina', 'elevacion'].includes(k)) { // el aéreo sube o baja con sus aéreos del grupo
    m[k] = v; repegar(modelo, m);
  } else if (k === 'rotacion') {
    rotarEnCentro(m, v); // gira alrededor del centro del mueble
  } else if (k === 'artefacto') {
    const d = ARTEFACTOS[v]; if (!d) return;
    m.artefacto = v; m.nombre = d.nombre; m.ancho = d.ancho; m.alto = d.alto; m.profundidad = d.fondo;
  } else if (k === 'grupo_nombre') {
    for (const x of modelo.modulos) if (x.grupo && x.grupo === m.grupo) x.grupo_nombre = String(v).slice(0, 60);
  } else if (k === 'costados') {
    if (v) m.costados = v; else delete m.costados;
  } else if (k === 'trasera_a' || k === 'trasera_b') { // esquinero: trasera de cada lado
    const kc = k === 'trasera_b' ? 'cuerpo|fondo_b' : 'cuerpo|fondo';
    if (v === 'melamina') m[k] = 'melamina';
    else { delete m[k]; const c = m.materiales?.[kc]; if (c && (c.startsWith('color:') || c.startsWith('liston:') || (codigosCholguan && !codigosCholguan.has(colorCholguan(c))))) { delete m.materiales[kc]; aviso(`No hay cholguán ${nombreMaterial(c)}: esa trasera vuelve al color del cuerpo.`); } }
  } else if (k === 'trasera') { // cholguán (por defecto) o melamina 15 mm
    if (v === 'melamina') m.trasera = 'melamina';
    else {
      delete m.trasera;
      const c = m.materiales?.['cuerpo|fondo'];
      if (c && (c.startsWith('color:') || c.startsWith('liston:') || (codigosCholguan && !codigosCholguan.has(colorCholguan(c))))) { delete m.materiales['cuerpo|fondo']; aviso(`No hay cholguán ${nombreMaterial(c)}: la trasera vuelve al color del cuerpo.`); }
    }
  } else if (k === 'sin_soporte') { // quitar o volver a poner el soporte delantero
    const q = (m.quitar || []).filter((p) => p !== 'soporte');
    m.quitar = v === 'si' ? [...q, 'soporte'] : q;
    if (!m.quitar.length) delete m.quitar;
  } else if (k === 'techo') { // techo de melamina forzado: 'si' | 'no' (vacío = automático según el tipo)
    if (v === 'si' || v === 'no') m.techo = v; else delete m.techo;
    if (v === 'si' && Array.isArray(m.quitar)) m.quitar = m.quitar.filter((p) => p !== 'techo');
  } else if (k.startsWith('mat|')) { // material de una pieza del mueble (techo, soporte…) desde el panel
    const p = k.slice(4); m.materiales = { ...(m.materiales || {}) };
    if (v) m.materiales[p] = v; else delete m.materiales[p];
  } else if (k === 'puertas_auto') { // volver a igualar las puertas solas (o dejarlas a mano)
    if (v) delete m.puertas_manual; else m.puertas_manual = true;
  } else if (k === 'tapa_sube') { // cubierta que sube con pistones
    if (v) m.tapa_sube = true; else { for (const c of ['tapa_sube', ...Object.keys(CAMPOS_TAPA)]) delete m[c]; }
  } else if (k in CAMPOS_TAPA) {
    ponerCampoTapa(m, k, v);
  } else if (k === 'tablero') {
    m.tablero = [18, 20].includes(+v) ? +v : 15;
  } else if (k === 'costado_grosor') { // isla: grosor del costado doble, entre el tablero (costado simple) y 15 cm
    m.costado_grosor = Math.max(+m.tablero / 10 || 1.5, Math.min(15, +v || 5));
  } else if (k === 'tipo') {
    m.tipo = v; if (v === 'aereo') m.zocalo = 0;
  } else {
    m[k] = v; // profundidad, x, elevacion, nombre, cubierta, zocalo_retiro
  }
}

function alCambiarPanel(e) {
  const pk = e.target.dataset?.pk;
  if (pk && sel) {
    const pl = leerPlantilla(modulo(sel.m)); if (!pl) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.tagName === 'SELECT' ? e.target.value : parseFloat(e.target.value);
    if (e.target.type === 'number' && !(isFinite(v) && (v > 0 || (CERO_OK.includes(pk) && v >= 0)))) return;
    const p = { ...pl.p, [pk]: v };
    regenerarPlantilla(pl.g, pl.t, p);
    return;
  }
  const inp = e.target.closest('[data-k]'); if (!inp || !sel) return;
  const k = inp.dataset.k;
  const v = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? +inp.value : inp.value;
  const s = { ...sel };
  if (k.startsWith('el.')) { // sección «Elemento»: bisagras, tapacanto y tiradores
    cambiar((d) => {
      const m = d.modulos.find((x) => x.id === s.m); aplicarElemento(d, m, k, v, { ...s, frente: m && s.fila != null ? frenteDe(m, s.col, s.fila) : null }, catalogoTir, modeloCatalogo);
      if (k.startsWith('el.tm|')) reubicarTiradores(k === 'el.tm|p' ? d.modulos : [m], k === 'el.tm|f' ? [s.col, s.fila] : null); // la distancia al canto cambia dónde van
    });
    return;
  }
  if (s.tipo === 'objeto') {
    cambiarObjeto((o) => {
      const c = k.slice(2);
      if (c === 'tipo' && OBJETOS[v]) { const d = OBJETOS[v]; Object.assign(o, { tipo: v, nombre: d.nombre, ancho: d.ancho, alto: d.alto, fondo: d.fondo }); return; }
      if (c === 'nombre') { o.nombre = String(v).slice(0, 60); return; }
      if (c.startsWith('links.')) { // links.<i>.<campo>
        const [, i, campo] = c.split('.'), l = o.links?.[+i]; if (!l) return;
        if (campo === 'precio') { if (+v > 0) l.precio = Math.round(+v); else delete l.precio; }
        else if (['nombre', 'tienda', 'url'].includes(campo)) l[campo] = String(v).trim().slice(0, campo === 'url' ? 500 : 80);
        return;
      }
      if (c === 'color') { if (v) o.color = v; else delete o.color; return; }
      if (['ancho', 'alto', 'fondo'].includes(c) && v > 0) o[c] = v;
      if (c === 'elevacion' && v >= 0) { if (o.tipo === 'colgante') o.cable = r1(Math.max(0, +o.cable + +o.elevacion - v)); o.elevacion = v; } // la colgante sube o baja con el cable
      if (c === 'cable' && v >= 0) o.cable = v;
      if (['x', 'z', 'rotacion'].includes(c)) o[c] = v;
    });
    return;
  }
  if (s.tipo === 'cubierta' && k === 'cubierta_sinterizada') { cambiar(() => { const m = modulo(s.m); m.cubierta_sinterizada = !!v; if (v && !(+m.cubierta_regrueso >= REGRUESO_MIN)) m.cubierta_regrueso = REGRUESO_MIN; }); return; }
  if (s.tipo === 'cubierta' && k === 'cubierta_regrueso') { cambiar(() => { modulo(s.m).cubierta_regrueso = Math.max(REGRUESO_MIN, Math.min(30, +v || REGRUESO_MIN)); }); return; }
  if (s.tipo === 'cubierta' && k === 'cubierta_respaldo_alto') { cambiar(() => { modulo(s.m).cubierta_respaldo_alto = Math.max(RESPALDO_MIN, Math.min(PLANCHA_SIN.ancho, +v || RESPALDO_STD)); }); return; }
  if ((s.tipo === 'cubierta' || s.tipo === 'modulo') && k.startsWith('resp_lado.')) { cambiar(() => { const m = modulo(s.m), l = k.slice(10); const q = { ...(m.cubierta_respaldo_sin || {}), [l]: !v }; if (!q.a && !q.b) delete m.cubierta_respaldo_sin; else m.cubierta_respaldo_sin = q; }); return; }
  if (s.tipo === 'cubierta' && k === 'cubierta_respaldo') { cambiar(() => { modulo(s.m).cubierta_respaldo = !!v; }); return; }
  if ((s.tipo === 'cubierta' || s.tipo === 'modulo') && k.startsWith('reborde.')) {
    cambiar(() => { const m = modulo(s.m), l = k.slice(8), n = +v || 0; m.cubierta_reborde = { ...(m.cubierta_reborde || {}), [l]: n <= 0 ? 0 : Math.max(REBORDE_MIN, Math.min(30, n)) }; if (!Object.values(m.cubierta_reborde).some((x) => x > 0)) delete m.cubierta_reborde; });
    return;
  }
  if (s.tipo === 'cubierta' && k.startsWith('v.')) {
    cambiar(() => { modulo(s.m)[`vuelo_${k.slice(2)}`] = Math.max(0, Math.min(150, +v || 0)); });
    return;
  }
  if (s.tipo === 'artefacto') {
    cambiarArtefacto((a, m, { W, Dc }) => {
      const v0 = artefactosDe(m).find((x) => x.id === a.id);
      if (k === 'a.tipo' && ARTEFACTOS[v]) { a.tipo = v; delete a.calado_ancho; delete a.calado_fondo; delete a.calado_atras; delete a.calado_frente; delete a.cuba_unica; delete a.hoyo_lado; delete a.hoyo_diametro; delete a.hoyo_dist; a.ancho = Math.min(ARTEFACTOS[v].ancho, W); a.fondo = Math.min(ARTEFACTOS[v].fondo, Dc - 2); if (ARTEFACTOS[v].cubas && !a.lado) a.lado = 'derecha'; }
      if (k === 'a.ancho' && v > 0) a.ancho = v;
      if (k === 'a.fondo' && v > 0) a.fondo = v;
      if (k === 'a.desde' && v >= 0) a.desde = v;
      if (k === 'a.hasta' && v >= 0) a.desde = W - v0.ancho - v;
      if (k === 'a.frente' && v >= 0) a.frente = v;
      if (k === 'a.atras' && v >= 0) a.frente = Dc - v0.fondo - v;
      if (k === 'a.lado') a.lado = v;
      if (k === 'a.hoyo_lado') a.hoyo_lado = v;
      if (k === 'a.hoyo_diametro' && v > 0) a.hoyo_diametro = v;
      if (k === 'a.hoyo_dist' && v >= 0) a.hoyo_dist = v;
      if (k === 'a.montaje') a.montaje = v;
      if (k === 'a.calado_ancho' && v > 0) a.calado_ancho = v;
      if (k === 'a.calado_fondo' && v > 0) a.calado_fondo = v;
      if (k === 'a.cuba_unica') { if (v === 'si') a.cuba_unica = true; else delete a.cuba_unica; delete a.calado_ancho; delete a.calado_fondo; delete a.calado_atras; delete a.calado_frente; }
      if (k === 'a.calado_atras' && v >= 0) { a.calado_atras = v; delete a.calado_fondo; }
      if (k === 'a.calado_frente' && v >= 0) { a.calado_frente = v; delete a.calado_fondo; }
    });
    return;
  }
  if (s.tipo === 'vano') {
    cambiarVano((r, w, def) => {
      if (k === 'v.tipo' && VANOS[v]) { r.tipo = v; if (VANOS[v].puerta) r.antepecho = 0; else if (!(+r.antepecho > 0)) r.antepecho = VANOS[v].antepecho; }
      if (k === 'v.ancho' && v > 0) r.ancho = v;
      if (k === 'v.alto' && v > 0) r.alto = v;
      if (k === 'v.antepecho' && v >= 0) r.antepecho = v;
      if (k === 'v.desde' && v >= 0) r.desde = v;
      if (k === 'v.hasta' && v >= 0) r.desde = Math.max(0, w.largo - (+r.ancho || def.ancho) - v);
    });
    return;
  }
  if (s.tipo === 'muro') {
    cambiar((d) => {
      const e = d.espacio;
      if (k === 'w.etiqueta') metaMuro(e, s.i).etiqueta = String(v).slice(0, 80);
      if (k === 'w.espesor' && v > 0) metaMuro(e, s.i).espesor = v;
      if (k === 'w.alto' && v > 0) metaMuro(e, s.i).alto = v;
      if (k === 'w.largo') planta.cambiarLargo(e, s.i, v);
      if (k === 'e.alto' && v > 0) e.alto = v;
      if (k === 'e.cerrado') e.cerrado = !!v;
      if (k === 'w.sol') ponerMuroLuz(e, v ? s.i : null);
      const mf = /^w\.f\.(\d+)\.(desde|hasta|cm)$/.exec(k);
      if (mf && isFinite(v)) { const f = (metaMuro(e, s.i).desfases || [])[+mf[1]]; if (f) f[mf[2]] = mf[2] === 'cm' ? Math.max(-100, Math.min(100, v)) : Math.max(0, v); }
    });
    return;
  }
  cambiar(() => aplicarCampo(modulo(s.m), k, v, s));
}

// Botones del panel
function alClicPanel(e) {
  const canto = e.target.closest('[data-elc]'); // color de un canto, desde la sección «Elemento»
  if (canto && sel?.m) { elegirMaterialPieza(e, modulo(sel.m), canto.dataset.elc); return; }
  const b = e.target.closest('[data-a]'); if (!b || !sel) return;
  if (b.dataset.a === 'ver-elemento') { abrirElemento(); return; }
  if (b.dataset.a.startsWith('el-tir-ver:')) { sel = { tipo: 'tirador', m: sel.m, t: b.dataset.a.slice(11) }; render(); return; }
  if (b.dataset.a.startsWith('el-tir-quitar:')) { const m = modulo(sel.m), id = b.dataset.a.slice(14); cambiar(() => { m.tiradores = m.tiradores.filter((x) => x.id !== id); }); return; }
  if (b.dataset.a === 'tirador' && sel.tipo === 'frente') { const m = modulo(sel.m), t = ubicarTirador(m, sel.col, sel.fila, 'barra-128'); cambiar(() => m.tiradores.push(t)); return; }
  if (b.dataset.a === 'desagrupar' || b.dataset.a === 'borrar-cocina') {
    const pl = leerPlantilla(modulo(sel.m)); if (!pl) return;
    const del = (m) => leerPlantilla(m)?.g === pl.g;
    if (b.dataset.a === 'borrar-cocina') { cambiar((d) => { d.modulos = d.modulos.filter((m) => !del(m)); d.objetos = (d.objetos || []).filter((o) => !del(o)); }); sel = null; render(); }
    else cambiar((d) => { d.modulos.forEach((m) => { if (del(m)) delete m.plantilla; }); (d.objetos || []).forEach((o) => { if (del(o)) delete o.plantilla; }); });
    return;
  }
  if (b.dataset.a.startsWith('art:')) { agregarArtefacto(b.dataset.a.slice(4)); return; }
  if (b.dataset.a === 'cons-alinear') { // conservadora arrimada al fondo del mueble (dueño, 2026-12-29: cerca del frente su tapa chocaba y frenaba la apertura)
    const m = sel?.m && modulo(sel.m), c = m && conservadorasBajo(modelo, m)[0]; if (!c) return;
    const def = OBJETOS.conservadora, giro = Math.abs(Math.round(c.ry / 90)) % 2, prof = giro ? (+c.o.ancho || def.ancho) : (+c.o.fondo || def.fondo), lz = ((m.placas || []).some((p) => p.lado === 'atras') ? 1.5 : 0) + prof / 2, [dx, dz] = girar(c.lx, lz, +m.rotacion || 0);
    cambiar((d) => { const o = (d.objetos || []).find((x) => x.id === c.o.id); if (o) { o.x = Math.round((+m.x + dx) * 10) / 10; o.z = Math.round((+m.z + dz) * 10) / 10; } });
    let libre = true, txt = '';
    try { // ¿abre completa la cubierta? (los soportes de arriba son del mueble y no se mueven)
      const fi = fisicaDe(modelo, m.id, {}), r = fi.limite(`${m.id}|tapa`, 0, 1);
      if (r && r.t < .97) { libre = false; txt = ` Aun así la cubierta abre solo ${Math.round(r.t * 100)} %: choca con ${nombreContra(modelo, r.con, fi.propios)}. Si la conservadora es muy honda para este mueble, toca ese soporte y apreta Supr, o alarga el mueble.`; }
    } catch (e) { /* sin revisor */ }
    aviso(`Conservadora arrimada al fondo del mueble.${libre ? ' La cubierta abre completa.' : txt} Ctrl+Z la devuelve.`); return;
  }
  if (b.dataset.a === 'placa-atras' || b.dataset.a === 'placa-atras-quitar') { // placa trasera fija desde el panel del mueble
    const m = sel?.m && modulo(sel.m); if (!m) return;
    if (b.dataset.a === 'placa-atras') agregarPlaca(m.id, 'atras', m.materiales?.['cuerpo|izq'] || m.materiales?.cuerpo || BLANCA);
    else { const pa = (m.placas || []).find((p) => p.lado === 'atras'); if (pa) quitarPlaca(m.id, pa.id); }
    return;
  }
  if (b.dataset.a.startsWith('apoyar:')) { const y = +b.dataset.a.slice(7); cambiarObjeto((o) => { o.elevacion = y; }); return; }
  if (b.dataset.a === 'obj-link-add') { cambiarObjeto((o) => { o.links = [...(o.links || []), { nombre: '', tienda: '', url: '' }].slice(0, 6); }); props(); return; }
  if (b.dataset.a.startsWith('obj-link-del:')) { const i = +b.dataset.a.slice(13); cambiarObjeto((o) => { o.links = (o.links || []).filter((_, j) => j !== i); if (!o.links.length) delete o.links; }); props(); return; }
  if (b.dataset.a === 'obj-sitios') { proponerSitios(sel.o); return; }
  if (b.dataset.a === 'obj-centrar') { const o = objeto(sel.o), a = o && sitioDe(modelo, o); if (a) { cambiarObjeto((k) => Object.assign(k, centrarEn(a.m, a.s))); aviso(`${o.nombre}: al centro de ${a.s.nombre.toLowerCase()} de «${a.m.nombre}».`); } return; }
  if (b.dataset.a === 'obj-girar') { cambiarObjeto((o) => { o.rotacion = ((+o.rotacion || 0) + 90) % 360; }); return; }
  if (b.dataset.a === 'obj-borrar') { borrarSel(); return; }
  if (b.dataset.a === 'obj-duplicar') { const o = objeto(sel.o), c = { ...o, id: uid('o'), x: r1(+o.x + +o.ancho + 2), ...(o.links ? { links: o.links.map((l) => ({ ...l })) } : {}) }; cambiar((d) => { d.objetos.push(c); }); sel = { tipo: 'objeto', o: c.id }; render(); return; }
  if (b.dataset.a.startsWith('ver-art:')) { sel = { tipo: 'artefacto', m: sel.m, a: b.dataset.a.slice(8) }; render(); return; }
  if (b.dataset.a === 'borrar-art') { borrarSel(); return; }
  if (b.dataset.a.startsWith('art-pos:')) { posicionEnL(b.dataset.a.slice(8)); return; }
  if (b.dataset.a === 'centrar-art') { cambiarArtefacto((a, m, { W }) => { a.desde = r1((W - Math.min(+a.ancho, W)) / 2); }); return; }
  if (b.dataset.a === 'borrar-div' || b.dataset.a === 'quitar-divhoja') { borrarSel(); return; }
  if (b.dataset.a === 'poner-divhojas') { const s = { ...sel }, fr = frenteDe(modulo(s.m), s.col, s.fila); if (!fr) return; cambiar(() => { delete fr.sin_div; }); return; }
  if (b.dataset.a.startsWith('div-tablero:')) { // poner o quitar el tablero de la división entre dos secciones
    const s = { ...sel }, m = modulo(s.m), fr = frenteDe(m, s.col, s.fila); if (!fr) return;
    const sinMarca = JSON.parse(JSON.stringify(m)); delete frenteDe(sinMarca, s.col, s.fila).division;
    const v = b.dataset.a.endsWith('1'), def = divisionesH(sinMarca).some((d) => d.col === s.col && d.fila === s.fila);
    cambiar(() => { if (v === def) delete fr.division; else fr.division = v; });
    aviso(v ? 'División fija agregada: se suma a Materiales (justa, atornillada).' : 'Tablero de división quitado.'); return;
  }
  if (b.dataset.a === 'quitar-material' && sel.tipo === 'vano') { const v = { i: sel.i, v: sel.v }; cambiar((d) => { delete vanoRaw(d, v).material; }); return; }
  if (b.dataset.a === 'ver-materiales' && sel.tipo === 'vano') { $('.ed-tabs [data-tab="mat"]').click(); return; }
  if (/^vano-(abre|bis):/.test(b.dataset.a || '') && sel.tipo === 'vano') { const [k, val] = b.dataset.a.split(':'); cambiarVano((r) => { if (k === 'vano-abre') r.abre = val; else r.bisagra = val; }); return; }
  if (b.dataset.a === 'borrar-vano' || b.dataset.a === 'centrar-vano') {
    const s = { ...sel };
    if (b.dataset.a === 'borrar-vano') { cambiar((d) => { const m = metaMuro(d.espacio, s.i); m.vanos = (m.vanos || []).filter((x) => x.id !== s.v); }); sel = null; render(); }
    else cambiarVano((r, w, def) => { r.desde = Math.round((w.largo - (+r.ancho || def.ancho)) / 2 * 10) / 10; });
    return;
  }
  if (b.dataset.a === 'ver-materiales' && (sel?.tipo === 'muro' || sel?.tipo === 'suelo')) { $('.ed-tabs [data-tab="mat"]').click(); return; }
  if (b.dataset.a?.startsWith('zona:')) { sel = { tipo: 'muro', i: sel.i, z: +b.dataset.a.slice(5) }; render(); return; }
  if (b.dataset.a?.startsWith('zona-cortar:')) { cortarZona(b.dataset.a.slice(12)); return; }
  if (b.dataset.a?.startsWith('zona-unir:')) { unirZona(b.dataset.a.slice(10)); return; }
  if (b.dataset.a === 'zonas-quitar') { const i = sel.i; cambiar((d) => { const mm = metaMuro(d.espacio, i), a = mm.zonas?.[sel.z ?? 0]?.acabado; delete mm.zonas; if (a) mm.acabado = a; }); sel = { tipo: 'muro', i }; render(); return; }
  if (b.dataset.a === 'ver-muro') { muroFrente = sel.i; sel = null; setVista('frente'); return; }
  if (b.dataset.a === 'agrupar') {
    const ids = sel.ids, gid = uid('g'), nombre = 'Mueble en L';
    { // dueño (2026-11-28, reemplaza la regla del 2026-11-26): cualquier giro, si cada mueble toca a otro o lo tiene enfrente sin nada entre medio
      const r = revisarAgrupar(modelo, ids.map(modulo).filter(Boolean));
      if (r.error) { const el = $('#unir-aviso'); if (el) { el.textContent = r.error; el.classList.add('ed-error'); } aviso(r.error); return; }
    }
    let pegados = 0;
    cambiar((d) => {
      d.modulos.forEach((m) => { if (ids.includes(m.id)) { m.grupo = gid; m.grupo_nombre = nombre; } });
      pegados = pegarAlEsquinero(d.modulos.filter((m) => ids.includes(m.id)));
    });
    if (pegados) { sel = { tipo: 'modulo', m: ids[0] }; render(); aviso(`${ids.length} módulos agrupados como «${nombre}»: ${pegados === 1 ? 'el basal quedó pegado' : 'los basales quedaron pegados'} al esquinero (0 cm). Ctrl+Z deshace.`); return; }
    sel = { tipo: 'modulo', m: ids[0] }; render();
    aviso(`${ids.length} módulos agrupados como «${nombre}». Al moverlos o girarlos van juntos; cada parte se edita por separado.`);
    return;
  }
  if (b.dataset.a === 'sel-grupo') { seleccionarVarios(grupoDe(modulo(sel.m)).map((x) => x.id)); return; }
  if (b.dataset.a === 'desagrupar-mueble') { const g = modulo(sel.m).grupo; cambiar((d) => separarGrupo(d, g)); aviso('Grupo separado: cada mueble se mueve por su cuenta. Ctrl+Z deshace.'); return; }
  if (b.dataset.a === 'sacar-grupo') { const id = sel.m; cambiar((d) => { const x = d.modulos.find((o) => o.id === id); if (x) sacarDelGrupo(d, x); }); aviso('Sacado del grupo: ahora se mueve por su cuenta. Ctrl+Z deshace.'); return; }
  if (b.dataset.a === 'unir') {
    const ids = sel.ids, r = unirModulos(ids.map(modulo));
    if (r.error) { $('#unir-aviso').innerHTML = esc(r.error) + (r.giro ? ' <button data-a="agrupar" class="ed-primario">Agrupar ahora</button>' : ''); $('#unir-aviso').classList.add('ed-error'); aviso(r.error); return; }
    cambiar((d) => {
      const i = Math.min(...ids.map((id) => d.modulos.findIndex((m) => m.id === id)));
      d.modulos = d.modulos.filter((m) => !ids.includes(m.id));
      d.modulos.splice(i, 0, r.modulo);
    });
    sel = { tipo: 'modulo', m: r.modulo.id }; render();
    aviso(`Unidos en «${r.modulo.nombre}» (${cm(r.modulo.ancho)} cm). ${r.aviso || ''} Ctrl+Z deshace.`);
    return;
  }
  if (b.dataset.a === 'borrar-multi') { const ids = sel.ids; cambiar((d) => { d.modulos = d.modulos.filter((m) => !ids.includes(m.id)); }); sel = null; render(); return; }
  if (b.dataset.a === 'eliminar-muro' || b.dataset.a === 'restaurar-muro') {
    const i = sel.i, oculto = b.dataset.a === 'eliminar-muro', n = murosContorno(modelo.espacio);
    if (oculto && i >= n) { cambiar((d) => { d.espacio.tramos.splice(i - n, 1); }); sel = null; render(); return; } // muro suelto: se borra (Ctrl+Z lo trae)
    cambiar((d) => { metaMuro(d.espacio, i).oculto = oculto; });
    return;
  }
  if (b.dataset.a === 'borrar-medida') { borrarSel(); return; }
  if (b.dataset.a === 'desf-add' || b.dataset.a === 'desf-vano') {
    const i = sel.i, w = murosDe(modelo.espacio).find((x) => x.i === i), vs = (w?.vanos || []).filter(Boolean);
    const v0 = b.dataset.a === 'desf-vano' ? (vs.find((q) => q.tipo === 'ventanal') || [...vs].sort((p, q) => (+p.desde || 0) - (+q.desde || 0))[0]) : null;
    cambiar((d) => { const t = metaMuro(d.espacio, i); (t.desfases ||= []).push({ id: uid('f'), desde: v0 ? Math.round(+v0.desde || 0) : 0, hasta: Math.round(w?.largo || 0), cm: 3 }); });
    return;
  }
  if (b.dataset.a.startsWith('desf-del:')) { const i = sel.i, j = +b.dataset.a.slice(9); cambiar((d) => { metaMuro(d.espacio, i).desfases?.splice(j, 1); }); return; }
  if (b.dataset.a === 'invertir-muro') { const i = sel.i; cambiar((d) => { const t = metaMuro(d.espacio, i); t.invertir = !t.invertir; }); return; }
  if (b.dataset.a === 'borrar-muros') {
    if (confirm('¿Borrar todos los muros del espacio?')) { cambiar((d) => { d.espacio = { ...(d.espacio || {}), puntos: [], muros: [], tramos: [], cerrado: false }; }); sel = null; render(); }
    return;
  }
  if (b.dataset.a === 'girar-' || b.dataset.a === 'girar+') { girarConAviso(modulo(sel.m), b.dataset.a === 'girar-' ? 90 : -90); return; }
  const m = modulo(sel.m), a = b.dataset.a;
  if (a === 'duplicar') {
    const c = JSON.parse(JSON.stringify(m)); c.id = uid(); c.x = +m.x + +m.ancho; c.nombre = m.nombre + ' (copia)'; delete c.union;
    c.tiradores.forEach((t) => { t.id = uid('t'); });
    cambiar((d) => d.modulos.push(c)); sel = { tipo: 'modulo', m: c.id }; render(); return;
  }
  if (a.startsWith('esq-sol:')) { // elegir la solución; si las medidas eran las sugeridas, pasan a las de la nueva
    const k = a.slice(8);
    let av = [];
    cambiar(() => { av = cambiarTipoConVecinos(modelo, m, k); });
    aviso((k ? `«${m.nombre}»: ${SOLUCIONES[k].nombre}.` : `«${m.nombre}» queda sin solución (se ve el «?» rojo).`) + (av.length ? ` ${av.join('; ')}.` : ''));
    return;
  }
  if (a.startsWith('tapa-ok:')) { const t = tapasFijas(m).find((x) => x.l === a.slice(8)); if (t) cambiar(() => { if (t.ok) delete m[`tapa_ok_${t.l}`]; else m[`tapa_ok_${t.l}`] = t.ancho; }); return; }
  if (a === 'esq-trap-' || a === 'esq-trap+') { cambiar(() => { m.repisas_trap = Math.max(0, Math.min(4, repisasTrap(m) + (a === 'esq-trap+' ? 1 : -1))); }); return; } // repisas del trapecio (space corner)
  if (a.startsWith('union:')) { const [, l, id, q] = a.split(':'); let r = {}; cambiar(() => { r = unirCompartimentos(modelo, m, l, id, q); }); aviso(r.error || r.aviso); return; }
  if (a === 'union-separar') { cambiar(() => separarCompartimentos(modelo, m)); aviso('Compartimentos separados: cada space corner vuelve a tener su costado y su puerta. Ctrl+Z lo deshace.'); return; }
  if (a === 'union-ir') { const o = m.union && modulo(m.union.con); if (o) { sel = { tipo: 'modulo', m: o.id }; render(); } return; }
  if (a.startsWith('esq-sec:')) { let r = {}; cambiar(() => { r = agregarSeccion(modelo, m, a.slice(8) === 'b' ? 'b' : 'a'); }); if (r.error) aviso(r.error); else { sel = { tipo: 'modulo', m: r.id }; render(); aviso(r.aviso); } return; }
  if (a.startsWith('esq-brazo:')) { armarBrazoEd(m, a.slice(10)); return; }
  if (a.startsWith('esq-sec-ver:')) { const ax = modelo.modulos.find((x) => x.anexo?.esq === m.id && x.anexo.lado === a.slice(12)); if (ax) { sel = { tipo: 'modulo', m: ax.id }; render(); } return; }
  if (a === 'esq-rep-' || a === 'esq-rep+') { cambiar(() => { m.repisas_l = Math.max(0, Math.min(4, repisasL(m) + (a === 'esq-rep+' ? 1 : -1))); }); return; } // repisas en L del 2a (se reparten parejo)
  if (a === 'esq34-entrar') { entrar34(m); return; }
  if (a === 'esq34-salir') { salir34(); props(); return; }
  if (a.startsWith('esq34:')) { alternar34.boton = true; alternar34(a.slice(6)); alternar34.boton = false; return; }
  if (a.startsWith('union-cub:')) { const v = a.slice(10) === '45' ? '45' : '90'; cambiar((d) => { d.union_cubierta = v; }); aviso(`Unión de la cubierta en el rincón: ${v}°.`); return; }
  if (a === 'esq-sugerido') { const s1 = medidasSugeridas(m); let av = []; cambiar(() => { av = ajustarEsquineroConVecinos(modelo, m, s1); }); if (av.length) aviso(av.join('; ') + '.'); return; }
  if (a === 'quitar-seccion-esq' || (a === 'borrar-modulo' && m.anexo)) { quitarSeccionEsq(m); return; }
  if (a === 'borrar-modulo') { cambiar((d) => { d.modulos = d.modulos.filter((x) => x.id !== m.id); }); sel = null; render(); return; }
  if (a === 'div-h') { const c = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila); cambiar(() => dividirH(m, sel.col, sel.fila, c.y)); return; }
  if (a === 'div-v') { const c = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila); const s = { ...sel }; cambiar(() => dividirV(m, s.col, s.fila, c.x)); sel = trasCortar(m, s.col, s.fila); render(); return; }
  if (a === 'unir-abajo') { cambiar(() => unirAbajo(m, sel.col, sel.fila)); return; }
  if (a === 'unir-der') { const u = ubicar(m, sel.col, sel.fila); cambiar(() => (u?.padre ? unirPartes(m, sel.col, u.idPadre, u.parte) : unirDerecha(m, sel.col))); sel = { tipo: 'modulo', m: m.id }; render(); return; }
  if (/^rep[+-]/.test(a)) { // 'rep+' / 'rep-' en la sección elegida, o 'rep+@col@fila' desde el panel del mueble
    const [, signo, cc, ff] = /^rep([+-])(?:@(\d+)@(\d+))?$/.exec(a) || [];
    if (!signo) return;
    const col = cc != null ? +cc : sel.col, fila = ff != null ? +ff : sel.fila;
    const fr = frenteDe(m, col, fila); if (!fr) return;
    const rincon = esquineroDelRincon(modelo, m, col, fila);
    if (rincon) { // puerta del rincón del space corner: son las repisas del trapecio
      const antes = repisasTrap(rincon), ahora = Math.max(0, Math.min(4, antes + (signo === '+' ? 1 : -1)));
      if (ahora === antes) return aviso(`El trapecio lleva de 0 a 4 repisas.`);
      cambiar(() => { rincon.repisas_trap = ahora; });
      aviso(`Repisas del trapecio: ${ahora}. Ábrelas tocando la puerta${!rincon.union && !rincon.brazo_b ? ' (valen para los 2 lados del esquinero)' : ''}. Ctrl+Z deshace.`);
      return;
    }
    const n = celdas(m).find((k) => k.col === col && k.fila === fila)?.repisas || 0;
    cambiar(() => { fr.repisas = Math.max(0, Math.min(12, n + (signo === '+' ? 1 : -1))); });
    if (signo === '+' && !capas.repisas && fr.tipo !== 'abierto') aviso('Repisa agregada detrás de la puerta. Activa Capas → Repisas para verla punteada.');
    return;
  }
  if (a === 'quitar-soporte') { cambiar(() => { m.quitar = [...new Set([...(m.quitar || []), 'soporte'])]; }); sel = { tipo: 'modulo', m: m.id }; render(); aviso(`Se quitó el soporte delantero de «${m.nombre}». Se restaura desde el panel del mueble o con Ctrl+Z.`); return; }
  if (a === 'quitar-pieza') { sel = { tipo: 'pieza', m: m.id, p: sel.p }; borrarSel(); return; }
  if (a === 'quitar-repisa') { borrarSel(); return; }
  if (a.startsWith('rep-tipo:')) { // repisa fija o móvil (dueño, 2026-11-25)
    const s = { ...sel }, fr = frenteDe(m, s.col, s.fila); if (!fr) return;
    cambiar(() => { fr.repisas_tipo = { ...(fr.repisas_tipo || {}), [s.i]: a.slice(9) }; });
    sel = s; render(); return;
  }
  if (a.startsWith('parte:')) { sel = { ...sel, parte: +a.slice(6) }; render(); return; }
  if (a.startsWith('cortar:')) { cortarCostado(a.slice(7)); return; }
  if (a === 'quitar-placa') { quitarPlaca(sel.m, sel.id); return; }
  if (a === 'borrar-parte') { borrarParte(); return; }
  if (a === 'unir-costado') { const p = sel.p; cambiar(() => { delete m.partes[p]; if (!Object.keys(m.partes).length) delete m.partes; }); sel = { tipo: 'pieza', m: m.id, p }; render(); return; }
  if (a === 'aislar-grupo') { aisladoG = true; aislado = m.id; if (vista !== '3d') setVista('3d'); aislado = m.id; render(); encuadrar(true); verLado(m, 'frente'); aviso(`Solo el grupo «${m.grupo_nombre || 'Mueble en L'}»: toca cualquier mueble para editarlo. Esc vuelve al proyecto.`); return; }
  if (a === 'aislar') { aislarMueble(m); return; }
  if (a === 'aislar-plano' || a === 'aislar-3d' || a === 'aislar-planta') { const id = aislado, v = a === 'aislar-plano' ? 'frente' : a === 'aislar-3d' ? '3d' : 'planta'; pan2d.frente = [0, 0]; pan2d.planta = [0, 0]; zoom = 1; setVista(v); aislado = id; render(); encuadrar(true); dibujarPlano(); if (v === '3d') verLado(m, 'frente'); return; }
  if (a === 'aislar-salir') { salirAislado(); return; }
  if (a === 'abrir-todo') { abrirTodoEd(); return; }
  if (a === 'rinc-jaula' || a === 'rinc-escondidos') { alternarRincon(modulo(sel?.m), a === 'rinc-jaula'); return; }
  if (a === 'cerrar-todo') { cerrarTodoEd(); return; }
  if (a.startsWith('lado:')) { verLado(m, a.slice(5)); return; }
  if (accionLuz(a, m)) return;
  if (a === 'barra-desayuno') { const lado = sel.cara && sel.cara !== 'frente' ? sel.cara : 'atras'; cambiar(() => { m[`vuelo_${lado}`] = 60; }); aviso('Cubierta con 60 cm de vuelo para sentarse. Ajusta la medida en el panel o arrastrando el borde en Planta.'); return; }
  if (a === 'ver-abajo') { setVista('inferior'); render(); return; }
  if (a === 'zocalo-centrar') { const z = marcoZocalo(m), v = r1((z.izq + z.der) / 2); cambiar(() => { m.zocalo_izq = v; m.zocalo_der = v; }); return; }
  if (a === 'restaurar-piezas') { cambiar(() => { delete m.quitar; }); return; }
  if (a === 'ver-seccion') { sel = { tipo: 'frente', m: m.id, col: sel.col, fila: sel.fila }; render(); return; }
  if (a === 'quitar-material') { const d = claveDeSel(); if (d) cambiar(() => { delete m.materiales[d.k]; }); return; }
  if (a === 'ver-materiales') { $('.ed-tabs [data-tab="mat"]').click(); return; }
  if (a === 'cajon+' || a === 'cajon-') { // más o menos cajones que los del set: el grupo se reparte en partes iguales
    const u = ubicar(m, sel.col, sel.fila); if (!u || u.frente.tipo !== 'cajon') return;
    const g = grupoCajones(u.frentes, u.i), nuevo = g.n + (a === 'cajon+' ? 1 : -1);
    if (nuevo < 1) { aviso('Es el último cajón del grupo: para quitarlo cambia su tipo o bórralo.'); return; }
    if (g.alto / nuevo < MIN_FILA - .05) { aviso(`Con ${nuevo} cajones cada uno mediría ${cm(g.alto / nuevo)} cm de alto: el mínimo es ${MIN_FILA} cm.`); return; }
    if (u.frentes.length - g.n + nuevo > 99) return;
    const base = m.tiradores?.find((t) => t.col === sel.col && t.fila === sel.fila) || m.tiradores?.[0], f0 = u.frentes[g.i0];
    const color = m.materiales?.[`f|${sel.col}|${g.i0}`];
    const cada = Math.round(g.alto / nuevo * 10) / 10, nuevos = Array.from({ length: nuevo }, (_, i) => ({ ...f0, alto: i === nuevo - 1 ? Math.round((g.alto - cada * (nuevo - 1)) * 10) / 10 : cada }));
    cambiar(() => {
      reindexar(m, () => u.frentes.splice(g.i0, g.n, ...nuevos));
      if (color) nuevos.forEach((_, i) => { m.materiales = { ...(m.materiales || {}), [`f|${sel.col}|${g.i0 + i}`]: color }; });
      normalizar(m);
      if (base) nuevos.forEach((_, i) => rehacerTiradores(m, sel.col, g.i0 + i, base));
    });
    sel = { tipo: 'frente', m: m.id, col: sel.col, fila: Math.min(sel.fila, g.i0 + nuevo - 1) }; render();
    return;
  }
  if (a === 'hoja+' || a === 'hoja-') {
    const f = frenteDe(m, sel.col, sel.fila), w = +ubicar(m, sel.col, sel.fila).columna.ancho;
    const n = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila)?.hojas || 2, min = hojasMin(w);
    const nuevo = n + (a === 'hoja+' ? 1 : -1);
    if (nuevo < min) { aviso(nuevo < 2 ? 'Para una sola puerta cambia el tipo a «Puerta» (hasta 60 cm).' : `Con ${cm(w)} cm no puede tener menos de ${min} hojas: quedarían de más de ${MAX_HOJA} cm.`); return; }
    if (w / nuevo < 15) { aviso('Las hojas quedarían de menos de 15 cm.'); return; }
    cambiar(() => { f.hojas = nuevo; });
    return;
  }
  if (a === 'quitar-puerta') { cambiar(() => aplicarCampo(m, 'f.tipo', 'abierto', sel)); return; }
  if (a === 'repartir-puertas') {
    const n = Math.round(+$('#rp-n')?.value || 0), div = $('#rp-div')?.value || 'cada';
    if (n < 1) { aviso('Escribe cuántas puertas quieres.'); return; }
    const d = (+m.ancho - (n - 1) * GAP) / n;
    if (d > MAX_HOJA + .05) { aviso(`Con ${n} puertas cada una mediría ${cm(d)} cm: más de ${MAX_HOJA} cm daña las bisagras. Pon al menos ${Math.ceil((+m.ancho + GAP) / (MAX_HOJA + GAP))}.`); return; }
    if (d < 15) { aviso(`Con ${n} puertas cada una mediría ${cm(d)} cm: muy angostas (mínimo 15 cm).`); return; }
    const otros = m.columnas.some((c) => c.frentes.length > 1 || c.frentes.some((f) => f.tipo !== 'puerta' && f.tipo !== 'puerta_doble'));
    if (otros && !confirm(`«${m.nombre}» tiene cajones, secciones abiertas o varias filas. Al repartir en ${n} puertas iguales se reemplazan todos sus frentes. ¿Seguir? (Ctrl+Z deshace)`)) return;
    cambiar(() => {
      const t0 = (m.tiradores || [])[0];
      const b = { ...cuerpoDe(m).m }; repartirPuertas(b, n, div); m.columnas = b.columnas; delete m.puertas_manual; // vuelven a igualarse solas
      m.tiradores = t0 ? tiradoresPuertas(m, t0) : [];
    });
    const F = celdas(m).map((c) => medidaFrente(m, c)), w = F[0].hojas > 1 ? F[0].hoja : F[0].w;
    aviso(`${n} puertas iguales de ${cm(w)} × ${cm(F[0].h)} cm (medida final, con 3 mm de luz entre hojas). Cambia hacia dónde abre cada una con «Bisagra» al seleccionarla.`);
    return;
  }
  if (a === 'poner-puerta') { cambiar(() => aplicarCampo(m, 'f.tipo', +ubicar(m, sel.col, sel.fila).columna.ancho > MAX_HOJA ? 'puerta_doble' : 'puerta', sel)); return; }
  if (a === 'rincon-igualar') { const m = modulo(sel?.m); if (m) cambiar(() => { const no = igualarDelRincon(m, sel.col); if (no) aviso(no); }); render(); return; }
  if (a === 'brazo-una' || a === 'brazo-dos') {
    const { col, fila } = sel;
    cambiar(() => {
      const f = frenteDe(m, col, fila); delete f.hojas;
      if (a === 'brazo-una') Object.assign(f, { tipo: 'puerta', una: true, bisagra: m.anexo.fuera === 'izq' ? 'izquierda' : 'derecha' }); // abre desde afuera: el rincón queda abierto
      else delete f.una;
      normalizar(m); rehacerTiradores(m, col, fila);
    });
    return;
  }
  if (a === 'quitar-cubierta') { cambiar(() => { m.cubierta = false; }); sel = { tipo: 'modulo', m: m.id }; render(); return; }
  const t = m.tiradores.find((x) => x.id === sel.t);
  if (a === 'rot-' || a === 'rot+') cambiar(() => { t.rot = ((+t.rot || 0) + (a === 'rot+' ? -90 : 90) + 360) % 360; });
  if (a === 'centrar') cambiar(() => { t.dx = 0; t.dy = 0; });
  if (a === 'borrar-tirador') { cambiar(() => { m.tiradores = m.tiradores.filter((x) => x.id !== t.id); }); sel = null; render(); }
}
for (const id of ['#props', '#elemento']) { $(id).addEventListener('change', alCambiarPanel); $(id).addEventListener('click', alClicPanel); }

// Supr sobre una sección: se une con la de abajo (o la de arriba); si está sola en su parte, con la parte de al lado
function borrarSeccion(m, col, fila) {
  const u = ubicar(m, col, fila); if (!u) return;
  if (u.i < u.frentes.length - 1) unirAbajo(m, col, fila);
  else if (u.i > 0) unirAbajo(m, col, u.base + u.i - 1);
  else if (u.padre) unirPartes(m, col, u.idPadre, Math.min(u.parte, u.padre.columnas.length - 2));
  else unirDerecha(m, Math.max(0, col - (col === m.columnas.length - 1 ? 1 : 0)));
}
// ¿El mueble tiene una sola sección? (no hay con qué unirla)
function unaSeccion(m) { return m?.columnas?.length === 1 && m.columnas[0].frentes.length === 1 && !esSub(m.columnas[0].frentes[0]); }
// Quita la sección de un lado del esquinero (dueño, 2026-11-29): el space corner recupera su puerta lateral y en los demás
// tipos el lado se acorta (limpiarAnexos, dentro de cambiar). Queda elegido el esquinero y, si se veía solo, sigue así.
function quitarSeccionEsq(m) {
  const e = modulo(m.anexo.esq), lado = m.anexo.lado === 'b' ? 2 : 1, corner = e?.solucion === '3';
  if (aislado === m.id) aislado = e?.id || null;
  sel = e ? { tipo: 'modulo', m: e.id } : null;
  cambiar((d) => { d.modulos = d.modulos.filter((x) => x.id !== m.id); });
  aviso(m.anexo.brazo ? `Vuelve la puerta del esquinero en el lado ${lado}. Ctrl+Z trae el brazo de vuelta.` : `Se quitó la sección del lado ${lado}: ${corner ? 'la puerta lateral vuelve a ocupar ese espacio' : 'el lado se acorta'}. Ctrl+Z la trae de vuelta.`);
}
function borrarSel() {
  if (!sel) return;
  if (sel.tipo === 'frente' && unaSeccion(modulo(sel.m))) { // Supr sobre la única sección de un mueble
    const m = modulo(sel.m);
    if (m.anexo) quitarSeccionEsq(m); // es toda la sección del esquinero: se quita
    else aviso(`Es la única sección de «${m.nombre}»: no hay con qué unirla. Para dejarla sin puerta usa «Quitar puerta»; para quitar el mueble, tócalo en Capas y «Eliminar módulo».`);
    return;
  }
  if (sel.tipo === 'placa') { quitarPlaca(sel.m, sel.id); return; }
  if (sel.tipo === 'medida') { const id = sel.id; cambiar((d) => { d.medidas = (d.medidas || []).filter((x) => x.id !== id); }); sel = null; render(); aviso('Medida borrada (Ctrl+Z la trae de vuelta).'); return; }
  if (sel.tipo === 'objeto') { const id = sel.o; cambiar((d) => { d.objetos = (d.objetos || []).filter((o) => o.id !== id); }); sel = null; render(); return; }
  if (sel.tipo === 'multi') { const ids = sel.ids; cambiar((d) => { d.modulos = d.modulos.filter((m) => !ids.includes(m.id)); }); sel = null; render(); return; }
  if (sel.tipo === 'vano') { const s = { ...sel }; cambiar((d) => { const m = metaMuro(d.espacio, s.i); m.vanos = (m.vanos || []).filter((x) => x.id !== s.v); }); sel = null; render(); return; }
  if (sel.tipo === 'artefacto') { const s = { ...sel }; cambiar((d) => { const m = d.modulos.find((x) => x.id === s.m); m.artefactos = (m.artefactos || []).filter((x) => x.id !== s.a); }); sel = { tipo: 'cubierta', m: s.m }; render(); return; }
  if (sel.tipo === 'soporte') { // Supr sobre el soporte delantero: el mueble va sin él
    const m = modulo(sel.m); if (!m) return;
    cambiar(() => { m.quitar = [...new Set([...(m.quitar || []), 'soporte'])]; });
    aviso(`Se quitó el soporte delantero de «${m.nombre}». Se restaura desde el panel del mueble o con Ctrl+Z.`);
    sel = { tipo: 'modulo', m: m.id }; render(); return;
  }
  if (sel.tipo === 'pieza' && sel.parte != null) { borrarParte(); return; } // una parte del costado
  if (sel.tipo === 'pieza') { // Supr sobre la base, el techo, el fondo o un costado: el mueble va sin esa pieza
    const s = { ...sel }, m = modulo(s.m);
    if (!['piso', 'techo', 'fondo', 'izq', 'der'].includes(s.p)) return;
    cambiar(() => { m.quitar = [...new Set([...(m.quitar || []), s.p])]; });
    aviso(`Se quitó: ${NOMBRE_PIEZA[s.p].toLowerCase()} de «${m.nombre}». Se restaura desde el panel del mueble o con Ctrl+Z.`);
    sel = { tipo: 'modulo', m: m.id }; render(); return;
  }
  if (sel.tipo === 'repisa') { // Supr sobre una repisa: una menos en esa sección
    const s = { ...sel }, m = modulo(s.m), c = celdas(m).find((k) => k.col === s.col && k.fila === s.fila);
    cambiar(() => { frenteDe(m, s.col, s.fila).repisas = Math.max(0, (c?.repisas || 1) - 1); });
    sel = { tipo: 'frente', m: m.id, col: s.col, fila: s.fila }; render(); return;
  }
  if (sel.tipo === 'divhoja') { // Supr sobre la división entre hojas de una isla: se quita (3 mm de aire entre las hojas)
    const s = { ...sel }, m = modulo(s.m), fr = frenteDe(m, s.col, s.fila); if (!fr) return;
    cambiar(() => { fr.sin_div = [...new Set([...(fr.sin_div || []), s.i])].sort((a, b) => a - b); });
    sel = { tipo: 'frente', m: m.id, col: s.col, fila: s.fila }; render(); aviso('División quitada: las hojas quedan con 3 mm de aire. Ctrl+Z la trae de vuelta.'); return;
  }
  if (sel.tipo === 'div') { // Supr sobre una división: las dos secciones quedan en una
    const s = { ...sel }, m = modulo(s.m);
    const corta = s.dir === 's' && leerDivision(s.col);
    cambiar(() => (corta ? unirPartes(m, corta.col, corta.fila, corta.i) : s.dir === 'v' ? unirDerecha(m, s.col) : unirAbajo(m, s.col, s.fila)));
    sel = { tipo: 'modulo', m: m.id }; render(); return;
  }
  if (sel.tipo === 'suelo' || (sel.tipo === 'muro' && sel.z != null)) { const s = alcanceSel(); cambiar((d) => quitarAcabado(s, d)); aviso(`Material quitado de ${nombreAlcance(s)}. Ctrl+Z lo trae.`); return; }
  if (sel.tipo === 'muro') { // Supr sobre un muro: se elimina solo ese muro (del contorno se puede restaurar; el suelto se borra)
    const i = sel.i, n = murosContorno(modelo.espacio);
    if (i >= n) { cambiar((d) => { d.espacio.tramos.splice(i - n, 1); }); sel = null; render(); return; }
    cambiar((d) => { metaMuro(d.espacio, i).oculto = true; });
    return;
  }
  const m = modulo(sel.m);
  if (m?.anexo && (sel.tipo === 'modulo' || sel.tipo === 'cuerpo')) { quitarSeccionEsq(m); return; }
  if (sel.tipo === 'tirador') cambiar(() => { m.tiradores = m.tiradores.filter((x) => x.id !== sel.t); });
  else if (sel.tipo === 'modulo' || sel.tipo === 'cuerpo') cambiar((d) => { d.modulos = d.modulos.filter((x) => x.id !== m.id); });
  else if (sel.tipo === 'frente') cambiar(() => borrarSeccion(m, sel.col, sel.fila));
  else if (sel.tipo === 'cubierta') cambiar(() => { m.cubierta = false; });
  else if (sel.tipo === 'zocalo') { if (sel.cara && materialCaraZocalo(zocaloDe(m).m, sel.cara)) quitarDelZocalo(m, sel.cara); else cambiar(() => { m.zocalo = 0; }); } // Supr: primero la placa elegida
  sel = null; render();
}

// ===================== barra superior, vistas y herramientas =====================
function setVista(v) {
  const salia34 = !!v34;
  v34 = null; // cualquier botón de vista (también 3D) sale de la vista 3/4: vuelven la cubierta y la cámara libre
  if (v === 'inferior') { aislado = null; aisladoG = false; } // «Ver solo este mueble» sigue en 3D, Frente y Planta (para medir)
  vista = v;
  $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
  lienzo.classList.toggle('frente', v === 'frente');
  lienzo.classList.toggle('planta', v === 'planta');
  lienzo.classList.toggle('inferior', v === 'inferior');
  if (pad2d) pad2d.hidden = !(v === 'planta' || v === 'frente'); // flechas para mover la vista
  planta.cancelar();
  if (v === 'frente') { st.lock(true); st.limits(-89, 89); st.ortho(true); st.set(0, 0); if (herr === 'muros') setHerr('sel'); }
  else if (v === 'planta') { st.lock(true); st.limits(-90, 90); st.ortho(true); st.set(-90, 0); if (herr.startsWith('div') && herr !== 'div-v') setHerr('sel'); } // en Planta solo se dibujan divisiones rectas: «Dividir |»
  else if (v === 'inferior') { st.lock(true); st.limits(-90, 90); st.ortho(true); st.set(90, 0); if (herr !== 'sel') setHerr('sel'); }
  else { st.lock(false); st.limits(-70, INCLINA); st.ortho(true); st.set(-30, -34); if (herr !== 'sel') setHerr('sel'); }
  render({ panel: salia34 }); // al salir de la vista 3/4 el panel vuelve a mostrar «Ver por dentro»
  encuadrar(true); dibujarPlano();
  referencias.pintarPanel();
  estadoEl.textContent = ayuda();
}
function setHerr(h) {
  herr = h;
  if ((h === 'muros' || h === 'dibujar') && aislado && vista === 'planta') { aislado = null; aisladoG = false; render({ panel: false }); } // dibujar muros o módulos es del proyecto completo
  $$('[data-herr]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.herr === h)));
  lienzo.className = lienzo.className.replace(/\bh-\S+/g, '').trim() + ` h-${h}`;
  // Cada herramienta trabaja en su vista: muros en Planta, divisiones en Frente; dibujar módulo en ambas.
  medF = null; cursorF = null; planta.cancelar?.();
  if (h.startsWith('div') && (sel?.tipo === 'muro' || sel?.tipo === 'vano') && murosDe(modelo.espacio)[sel.i] && !murosDe(modelo.espacio)[sel.i].oculto && muroFrente !== sel.i) {
    muroFrente = sel.i; opcionesMuroFrente(); if (vista === 'frente') { render(); encuadrar(true); } // dividir el muro elegido
  }
  const necesita = h === 'muros' ? 'planta' : h === 'div-v' && vista === 'planta' ? null : h.startsWith('div') ? 'frente' : (h === 'dibujar' || h === 'medir') && vista === '3d' ? (h === 'medir' ? 'planta' : 'frente') : null;
  if (necesita && vista !== necesita && !(h.startsWith('div') && aislado && vista === '3d')) setVista(necesita); // en el 3D de «Ver solo este mueble» se divide ahí mismo
  estadoEl.textContent = ayuda();
}
function ayuda() {
  if (vista === 'planta' && herr === 'div-v') return 'Dibujar división: clic dentro del módulo, donde va la línea recta (imán a la mitad); corta solo la sección donde haces clic · Esc o V vuelve a seleccionar';
  if (vista === '3d' && herr.startsWith('div')) return `Clic en una puerta o cajón para dividirlo en ${herr === 'div-v' ? 'columnas' : 'filas'} donde tocas (imán a la mitad) · Esc o V vuelve a seleccionar`;
  if (vista === '3d') return 'Arrastra para girar · clic para seleccionar · rueda para acercar';
  if (vista === 'planta' && aislado) return 'Planta de un solo mueble: Huincha para medir · «Dividir |» para dibujar divisiones rectas · arrastra una solución del panel de sets sobre el mueble · Esc vuelve al proyecto';
  if (vista === 'inferior') return 'Vista desde abajo · arrastra un lado del zócalo para cambiar su retiro, o el centro para moverlo · clic en una cota para escribirla';
  if (vista === 'planta') return {
    sel: 'Arrastra un mueble para moverlo (imán a los muros, Alt sin imán) · R gira · clic en una cota para escribirla · clic derecho y arrastrar (o Espacio) mueve la vista',
    dibujar: 'Arrastra para dibujar la huella de un mueble (ancho × fondo)',
    muros: 'Clic en un punto y clic en otro: queda un muro (90°; Mayús libre). Si empiezas o terminas en la punta de otro muro, se unen · Esc cancela',
    medir: 'Huincha: clic en un punto y clic en otro (se pega a la línea más cercana de un mueble o muro) · clic derecho sobre una medida y Supr la borra',
  }[herr] || '';
  return {
    sel: 'Clic selecciona · arrastra divisores y tiradores · clic derecho y arrastrar (o Espacio) mueve la vista',
    dibujar: 'Arrastra para dibujar un módulo (se apoya en el piso si empiezas cerca)',
    'div-v': 'Clic en un frente para dividirlo en columnas, o en el muro para cortarlo en zonas de material (imán a la mitad)',
    'div-h': 'Clic en un frente para dividirlo en filas, o en el muro para cortarlo en zonas de material (imán a la mitad)',
    medir: 'Huincha: clic en un punto y clic en otro (se pega a la línea más cercana de un mueble) · clic derecho sobre una medida y Supr la borra',
  }[herr];
}
function aviso(t) { estadoEl.textContent = t; }

$$('[data-vista]').forEach((b) => b.addEventListener('click', () => setVista(b.dataset.vista)));
// «Solo mueble» junto a las vistas (dueño, 2026-12-10): el mismo «Ver solo este mueble», siempre a mano; otro clic vuelve
$('#btn-solo').addEventListener('click', () => {
  if (aislado) { salirAislado(); return; }
  const m = sel?.m && modulo(sel.m);
  if (!m || m.artefacto) { aviso('Toca primero un mueble y después «Solo mueble».'); return; }
  if (v34 || vista === 'inferior') setVista('3d');
  aislarMueble(m);
});
$$('[data-herr]').forEach((b) => b.addEventListener('click', () => setHerr(b.dataset.herr)));
$('#capas').addEventListener('change', (e) => {
  const c = e.target.dataset.capa; if (!c) return;
  capas[c] = e.target.checked;
  if (c === 'noche') { st.noche(capas.noche ? .62 : 0); return; } // solo cambia la sombra de las caras
  render();
});
$('#nombre').addEventListener('change', (e) => cambiar(() => { modelo.nombre = e.target.value.trim() || 'Sin nombre'; }));

// Secciones del panel izquierdo: plegables, recuerda cuáles quedaron abiertas (solo en este navegador)
// Panel izquierdo plegable (dueño, 2026-11-28): se comprime hacia su lado y deja una franja para volver a abrirlo
function plegarIzquierda(cerrado) {
  const b = $('#izq-plegar'); $('.ed-main').classList.toggle('izq-cerrado', cerrado);
  b.setAttribute('aria-expanded', String(!cerrado)); b.title = cerrado ? 'Mostrar el panel de capas' : 'Ocultar este panel';
  b.querySelector('.ico').textContent = cerrado ? '›' : '‹'; b.querySelector('.txt').textContent = cerrado ? 'Capas' : 'Ocultar';
  $('#elem-abrir').hidden = !cerrado || $('#sec-elemento').hidden;
}
$('#elem-abrir').addEventListener('click', (e) => { e.stopPropagation(); abrirElemento(); });
$('#izq-plegar').addEventListener('click', () => {
  const cerrado = !$('.ed-main').classList.contains('izq-cerrado'); plegarIzquierda(cerrado);
  try { localStorage.setItem('dm-editor-izq', cerrado ? '1' : '0'); } catch (e) {}
  setTimeout(() => { render({ panel: false }); encuadrar(true); dibujarPlano(); }, 260); // el dibujo toma el espacio nuevo
});
try { if (localStorage.getItem('dm-editor-izq') === '1') plegarIzquierda(true); } catch (e) {}
// Panel derecho: se ensancha o angosta arrastrando su borde izquierdo (dueño, 2026-11-28)
const ANCHO_DER = 280;
function ponerAnchoDer(px) {
  const w = Math.round(Math.max(240, Math.min(px, 680, innerWidth * .6))); $('.ed-main').style.setProperty('--der', `${w}px`); $('#der-ancho').setAttribute('aria-valuenow', String(w)); return w;
}
const redibujarAncho = (w) => { try { localStorage.setItem('dm-editor-der', String(w)); } catch (e) {} setTimeout(() => { render({ panel: false }); encuadrar(true); dibujarPlano(); }, 60); };
$('#der-ancho').addEventListener('pointerdown', (e) => {
  if (e.button > 0) return; e.preventDefault();
  const asa = e.currentTarget, main = $('.ed-main'); let w = $('.ed-der').offsetWidth; const x0 = e.clientX, w0 = w;
  main.classList.add('ajustando');
  const mover = (ev) => { w = ponerAnchoDer(w0 + x0 - ev.clientX); };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar); main.classList.remove('ajustando'); asa.blur(); redibujarAncho(w); };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
});
$('#der-ancho').addEventListener('dblclick', () => redibujarAncho(ponerAnchoDer(ANCHO_DER)));
$('#der-ancho').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); e.stopPropagation(); // las flechas ensanchan el panel, no mueven muebles
  redibujarAncho(ponerAnchoDer($('.ed-der').offsetWidth + (e.key === 'ArrowLeft' ? 20 : -20)));
});
try { const w = +localStorage.getItem('dm-editor-der'); if (w) ponerAnchoDer(w); } catch (e) {}
// Columnas plegables (dueño, 2026-12-09): el ancho del panel es la suma de sus columnas (abiertas 260, cerradas 38) y las
// columnas se reordenan arrastrando su título; el orden queda en este navegador («↺» vuelve al de partida)
const izqEl = $('.ed-izq'), secciones = () => [...izqEl.querySelectorAll(':scope > .ed-sec')], ORDEN_PARTIDA = secciones().map((d) => d.dataset.sec);
let izqTimer = 0;
const ANCHO_SEC = 260, anchoSec = (d) => Math.round(+d.dataset.w || ANCHO_SEC);
function ponerAnchoSec(d, px, guardar = false) {
  const w = Math.round(Math.max(200, Math.min(px, 560))); d.dataset.w = String(w); d.style.setProperty('--w', `${w}px`);
  if (guardar) try { localStorage.setItem(`dm-editor-secw:${d.dataset.sec}`, String(w)); } catch (e) {}
  anchoIzq(); return w;
}
function anchoIzq() {
  const main = $('.ed-main'); if (main.classList.contains('izq-cerrado')) return;
  const w = 34 + secciones().filter((d) => !d.hidden).reduce((t, d) => t + (d.open ? anchoSec(d) + 6 : 38), 0);
  main.style.setProperty('--izq', `${Math.min(w, Math.round(innerWidth * .65))}px`);
  clearTimeout(izqTimer); izqTimer = setTimeout(() => { render({ panel: false }); encuadrar(true); dibujarPlano(); }, 260); // el dibujo toma el espacio nuevo
}
function ponerOrden(lista) {
  const todos = secciones(), claves = [...lista.filter((k) => todos.some((d) => d.dataset.sec === k)), ...todos.map((d) => d.dataset.sec).filter((k) => !lista.includes(k))];
  for (const k of claves) { const d = todos.find((x) => x.dataset.sec === k); izqEl.append(...[d, d.asa].filter(Boolean)); } // cada columna lleva su asa de ancho
}
try { ponerOrden(JSON.parse(localStorage.getItem('dm-editor-izq-orden')) || []); } catch (e) {}
const guardarOrden = () => { try { localStorage.setItem('dm-editor-izq-orden', JSON.stringify(secciones().map((d) => d.dataset.sec))); } catch (e) {} };
let arrastrada = null;
const limpiarDestino = () => secciones().forEach((d) => d.classList.remove('destino-antes', 'destino-despues'));
for (const d of secciones()) {
  try { const v = localStorage.getItem(`dm-editor-sec:${d.dataset.sec}`); if (v) d.open = v === '1'; const w = +localStorage.getItem(`dm-editor-secw:${d.dataset.sec}`); if (w) { d.dataset.w = String(w); d.style.setProperty('--w', `${w}px`); } } catch (e) {}
  const asa = document.createElement('span'); asa.className = 'ed-sec-asa'; asa.tabIndex = 0; asa.setAttribute('role', 'separator'); asa.setAttribute('aria-orientation', 'vertical');
  asa.title = 'Arrastra para ensanchar o angostar esta columna · doble clic: ancho de partida'; d.after(asa); d.asa = asa;
  asa.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; e.preventDefault(); const main = $('.ed-main'), x0 = e.clientX, w0 = d.getBoundingClientRect().width - 24; main.classList.add('ajustando');
    const mover = (ev) => ponerAnchoSec(d, w0 + ev.clientX - x0);
    const soltar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); main.classList.remove('ajustando'); ponerAnchoSec(d, anchoSec(d), true); asa.blur(); };
    addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  });
  asa.addEventListener('dblclick', () => { try { localStorage.removeItem(`dm-editor-secw:${d.dataset.sec}`); } catch (e) {} ponerAnchoSec(d, ANCHO_SEC); });
  asa.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); e.stopPropagation(); ponerAnchoSec(d, anchoSec(d) + (e.key === 'ArrowRight' ? 20 : -20), true); });
  d.addEventListener('toggle', () => {
    try { localStorage.setItem(`dm-editor-sec:${d.dataset.sec}`, d.open ? '1' : '0'); } catch (e) {}
    anchoIzq(); if (d.open) setTimeout(() => d.scrollIntoView({ inline: 'nearest', block: 'nearest' }), 250);
  });
  const t = d.querySelector(':scope > summary'); t.draggable = true;
  t.addEventListener('dragstart', (e) => { arrastrada = d; d.classList.add('arrastrando'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', d.dataset.sec); });
  t.addEventListener('dragend', () => { arrastrada?.classList.remove('arrastrando'); limpiarDestino(); arrastrada = null; });
  d.addEventListener('dragover', (e) => {
    if (!arrastrada || arrastrada === d) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const r = d.getBoundingClientRect(), antes = e.clientX < r.left + r.width / 2; limpiarDestino(); d.classList.add(antes ? 'destino-antes' : 'destino-despues');
  });
  d.addEventListener('drop', (e) => {
    if (!arrastrada || arrastrada === d) return; e.preventDefault();
    const antes = d.classList.contains('destino-antes'); limpiarDestino(); izqEl.insertBefore(arrastrada, antes ? d : d.asa.nextSibling); izqEl.insertBefore(arrastrada.asa, arrastrada.nextSibling); guardarOrden();
  });
}
$('#izq-orden').addEventListener('click', () => { ponerOrden(ORDEN_PARTIDA); try { localStorage.removeItem('dm-editor-izq-orden'); } catch (e) {} });
try { ponerOrden(JSON.parse(localStorage.getItem('dm-editor-izq-orden')) || []); } catch (e) {} // (las asas ya existen: se vuelve a acomodar)
new MutationObserver(anchoIzq).observe($('#sec-elemento'), { attributes: true, attributeFilter: ['hidden'] }); // «Elemento» aparece al elegir una puerta
addEventListener('resize', anchoIzq);
anchoIzq();
const selMel = $('#melamina');
function pintarSelMel() {
  selMel.innerHTML = enVenta().map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}${x.marca ? '' : ` · ${esc(x.linea || '')}`}</option>`).join('');
  selMel.value = modelo.frente || '';
}
pintarSelMel();
pintarColores();
selMel.addEventListener('change', () => { if (!$('#tab-mat').hidden) pintarMateriales(); });
selMel.addEventListener('change', () => { const antes = coloresUsados(modelo); cambiar(() => { modelo.frente = selMel.value; }); trasColor(antes, selMel.value); });

$('.ed-acciones').addEventListener('click', (e) => {
  const a = e.target.closest('[data-acc]')?.dataset.acc; if (!a) return;
  if (a === 'deshacer') deshacer();
  if (a === 'rehacer') rehacer();
  if (a === 'encuadrar') { zoom = 1; st.resetPan(); pan2d.planta = [0, 0]; pan2d.frente = [0, 0]; encuadrar(true); dibujarPlano(); }
  if (a === 'respaldos') abrirRespaldos();
  if (a === 'despiece') abrirDespiece();
  if (a === 'plano') abrirPlano();
  if (a === 'nuevo' && confirm('¿Empezar un modelo vacío? El actual se puede recuperar con Deshacer o en «Respaldos».') && (respaldar(proyActual?.id, JSON.parse(JSON.stringify(modelo)), 'antes de «Nuevo»'), true)) { cambiar((d) => { d.modulos = []; d.nombre = 'Nuevo modelo'; }); sel = null; setVista('frente'); setHerr('dibujar'); }
  if (a === 'exportar') exportar();
  if (a === 'importar') $('#archivo').click();
});
// Ventana «Plano técnico»: planta general y un frente por mueble con cotas, para imprimir o mandar a fabricar
function abrirPlano() {
  let dlg = $('#dlg-plano');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'ed-dlg ed-dlg-ancho'; dlg.id = 'dlg-plano';
    dlg.innerHTML = '<div class="ed-dlg-cab"><h2>Plano técnico</h2><div class="ed-dlg-acc"><button data-plano-print>Imprimir / PDF</button><button data-cerrar aria-label="Cerrar">✕</button></div></div><div class="ed-dlg-cuerpo"></div>';
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-cerrar]')) dlg.close();
      if (e.target.closest('[data-plano-print]')) imprimirPlano();
    });
    document.body.append(dlg);
  }
  dlg.querySelector('.ed-dlg-cuerpo').innerHTML = planoHTML(modelo, { titulo: proyActual?.raw?.titulo ? `Plano técnico · ${proyActual.raw.titulo}` : 'Plano técnico' });
  dlg.showModal();
}
function imprimirPlano() {
  const doc = $('#dlg-plano .plano-doc')?.outerHTML; if (!doc) return;
  const w = window.open('', '_blank'); if (!w) { aviso('Permite las ventanas emergentes para imprimir el plano.'); return; }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Plano técnico</title><style>
    body { font-family: system-ui, sans-serif; margin: 24px; color: #111; }
    .plano-cab h2 { margin: 0 0 2px; } .plano-cab p { margin: 0 0 16px; color: #555; font-size: 13px; }
    .plano-mueble { margin: 0 0 26px; page-break-inside: avoid; } .plano-mueble h3 { margin: 0 0 6px; font-size: 15px; } .plano-mueble small { color: #666; font-weight: 400; }
    .plano-svg { width: 100%; max-height: 640px; height: auto; }
    .plano-svg .pieza { fill: #f4f1ea; stroke: #222; stroke-width: .6; } .plano-svg .zocalo { fill: #ddd6c8; stroke: #222; stroke-width: .5; }
    .plano-svg .frente { fill: none; stroke: #444; stroke-width: .5; } .plano-svg .div { stroke: #222; stroke-width: .8; }
    .plano-svg .muro { stroke: #222; stroke-width: 3; stroke-linecap: square; } .plano-svg .mueble { fill: #f4f1ea; stroke: #333; stroke-width: .8; } .plano-svg .frente-m { stroke: #b4322e; stroke-width: 1.6; }
    .plano-svg .et { font: 4px system-ui, sans-serif; fill: #333; } .plano-svg .et.chico { font-size: 3.2px; fill: #777; }
    .plano-svg .cota line { stroke: #b4322e; stroke-width: .4; } .plano-svg .cota text { font: 3.6px system-ui, sans-serif; fill: #b4322e; }
  </style></head><body>${doc}</body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
}
// Ventana «Lista de materiales»: lo que se publica con el proyecto y con lo que el Worker calcula el precio
function abrirDespiece() {
  if (nuevoCanto()) guardar();
  const d = despiece(modelo);
  const nombreMat = (k) => (k === 'frente' ? `Melamina de frentes (${nombreMaterial(modelo.frente) || 'la que elija el cliente'})` : nombreMaterial(k) || k);
  // Tapacanto: con los rollos de Imperial cargados, por color se muestra el ancho y espesor elegidos, los rollos enteros
  // que hay que pedir (con su SKU) y su valor; lo que no tiene color asignado sigue por metro como antes.
  const filasTapacanto = (piezas) => {
    const grupos = cantosPorColor(modelo, piezas);
    const filaVieja = (t) => `<tr><td>Tapacanto ${esc(t.color === 'frente' ? nombreMat('frente') : nombrePieza(t.color))} de ${textoMm(t.mm)} mm</td><td class="num">${t.m.toFixed(1)} m${sinPrecioCanto(t) ? ` · sin precio propio: se cobra como el de ${t.tono === 'blanco' ? '0,45' : '1'} mm` : ''}</td></tr>`;
    if (!hayRollos(cfgTapa)) return grupos.map(filaVieja).join('');
    const porColor = new Map(), resto = [];
    for (const t of grupos) {
      const id = t.color === 'frente' ? modelo.frente : t.color;
      if (catImperial && conReglaNueva(modelo, cfgTapa, id)) { const k = `${id}|${t.mm}`, g = porColor.get(k) || { col: k, id, m: 0, mm: t.mm }; g.m += t.m; porColor.set(k, g); continue; }
      const col = colorTapacanto(cfgTapa, id);
      if (!col) { resto.push(t); continue; }
      const g = porColor.get(col) || { col, id, m: 0 }; g.m += t.m; porColor.set(col, g);
    }
    const nombreCol = (g) => esc(g.id === modelo.frente ? nombreMat('frente') : nombrePieza(g.id));
    const filas = [...porColor.values()].sort((a, b) => b.m - a.m).map((g) => {
      const el = g.mm ? rolloPara(catImperial, cfgTapa, g.id, Math.min(...(coloresUsados(modelo).get(g.id)?.espesores || []), 20) || 15, g.mm) : elegirTapacanto(cfgTapa, g.col, 15);
      if (el.motivo) return `<tr class="ed-err"><td>Tapacanto ${nombreCol(g)}</td><td class="num">${g.m.toFixed(1)} m · no se puede pedir: ${esc(el.motivo)}</td></tr>`;
      const r = comprarRollos(el.rollos, g.m), medida = `${el.ancho} × ${String(el.espesor).replace('.', ',')} mm`;
      return `<tr><td>Tapacanto ${nombreCol(g)} de ${medida}${(g.mm && claseMm(el.espesor) === claseMm(g.mm) ? el.avisos.filter((a) => !/mm: no hay de/.test(a)) : el.avisos).map((a) => `<br><small class="ed-aviso-mat">⚠ ${esc(a)}</small>`).join('')}</td><td class="num">${g.m.toFixed(1)} m · pedir ${esc(textoRollos(r.rollos))} · $${r.costo.toLocaleString('es-CL')}</td></tr>`;
    });
    return filas.join('') + resto.map((t) => filaVieja(t).replace('</td></tr>', ' · sin tapacanto asignado: se cobra por metro y esa melamina queda bloqueada para el cliente</td></tr>')).join('');
  };
  const grupos = {};
  for (const p of d.piezas) {
    if (p.tipo === 'pino') continue; // el pino se cuenta en tiras
    const [tipo, mat] = p.tipo === 'cholguan' ? ['Cholguán', p.material.replace(/^cholguan:/, '')] : [`Melamina ${p.espesor} mm`, p.material];
    const k = `${tipo}|${mat}`; grupos[k] = grupos[k] || { tipo, mat, m2: 0, n: 0 }; grupos[k].m2 += p.area; grupos[k].n++;
  }
  const filas = Object.values(grupos).sort((a, b) => b.m2 - a.m2).map((g) => `<tr><td>${esc(g.tipo)}</td><td>${esc(g.mat === 'blanco' ? 'Blanco' : nombreMat(g.mat))}</td><td class="num">${g.n}</td><td class="num">${g.m2.toFixed(2)} m²</td></tr>`).join('');
  const corr = Object.entries(d.herrajes.correderas).map(([l, n]) => { const oc = /^o/.test(l), cm = l.replace(/^o/, '').replace(/^k(\d+)$/, '$1 cm de 40 kg').replace(/^(\d+)$/, '$1 cm'), u = Math.ceil(n - 1e-9); return `${n % 1 ? n : u} ${oc ? (u > 1 ? 'juegos ocultos' : 'juego oculto') : (u > 1 ? 'pares' : 'par')} de ${oc ? `${cm} cm` : cm}`; }).join(', ') || '—';
  let dlg = $('#dlg-despiece');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'ed-dlg ed-dlg-ancho'; dlg.id = 'dlg-despiece';
    dlg.innerHTML = '<div class="ed-dlg-cab"><h2>Lista de materiales</h2><button data-cerrar aria-label="Cerrar">✕</button></div><div class="ed-dlg-cuerpo"></div>';
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-cerrar]')) dlg.close();
      const i = e.target.closest('[data-imperial]')?.dataset.imperial; if (i != null) { espesorExcel = ultimaOptimizacion[+i]?.espesor || 0; exportarImperial(+i).finally(() => { espesorExcel = 0; }); }
    });
    document.body.append(dlg);
  }
  dlg.querySelector('.ed-dlg-cuerpo').innerHTML = `
    <p class="ed-ayuda">Calculada con tus reglas de fabricación: cuerpo = profundidad − 3 mm de cholguán; basales sin techo con soportes de 10 cm; aéreos con base, techo y 3 soportes; zócalo y soportes traseros de pino; frentes con 3 mm de luz y 7 cm (con cubierta) o 1 cm menos arriba. La medida de corte descuenta el espesor de cada tapacanto (blanco ${textoMm(d.tapacanto_general.blanco)} mm, color ${textoMm(d.tapacanto_general.color)} mm). Las bisagras salen del alto, ancho y espesor de cada puerta. Al publicar se envía con el proyecto y el Worker la cotiza con tus precios.</p>
    <table class="ed-tabla"><thead><tr><th>Tipo</th><th>Material</th><th class="num">Piezas</th><th class="num">Superficie</th></tr></thead><tbody>${filas || '<tr><td colspan="4">Sin muebles.</td></tr>'}</tbody></table>
    <table class="ed-tabla"><tbody>
      <tr><td>Bisagras de cierre suave</td><td class="num">${d.herrajes.bisagras} (${d.herrajes.bisagras_rectas || 0} rectas · ${d.herrajes.bisagras_semicurvas || 0} semicurvas${d.herrajes.bisagras_curvas ? ` · ${d.herrajes.bisagras_curvas} curvas` : ''})</td></tr>
      ${d.herrajes.pistones ? `<tr><td>Pistones a gas (puertas que abren hacia arriba)</td><td class="num">${d.herrajes.pistones}${precioPiston === 0 ? ' · falta su precio en Configuración de precios' : ''}</td></tr>` : ''}
      <tr><td>Pino tapa canteada 1x4 (zócalo y soportes)</td><td class="num">${d.herrajes.pino?.tiras || 0} tira${d.herrajes.pino?.tiras === 1 ? '' : 's'} de 3,2 m · ${(d.herrajes.pino?.metros || 0).toFixed(2)} m</td></tr>
      ${(() => { // pino pintado o teñido: metros por color
        const g = {}; for (const p of d.piezas) if (p.pintar) g[p.color] = (g[p.color] || 0) + p.ancho / 100;
        return Object.entries(g).map(([c, m]) => `<tr><td>${esc(nombreMaterial(c))} (pino)</td><td class="num">${m.toFixed(2)} m</td></tr>`).join('');
      })()}
      <tr><td>Correderas telescópicas de cierre suave</td><td class="num">${esc(corr)}</td></tr>
      ${(() => { // esquineros: platos giratorios, retenes (caja de 10) y ejes de acero (barra de 6 m)
        const E = d.esquineros || [], pl = E.reduce((s, e) => s + (+e.platos || 0), 0), rt = E.reduce((s, e) => s + (+e.retenes || 0), 0), br = E.reduce((s, e) => s + (+e.barra_cm || 0), 0);
        const pend = E.filter((e) => e.confirmar).length;
        const b165 = E.reduce((s, e) => s + (+e.bisagras_165 || 0), 0), bpl = E.reduce((s, e) => s + (+e.bisagras_plegables || 0), 0), b45 = E.reduce((s, e) => s + (+e.bisagras_diagonal || 0), 0);
        return (b165 ? `<tr><td>Bisagras de 165° cierre suave (esquinero)</td><td class="num">${b165}</td></tr>` : '')
          + (bpl ? `<tr><td>Bisagras de plegado entre hojas (esquinero)</td><td class="num">${bpl}${precioPlegable === 0 ? ' · falta su precio en Configuración de precios' : ''}</td></tr>` : '')
          + (b45 ? `<tr><td>Bisagras de 45° para puerta en diagonal (esquinero)</td><td class="num">${b45}${precioDiagonal === 0 ? ' · falta su precio en Configuración de precios' : ''}</td></tr>` : '')
          + (pl ? `<tr><td>Platos giratorios de 15 cm (esquinero)</td><td class="num">${pl}</td></tr>` : '')
          + (rt ? `<tr><td>Retenes magnéticos (esquinero)</td><td class="num">${rt} · ${Math.ceil(rt / 10)} caja${rt > 10 ? 's' : ''} de 10</td></tr>` : '')
          + (br ? `<tr><td>Ejes de barra de acero 3/4" (esquinero)</td><td class="num">${cm(br / 100)} m · ${Math.ceil(br / 600)} barra${br > 600 ? 's' : ''} de 6 m</td></tr>` : '')
          + (pend ? `<tr><td colspan="2" class="ed-ayuda">${pend} esquinero${pend > 1 ? 's' : ''} con precio por confirmar (sin solución elegida o con piezas por definir).</td></tr>` : '');
      })()}
      ${filasTapacanto(d.piezas)}
    </tbody></table>
    ${d.cubiertas.length ? `<table class="ed-tabla"><thead><tr><th>Cubierta</th><th class="num">Largo × ancho</th><th class="num">Sacados</th><th class="num">Calado de la cuba</th><th>Respaldo</th></tr></thead><tbody>${d.cubiertas.map((c) => `<tr><td>${esc(c.mueble)}</td><td class="num">${cm(c.largo)} × ${cm(c.ancho)} cm${c.ancho < 60 ? ' (cobra 60)' : ''}</td><td class="num">${c.sobrepuestos} sobrep. · ${c.bajo} bajo cub.</td><td class="num">${(c.calados || []).length ? (c.calados || []).map((k) => `${cm(k.ancho)} × ${cm(k.fondo)} cm`).join(' · ') : '—'}</td><td>${c.respaldo ? 'Sí' : 'No'}</td></tr>`).join('')}</tbody></table>
      <p class="ed-ayuda">La cubierta se cotiza por m² según el material que elija el cliente (Configuración de precios → Materiales de cubierta): merma, instalación estimada, sacados, respaldo y el margen de cada material.</p>` : ''}
    ${d.sinterizado?.length ? `<table class="ed-tabla"><thead><tr><th>Cubierta de sinterizado · piezas de corte</th><th>Pieza</th><th class="num">Largo × ancho</th><th class="num">Cant.</th></tr></thead><tbody>${d.sinterizado.map((q) => `<tr><td>${esc(q.mueble)}</td><td>${{ terciado: 'Terciado 15 mm', regrueso: 'Regrueso 12 mm (45°)', respaldo: 'Respaldo 12 mm' }[q.tipo]}<br><small>${esc(q.nota)}</small>${q.aviso ? `<br><small style="color:#c0392b">${esc(q.aviso)}</small>` : ''}</td><td class="num">${cm(q.largo)} × ${cm(q.ancho)} cm</td><td class="num">${q.cant}</td></tr>`).join('')}</tbody></table>` : ''}
    ${(() => { // terciado estructural de las cubiertas de sinterizado: Imperial no lo corta, va entero y se corta en el taller
      const t = optimizarTerciado(d); if (!t) return '';
      return `<p class="sub" style="margin-top:10px">Terciado estructural 15 mm de las cubiertas: ${t.planchas} plancha${t.planchas > 1 ? 's' : ''} de 120 × 240 cm</p><p class="ed-ayuda">Se compra la plancha entera (no lo corta Imperial) y su costo entra en el mueble. Una pieza por mueble.</p>${t.tableros.map((x) => svgPlancha(x, t.plancha)).join('')}`;
    })()}
    ${(() => { // planchas por melamina (optimizador propio, igual que el de Imperial) y Excel para pedir el corte
      const grupos = optimizarDespiece(d, { frente: modelo.frente });
      ultimaOptimizacion = grupos;
      if (!grupos.length) return '';
      return `<p class="sub" style="margin-top:14px">Planchas y corte (2500 × 1830 mm)</p>
        <p class="ed-ayuda">Acomodo como el optimizador de Imperial: refilado de 10 mm, sierra de 3,2 mm y medidas de corte. Las melaminas con veta (maderas, piedras y textiles) no se giran; las unicolor sí. «Excel para Imperial» descarga su template con las piezas de esa melamina.</p>
        <table class="ed-tabla"><thead><tr><th>Melamina</th><th class="num">Piezas</th><th class="num">Planchas</th><th class="num">Aprovechamiento</th><th></th></tr></thead><tbody>
        ${grupos.map((g, i) => `<tr><td>${esc(nombreMat(g.material))} · ${g.espesor} mm${vetaLibre(g.material) ? '' : ' <small>(veta fija)</small>'}</td><td class="num">${g.piezas.length}</td><td class="num">${g.planchas}</td><td class="num">${(g.aprovechamiento * 100).toFixed(0)} %</td>
          <td><button type="button" data-imperial="${i}">Excel para Imperial</button></td></tr>`).join('')}</tbody></table>
        ${(() => { // Imperial no corta bajo 300 × 100 mm: esas piezas se piden agrandadas al mínimo y se repasan en el taller
          const chicas = d.piezas.filter((p) => p.tipo === 'tablero' && bajoMinimo({ ancho: p.corte.ancho * 10, alto: p.corte.alto * 10 }))
            .map((p) => `${p.mueble} · ${p.nombre} ${Math.round(p.corte.ancho * 10)} × ${Math.round(p.corte.alto * 10)} mm`);
          return chicas.length ? `<p class="ed-ayuda ed-err">Imperial no corta bajo 300 × 100 mm. Estas ${chicas.length} se piden al mínimo y se repasan en el taller: ${chicas.map(esc).join('; ')}.</p>` : '';
        })()}
        ${(() => { const n = d.piezas.filter((p) => p.canto_aparte).length; return n ? `<p class="ed-ayuda">${n} pieza${n > 1 ? 's llevan' : ' lleva'} un tapacanto distinto al de su plancha: en el Excel va${n > 1 ? 'n' : ''} con «[canto …]» en el nombre para elegirlo en el optimizador de Imperial.</p>` : ''; })()}
        ${grupos.some((g) => g.noCaben.length) ? `<p class="ed-ayuda ed-err">Hay piezas más grandes que la plancha: ${grupos.flatMap((g) => g.noCaben).map((p) => esc(`${p.mueble} · ${p.nombre}`)).join(', ')}.</p>` : ''}
        <details><summary>Ver el esquema de corte</summary>${grupos.map((g) => g.tableros.map((t, j) => `<p class="ed-ayuda">${esc(nombreMat(g.material))} · plancha ${j + 1} de ${g.planchas}</p>${svgPlancha(t, g.plancha)}`).join('')).join('')}</details>
        <p class="ed-ayuda" id="imperial-msg"></p>`;
    })()}
    <div id="cholguan-planchas"></div>
    <div id="insumos-lista"></div>
    <div class="ed-tiendas" id="tiendas"><p class="sub">Precios y stock de las tiendas</p><p class="ed-ayuda">${tokenGitHub() ? 'Cargando…' : 'Entra a /admin/proyectos/ con GitHub para ver los precios de Imperial y Homecenter.'}</p></div>
    <details><summary>Ver las ${d.piezas.length} piezas (medida final y de corte)</summary><table class="ed-tabla"><thead><tr><th>Mueble</th><th>Pieza</th><th class="num">Final</th><th class="num">Corte</th><th>Tapacanto</th><th>Material</th></tr></thead><tbody>${d.piezas.map((p) => {
      const tc = p.cantos ? [p.cantos.ancho && `${p.cantos.ancho} × ${cm(p.ancho)}`, p.cantos.alto && `${p.cantos.alto} × ${cm(p.alto)}`].filter(Boolean).join(' + ') : '';
      const mat = p.tipo === 'cholguan' ? 'Cholguán' : p.tipo === 'pino' ? 'Pino 1x4' : nombreMat(p.material);
      return `<tr><td>${esc(p.mueble)}</td><td>${esc(p.nombre)}${p.nota ? `<br><small>${esc(p.nota)}</small>` : ''}</td><td class="num">${p.tipo === 'pino' ? `${cm(p.ancho)} cm` : `${cm(p.ancho)} × ${cm(p.alto)}`}</td><td class="num">${p.corte ? `${cm(p.corte.ancho)} × ${cm(p.corte.alto)}` : '—'}</td><td>${tc || '—'}</td><td>${esc(mat)}</td></tr>`;
    }).join('')}</tbody></table></details>`;
  dlg.showModal();
  pintarCholguan(d); pintarInsumos(d);
  if (tokenGitHub()) { pintarTiendas(); leerPrecios().then((cfg) => { pintarCholguan(d, cfg); pintarInsumos(d, cfg); }).catch(() => {}); }
}
// Insumos que se cuentan solos, gastos fijos y aviso de lo que no tiene precio propio
function pintarInsumos(d, cfg = null) {
  const box = $('#insumos-lista'); if (!box) return;
  const bolsaSoportes = +(cfg?.herrajes?.productos || []).find((x) => x.item === 'soporte_repisa')?.contenido || 0;
  const r = resumenInsumos(d, { ...(cfg?.herrajes || {}), ...(bolsaSoportes ? { soportes_por_bolsa: bolsaSoportes } : {}) }), pesos = (v) => `$${Math.round(+v || 0).toLocaleString('es-CL')}`;
  const filas = [
    r.led_m ? ['Tira LED con su perfil', `${r.led_m.toFixed(2).replace('.', ',')} m`] : null,
    r.tramos ? ['Conector e interruptor LED (uno por tramo de luz)', `${r.tramos}`] : null,
    r.soportes ? ['Soportes de repisa móvil', `${r.soportes} (${r.repisas} repisa${r.repisas > 1 ? 's' : ''}) · ${r.bolsasSoportes} bolsa${r.bolsasSoportes > 1 ? 's' : ''} de ${r.soportesPorBolsa}`] : null,
    r.anclajes ? ['Anclajes a muro de los aéreos', `${r.anclajes} · ${r.bolsas} bolsa${r.bolsas > 1 ? 's' : ''} de ${r.porBolsa}`] : null,
  ].filter(Boolean);
  const gastos = cfg?.gastos_proyecto || [], propios = proyActual?.raw?.costos || [];
  const faltan = proyActual?.raw?.gastos_fijos ? [] : gastosQueFaltan(propios, gastos);
  const planchas = new Set((cfg?.planchas || []).filter((x) => +x.precio > 0 || x.url_imperial || x.url_sodimac).map((x) => x.codigo));
  const sinPrecio = cfg ? [...new Set(d.piezas.filter((p) => p.tipo === 'tablero').map((p) => (p.material === 'frente' ? modelo.frente : p.material)))].filter((m) => m && !planchas.has(m)) : [];
  box.innerHTML = `${sinPrecio.length ? `<p class="ed-ayuda ed-err"><b>Faltan precios:</b> ${sinPrecio.map((m) => esc(nombreMaterial(m))).join(', ')} no tiene${sinPrecio.length > 1 ? 'n' : ''} plancha en la Configuración de precios: se cobra${sinPrecio.length > 1 ? 'n' : ''} con el comodín.</p>` : ''}
    ${filas.length ? `<p class="sub" style="margin-top:14px">Insumos que se cuentan solos</p><table class="ed-tabla"><tbody>${filas.map(([a, b]) => `<tr><td>${a}</td><td class="num">${b}</td></tr>`).join('')}</tbody></table>` : ''}
    ${propios.length || faltan.length ? `<p class="sub" style="margin-top:14px">Gastos del proyecto (Costos internos)</p><table class="ed-tabla"><tbody>${[...propios.map((c) => [c.item, c.cantidad, c.unitario, '']), ...faltan.map((c) => [c.item, c.cantidad, c.unitario, ' · se agrega al publicar'])].map(([n, c, u, nota]) => `<tr><td>${esc(n)}${nota}</td><td class="num">${esc(String(c))} × ${pesos(u)}</td></tr>`).join('')}</tbody></table>
      <p class="ed-ayuda">Se cambian en «Proyectos de clientes» → Costos internos. Los gastos de partida, en Configuración de precios → Gastos fijos de cada proyecto.</p>` : ''}`;
}
// Cholguán por plancha entera (no se vende por m²), con el formato de cada cholguán en la Configuración de precios
function pintarCholguan(d, cfg = null) {
  const box = $('#cholguan-planchas'); if (!box) return;
  const formato = (c) => ((cfg?.cholguan || []).find((x) => x.codigo === c) || (cfg?.cholguan || []).find((x) => x.codigo === '*'))?.formato;
  const grupos = optimizarCholguan(d, formato);
  if (!grupos.length) { box.innerHTML = ''; return; }
  const nom = (c) => (c === 'blanco' ? 'Blanco' : nombreMaterial(c) || c);
  const trozos = grupos.flatMap((g) => g.piezas.filter((p) => p.trozos > 1)).filter((p, i, l) => l.findIndex((x) => x.mueble === p.mueble && x.nombre === p.nombre) === i);
  box.innerHTML = `<p class="sub" style="margin-top:14px">Cholguán (se compra por plancha entera)</p>
    <table class="ed-tabla"><thead><tr><th>Cholguán</th><th class="num">Formato</th><th class="num">Piezas</th><th class="num">Planchas</th><th class="num">Aprovechamiento</th></tr></thead><tbody>
    ${grupos.map((g) => `<tr><td>${esc(nom(g.material))}</td><td class="num">${g.plancha.altura} × ${g.plancha.base}</td><td class="num">${g.piezas.length}</td><td class="num">${g.planchas}</td><td class="num">${(g.aprovechamiento * 100).toFixed(0)} %</td></tr>`).join('')}</tbody></table>
    ${trozos.length ? `<p class="ed-ayuda">Más grandes que la plancha (se arman con trozos iguales): ${trozos.map((p) => esc(`${p.mueble} · ${p.nombre} (${p.trozos} trozos)`)).join('; ')}.</p>` : ''}
    ${cfg ? '' : '<p class="ed-ayuda">Formato supuesto 1520 × 2440 mientras no se lea la Configuración de precios.</p>'}
    <details><summary>Ver el acomodo del cholguán</summary>${grupos.map((g) => g.tableros.map((t, j) => `<p class="ed-ayuda">Cholguán ${esc(nom(g.material))} · plancha ${j + 1} de ${g.planchas}</p>${svgPlancha(t, g.plancha)}`).join('')).join('')}</details>`;
}
// Excel para Imperial de una melamina: el SKU de la plancha y del tapacanto salen de la Configuración de precios
let ultimaOptimizacion = [];
async function exportarImperial(i) {
  const g = ultimaOptimizacion[i], msg = $('#imperial-msg'); if (!g) return;
  try {
    const cfg = await leerPrecios().catch(() => null);
    const e = (cfg?.planchas || []).find((x) => x.codigo === g.material);
    const sku = skuDe(e?.url_imperial); let tapacanto = e?.tapacanto_sku || '', pedido = '';
    if (hayRollos(cfg)) { // con rollos: el SKU del rollo más grande que se pide para el color de esta melamina, y el pedido completo
      const col = colorTapacanto(cfg, g.material), el = col && elegirTapacanto(cfg, col, 15);
      if (el && !el.motivo) {
        const m = cantosPorColor(modelo, despiece(modelo).piezas).filter((t) => (t.color === 'frente' ? modelo.frente : t.color) === g.material).reduce((n, t) => n + t.m, 0);
        const r = comprarRollos(el.rollos, m || 1); tapacanto = r.rollos[0]?.sku || tapacanto; pedido = textoRollos(r.rollos);
      }
    }
    const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await descargarImperial(g, { sku, tapacanto, archivo: `imperial-${slug(proyActual?.raw?.titulo || modelo.nombre || 'proyecto')}-${slug(nombreMaterial(g.material))}-${g.espesor}mm` });
    if (msg) msg.textContent = sku ? `Descargado el Excel de ${nombreMaterial(g.material)} (SKU ${sku}${tapacanto ? `, tapacanto ${tapacanto}` : ''}).${pedido ? ` Tapacanto a pedir: ${pedido}.` : ''}`
      : `Descargado el Excel de ${nombreMaterial(g.material)} sin SKU: agrega el link de Imperial de esa plancha en Configuración de precios (o escríbelo en la celda B3).`;
  } catch (err) { if (msg) msg.textContent = `No se pudo crear el Excel: ${err.message}`; }
}
// Precios leídos de Imperial (Santa Rosa) y Homecenter por el Worker (cada hora, de a poco). Solo el estudio los ve.
async function pintarTiendas(actualizar = false) {
  const box = $('#tiendas'); if (!box) return;
  try {
    let msg = '';
    if (actualizar) { const r = await api('precios/actualizar', { method: 'POST' }); msg = `Se leyeron ${r.leidos} productos${r.fallas.length ? `, ${r.fallas.length} con error` : ''}${r.pendientes ? ` · quedan ${r.pendientes} para la próxima` : ''}.`; }
    const { filas, conLink } = await api('precios');
    const fecha = (t) => (t ? new Date(t).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—');
    const nom = (f) => (f.lista === 'herrajes' ? f.clave : f.lista === 'cholguan' ? `Cholguán ${f.clave}` : nombreMaterial(f.clave) || f.clave);
    box.innerHTML = `<p class="sub">Precios y stock de las tiendas</p>
      <p class="ed-ayuda">${conLink ? `${conLink} links en Configuración de precios.` : 'Agrega links de Imperial u Homecenter en Configuración de precios (planchas, cholguán y herrajes).'} Se actualizan solos cada hora (de a ${15} productos). Al cotizar se usa el más barato con stock; si ninguna tienda tiene stock, la melamina queda bloqueada para el cliente.</p>
      ${filas.length ? `<table class="ed-tabla"><thead><tr><th>Producto</th><th>Tienda</th><th class="num">Precio</th><th>Stock</th><th>Leído</th></tr></thead><tbody>${filas.map((f) => `<tr${f.error ? ' class="ed-err"' : ''}><td>${esc(nom(f))}</td><td>${f.tienda === 'imperial' ? 'Imperial' : 'Homecenter'}</td><td class="num">${f.precio ? '$' + Number(f.precio).toLocaleString('es-CL') : '—'}</td><td>${f.stock === 1 ? `Sí${f.unidades ? ` (${f.unidades})` : ''}` : f.stock === 0 ? '<b>Sin stock</b>' : '—'}</td><td>${fecha(f.actualizado)}${f.error ? `<br><small>${esc(f.error)}</small>` : ''}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="ed-botones"><button data-tiendas="actualizar">Actualizar ahora</button></div>${msg ? `<p class="ed-ayuda">${esc(msg)}</p>` : ''}`;
    box.querySelector('[data-tiendas]').onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Leyendo…'; pintarTiendas(true); };
  } catch (e) { box.innerHTML = `<p class="sub">Precios y stock de las tiendas</p><p class="ed-ayuda">No se pudo consultar: ${esc(e.message)}</p>`; }
}
// Ventana «Respaldos»: copias automáticas del modelo de este proyecto (o del modelo local)
function abrirRespaldos() {
  const id = proyActual?.id, lista = respaldos(id);
  let d = $('#dlg-respaldos');
  if (!d) {
    d = document.createElement('dialog'); d.className = 'ed-dlg'; d.id = 'dlg-respaldos';
    d.innerHTML = '<div class="ed-dlg-cab"><h2>Respaldos</h2><button data-cerrar aria-label="Cerrar">✕</button></div><div class="ed-dlg-cuerpo"></div>';
    document.body.append(d);
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-cerrar]')) return d.close();
      const i = e.target.closest('[data-resp]')?.dataset.resp; if (i == null) return;
      const r = respaldos(proyActual?.id)[+i]; if (!r) return;
      respaldar(proyActual?.id, JSON.parse(JSON.stringify(modelo)), 'antes de recuperar un respaldo');
      cambiar((m) => { m.modulos = r.modelo.modulos; if (r.modelo.espacio) m.espacio = r.modelo.espacio; if (r.modelo.colores) m.colores = r.modelo.colores; if (r.modelo.frente) m.frente = r.modelo.frente; });
      sel = null; pintarSelMel(); pintarColores(); render(); encuadrar(true);
      aviso('Respaldo recuperado. Ctrl+Z vuelve atrás. Publica la versión para que quede en el proyecto.');
      d.close();
    });
  }
  d.querySelector('.ed-dlg-cuerpo').innerHTML = `<p class="ed-ayuda">Copias automáticas ${proyActual ? 'de este proyecto' : 'del modelo local'} guardadas en este navegador antes de reemplazar un borrador.</p>
    ${lista.length ? `<div class="ed-lista">${lista.map((r, i) => `<button data-resp="${i}"><b>${new Date(r.fecha).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })} · ${r.modelo.modulos.length} muebles</b><small>${esc(r.motivo || '')} · ${esc(r.modelo.modulos.slice(0, 4).map((m) => m.nombre).join(', '))}${r.modelo.modulos.length > 4 ? '…' : ''}</small></button>`).join('')}</div>`
      : '<p class="ed-vacio">Todavía no hay respaldos.</p>'}`;
  d.showModal();
}
// Descarga el modelo como .json. Con un proyecto abierto, antes se lee lo último guardado en el repo (con su borrador del
// estudio): si no coincide con lo que hay en pantalla (por ejemplo un borrador viejo de este navegador) se pregunta cuál bajar.
// El archivo lleva `_origen` (de qué proyecto, versión y cuándo salió) para saber qué es.
function descargarModelo(m, origen) {
  const nombre = (m.nombre || 'modelo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const blob = new Blob([JSON.stringify({ ...m, _origen: { ...origen, fecha: new Date().toISOString() } }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${nombre || 'modelo'}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function elegirDescarga(pantalla, repo) {
  return new Promise((ok) => {
    const d = document.createElement('dialog'); d.className = 'ed-dlg';
    d.innerHTML = `<div class="ed-dlg-cuerpo"><p><b>Lo que ves en pantalla no es lo último del proyecto.</b></p>
      <p class="ed-ayuda">En pantalla: ${pantalla.modulos.length} muebles. Último guardado en el proyecto (con lo del estudio): ${repo.modulos.length} muebles. Puede ser un borrador viejo de este navegador.</p>
      <div class="ed-botones"><button class="ed-primario" data-r>Bajar lo último del proyecto</button><button data-p>Bajar lo de pantalla</button><button data-c>Cancelar</button></div></div>`;
    d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); ok(b.dataset.r !== undefined ? 'repo' : b.dataset.p !== undefined ? 'pantalla' : null); });
    d.addEventListener('cancel', () => ok(null));
    document.body.append(d); d.showModal(); d.addEventListener('close', () => d.remove());
  });
}
async function exportar() {
  const origen = proyActual ? { proyecto: proyActual.id, version: proyActual.raw?.version || null } : {};
  if (!proyActual || !tokenGitHub()) return descargarModelo(modelo, origen);
  let repo = null;
  try { const { raw } = await leerProyecto(proyActual.id); repo = aModelo(conBorrador(raw), uid); repo.modulos.forEach(normalizar); origen.version = raw.version || null; origen.con_borrador = !!raw.borrador; }
  catch (e) { aviso('No pude leer el proyecto para comparar; bajo lo que hay en pantalla.'); return descargarModelo(modelo, origen); }
  if (JSON.stringify(repo.modulos.map((m) => m.id)) === JSON.stringify(modelo.modulos.map((m) => m.id)) && JSON.stringify(repo.modulos) === JSON.stringify(modelo.modulos)) return descargarModelo(modelo, origen);
  const r = await elegirDescarga(modelo, repo); if (!r) return;
  descargarModelo(r === 'repo' ? { ...modelo, ...repo, nombre: modelo.nombre } : modelo, { ...origen, origen: r });
}
$('#archivo').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.modulos)) throw new Error('El archivo no tiene "modulos".');
    if (proyActual && !confirm(`Vas a poner en «${modelo.nombre}» los ${d.modulos.length} muebles, muros y colores de este archivo${d._origen?.proyecto ? ` (salió del proyecto ${d._origen.proyecto})` : ''}. Lo que hay ahora (${modelo.modulos.length} muebles) se reemplaza, pero queda en «Respaldos» y se deshace con Ctrl+Z.\n\nNo cambia costos, precios, cliente ni versión del proyecto.\n\n¿Seguir?`)) { e.target.value = ''; return; }
    if (proyActual) respaldar(proyActual.id, JSON.parse(JSON.stringify(modelo)), 'antes de abrir un .json');
    delete d._origen;
    d.modulos.forEach((m) => { m.id ||= uid(); m.tiradores ||= []; m.tiradores.forEach((t) => { t.id ||= uid('t'); }); });
    if (proyActual) d.nombre = modelo.nombre; // el título del proyecto de destino no cambia
    cambiar(() => { modelo = d; }); modelo = d; modelo.modulos.forEach(normalizar); sel = null; pintarSelMel(); pintarColores(); guardar(); render(); encuadrar(true);
  } catch (err) { alert('No se pudo abrir: ' + err.message); }
  e.target.value = '';
});

// Zoom con la rueda (ambas vistas)
lienzo.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = lienzo.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, antes = pan2d[vista] && mundo2d(px, py);
  zoom = Math.max(.3, Math.min(6, zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
  encuadrar(true);
  if (antes) { const d = mundo2d(px, py), pv = pan2d[vista]; pv[0] += antes[0] - d[0]; pv[1] += antes[1] - d[1]; encuadrar(true); } // el punto bajo el cursor queda quieto
  dibujarPlano();
}, { passive: false });
// ===================== mover la vista en Planta y Frente (dueño, 2026-11-27) =====================
// Clic derecho (o la rueda apretada) y arrastrar, o Espacio + arrastrar, desplaza la vista; las flechas en pantalla
// hacen lo mismo (para quien no usa atajos) y ● vuelve a encuadrar. La rueda acerca hacia el cursor.
function mundo2d(px, py) { // punto de la pantalla → (x, z) en Planta o (x, y) en Frente
  const Wp = lienzo.clientWidth, Hp = lienzo.clientHeight, s = st.scale, c = st.center;
  return vista === 'planta' ? [c[0] + (px - Wp / 2) / s, c[2] + (py - Hp / 2) / s] : [c[0] + (px - Wp / 2) / s, c[1] - (py - Hp / 2) / s];
}
function moverVista2d(dxPx, dyPx) { // desplaza la vista lo que se arrastró en pantalla (px)
  const pv = pan2d[vista]; if (!pv) return;
  const s = st.scale || 1; pv[0] -= dxPx / s; pv[1] += (vista === 'planta' ? -dyPx : dyPx) / s;
  encuadrar(true); dibujarPlano();
}
// Cubo de vistas con sus botones, arriba a la derecha del dibujo (cubo.js)
crearCubo($('#gizmo'), { st, vista: () => vista, setVista });
for (const ev of ['pointerdown', 'pointerup', 'click', 'wheel']) $('#gizmo').addEventListener(ev, (e) => e.stopPropagation());
pad2d = document.createElement('div');
pad2d.className = 'c3-mover ed-mover2d'; pad2d.hidden = !(vista === 'planta' || vista === 'frente');
pad2d.innerHTML = '<span></span><button type="button" data-m="0,1" title="Mover la vista hacia arriba" aria-label="Mover la vista hacia arriba">↑</button><span></span>'
  + '<button type="button" data-m="-1,0" title="Mover la vista a la izquierda" aria-label="Mover la vista a la izquierda">←</button><button type="button" data-m="c" title="Volver a encuadrar" aria-label="Volver a encuadrar">●</button><button type="button" data-m="1,0" title="Mover la vista a la derecha" aria-label="Mover la vista a la derecha">→</button>'
  + '<span></span><button type="button" data-m="0,-1" title="Mover la vista hacia abajo" aria-label="Mover la vista hacia abajo">↓</button><span></span>';
for (const ev of ['pointerdown', 'pointerup', 'click', 'wheel']) pad2d.addEventListener(ev, (e) => e.stopPropagation());
pad2d.addEventListener('click', (e) => {
  const m = e.target.closest('button')?.dataset.m; if (!m || !pan2d[vista]) return;
  if (m === 'c') { pan2d[vista] = [0, 0]; zoom = 1; encuadrar(true); dibujarPlano(); return; }
  const [a, b] = m.split(',').map(Number), paso = Math.min(lienzo.clientWidth, lienzo.clientHeight) * .2; // un quinto de la vista
  moverVista2d(-a * paso, b * paso);
});
lienzo.append(pad2d);
let arrastreVista = null, espacioVista = false, sinMenu = false;
lienzo.addEventListener('pointerdown', (e) => {
  if (!pan2d[vista] || !(e.button === 1 || e.button === 2 || (e.button === 0 && espacioVista))) return;
  e.preventDefault(); e.stopPropagation(); // no elige ni arrastra muebles
  arrastreVista = { x: e.clientX, y: e.clientY, movio: false, id: e.pointerId }; try { lienzo.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } lienzo.classList.add('ed-moviendo-vista');
}, true);
lienzo.addEventListener('pointermove', (e) => {
  if (!arrastreVista || e.pointerId !== arrastreVista.id) return;
  e.stopPropagation();
  const dx = e.clientX - arrastreVista.x, dy = e.clientY - arrastreVista.y; if (!arrastreVista.movio && Math.hypot(dx, dy) < 4) return;
  arrastreVista.movio = true; arrastreVista.x = e.clientX; arrastreVista.y = e.clientY; moverVista2d(dx, dy);
}, true);
const soltarVista = (e) => { if (!arrastreVista || e.pointerId !== arrastreVista.id) return; e.stopPropagation(); sinMenu = arrastreVista.movio; arrastreVista = null; lienzo.classList.remove('ed-moviendo-vista'); };
lienzo.addEventListener('pointerup', soltarVista, true); lienzo.addEventListener('pointercancel', soltarVista, true);
lienzo.addEventListener('contextmenu', (e) => { if (pan2d[vista] && (sinMenu || !e.target.closest?.('[data-tipo="medida"]'))) e.preventDefault(); if (sinMenu) { e.stopPropagation(); sinMenu = false; } }, true); // tras arrastrar no se abre el menú
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && pan2d[vista] && !e.target.closest?.('input, select, textarea, button')) { e.preventDefault(); if (!espacioVista) { espacioVista = true; lienzo.classList.add('ed-espacio-vista'); } } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') { espacioVista = false; lienzo.classList.remove('ed-espacio-vista'); } });

// Teclado
window.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, select, textarea')) return;
  if (vista === 'planta' && planta.teclado(e)) { e.preventDefault(); return; }
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); return; }
  if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); rehacer(); return; }
  const alt = e.altKey || e.getModifierState?.('AltGraph'); // el Alt de la derecha (AltGr) llega como Ctrl + Alt
  if (ctrl && !alt) return;
  // Flechas del teclado = flechas en pantalla (.ed-mover2d): mueven la vista en Planta y Frente cuando no hay nada elegido,
  // en «Ver solo este mueble» o con Alt (con algo elegido, las flechas siguen moviendo la pieza)
  if (e.key.startsWith('Arrow') && (vista === 'planta' || vista === 'frente') && (!sel || aislado || alt)) {
    const m = { ArrowUp: '0,1', ArrowDown: '0,-1', ArrowLeft: '-1,0', ArrowRight: '1,0' }[e.key], b = pad2d.querySelector(`[data-m="${m}"]`);
    if (b) { e.preventDefault(); for (let i = 0; i < (e.shiftKey ? 3 : 1); i++) b.click(); b.classList.add('ed-tecla'); setTimeout(() => b.classList.remove('ed-tecla'), 120); return; }
  }
  if (alt && e.key.startsWith('Arrow') && vista === '3d' && !v34) { // Alt + flecha en 3D: las flechas en pantalla del 3D (desplazar la cámara)
    const m = { ArrowUp: '0,1', ArrowDown: '0,-1', ArrowLeft: '-1,0', ArrowRight: '1,0' }[e.key], b = lienzo.querySelector(`.c3-mover:not(.ed-mover2d):not([hidden]) [data-m="${m}"]`);
    if (b) { e.preventDefault(); for (let i = 0; i < (e.shiftKey ? 3 : 1); i++) b.click(); return; }
  }
  const k = e.key.toLowerCase();
  if (k === '1') setVista('3d');
  else if (k === '2') setVista('frente');
  else if (k === '3') setVista('planta');
  else if (k === '4') setVista('inferior');
  else if (k === 'w') setHerr('muros');
  else if (k === 'u') setHerr('medir');
  else if (k === 'escape' && medF) { medF = null; cursorF = null; dibujarPlano(); }
  else if (k === 'escape' && v34) { salir34(); props(); }
  else if (k === 'escape' && aislado) salirAislado();
  else if (k === 'v' || k === 'escape') { setHerr('sel'); if (k === 'escape') { sel = null; render(); } }
  else if (k === 'm') setHerr('dibujar');
  else if (k === 'd') setHerr('div-v');
  else if (k === 'h') setHerr('div-h');
  else if (k === 'f') { zoom = 1; st.resetPan(); pan2d.planta = [0, 0]; pan2d.frente = [0, 0]; encuadrar(true); dibujarPlano(); }
  else if (aislado && vista === 'planta' && (k === 'r' || e.key.startsWith('Arrow'))) { e.preventDefault(); aviso('Planta de un solo mueble: es para medir, no se mueve.'); }
  else if (k === 'delete' || k === 'backspace') { e.preventDefault(); borrarSel(); }
  else if (k === 'r' && sel?.tipo === 'tirador') { const m = modulo(sel.m), t = m.tiradores.find((x) => x.id === sel.t); cambiar(() => { t.rot = ((+t.rot || 0) + 90) % 360; }); }
  else if (e.key.startsWith('Arrow') && sel?.tipo === 'vano') { // mover la ventana o puerta en su muro
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -paso, ArrowRight: paso }[e.key] || 0, dy = { ArrowUp: paso, ArrowDown: -paso }[e.key] || 0;
    cambiarVano((r, w, def) => {
      r.desde = Math.min(Math.max(0, (+r.desde || 0) + dx), w.largo - (+r.ancho || def.ancho));
      if (!def.puerta) r.antepecho = Math.min(Math.max(0, (+r.antepecho || 0) + dy), w.alto - (+r.alto || def.alto));
    });
  }
  else if (e.key.startsWith('Arrow') && sel?.tipo === 'objeto') { // mover el electrodoméstico
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -paso, ArrowRight: paso }[e.key] || 0, dy = { ArrowUp: paso, ArrowDown: -paso }[e.key] || 0;
    const W = vista === 'frente' && muroActivo();
    cambiarObjeto((o) => {
      if (vista === 'planta') { o.x = +o.x + dx; o.z = +o.z - dy; }
      else { o.x = +o.x + dx * (W ? W.u[0] : 1); o.z = +o.z + dx * (W ? W.u[1] : 0); o.elevacion = Math.max(0, +o.elevacion + dy); }
    });
  }
  else if (k === 'r' && sel?.tipo === 'objeto') cambiarObjeto((o) => { o.rotacion = ((+o.rotacion || 0) + 90) % 360; });
  else if (e.key.startsWith('Arrow') && sel?.tipo === 'artefacto') { // mover sobre la cubierta: ←→ a lo largo, ↑↓ hacia la pared o el canto
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -paso, ArrowRight: paso }[e.key] || 0, dy = { ArrowUp: paso, ArrowDown: -paso }[e.key] || 0;
    const s = { ...sel };
    cambiar((d) => {
      const m = d.modulos.find((x) => x.id === s.m), c = m && centroArtefacto(m, s.a); if (!c) return;
      const [gx, gz] = girar(dx, -dy, +m.rotacion || 0), mid = moverArtefacto(d, s.m, s.a, c[0] + gx, c[1] + gz);
      sel = { ...s, m: mid || s.m };
    });
  }
  else if (['vano', 'artefacto', 'div'].includes(sel?.tipo) && (k === 'r' || e.key.startsWith('Arrow') || e.key === 'PageUp' || e.key === 'PageDown')) { /* no aplica */ }
  else if (k === 'r' && sel && sel.tipo !== 'muro' && sel.tipo !== 'multi') girarConAviso(modulo(sel.m), 90);
  else if ((e.key === 'PageUp' || e.key === 'PageDown') && sel?.tipo === 'multi') { // subir / bajar varios
    e.preventDefault();
    const paso = (e.shiftKey ? 10 : 1) * (e.key === 'PageUp' ? 1 : -1), ids = sel.ids;
    cambiar((d) => d.modulos.filter((m) => ids.includes(m.id)).forEach((m) => { m.elevacion = Math.max(0, +m.elevacion + paso); }));
  }
  else if (e.key.startsWith('Arrow') && sel?.tipo === 'multi') { // mover varios juntos
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -paso, ArrowRight: paso }[e.key] || 0, dy = { ArrowUp: paso, ArrowDown: -paso }[e.key] || 0, ids = sel.ids;
    cambiar((d) => d.modulos.filter((m) => ids.includes(m.id)).forEach((m) => {
      if (vista === 'planta') { m.x = +m.x + dx; m.z = +m.z - dy; } else { moverFrente(m, dx); m.elevacion = Math.max(0, +m.elevacion + dy); }
    }));
  }
  else if ((e.key === 'PageUp' || e.key === 'PageDown') && sel && sel.tipo !== 'muro') { // subir / bajar
    e.preventDefault();
    const m = modulo(sel.m), paso = (e.shiftKey ? 10 : 1) * (e.key === 'PageUp' ? 1 : -1);
    cambiar(() => { m.elevacion = Math.max(0, +m.elevacion + paso); });
  }
  else if (e.key.startsWith('Arrow') && sel && sel.tipo !== 'muro') {
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -paso, ArrowRight: paso }[e.key] || 0, dy = { ArrowUp: paso, ArrowDown: -paso }[e.key] || 0;
    const m = modulo(sel.m);
    if (sel.tipo === 'tirador') { const t = m.tiradores.find((x) => x.id === sel.t); cambiar(() => { t.dx = +t.dx + dx; t.dy = +t.dy + dy; }); }
    else if (vista === 'planta') cambiar(() => { m.x = +m.x + dx; m.z = +m.z - dy; }); // en planta, ↑ va hacia el muro del fondo
    else cambiar(() => { moverFrente(m, dx); m.elevacion = Math.max(0, +m.elevacion + dy); });
  }
});

// Re-encuadrar al cambiar el tamaño de la ventana
new ResizeObserver(() => { encuadrar(true); dibujarPlano(); }).observe(lienzo);

// ===================== proyectos de clientes =====================
// Pestañas del panel derecho
$$('.ed-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
  $$('.ed-tabs [data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('#tab-props').hidden = b.dataset.tab !== 'props';
  $('#tab-mat').hidden = b.dataset.tab !== 'mat';
  $('#tab-cat').hidden = b.dataset.tab !== 'cat';
  if (b.dataset.tab === 'mat') { pintarMateriales(); pintarAcabTab(true); }
  $('#tab-coment').hidden = b.dataset.tab !== 'coment';
}));

// ===================== cocinas de referencia =====================
function regenerarPlantilla(gid, tipo, p) {
  const idx = modelo.modulos.findIndex((m) => leerPlantilla(m)?.g === gid);
  const nuevos = generar(tipo, p, gid);
  cambiar((d) => {
    d.modulos = d.modulos.filter((m) => leerPlantilla(m)?.g !== gid);
    d.modulos.splice(Math.max(0, idx), 0, ...nuevos);
    d.objetos = [...(d.objetos || []).filter((o) => leerPlantilla(o)?.g !== gid), ...(nuevos.objetos || [])]; // lámparas de la isla
  });
  sel = { tipo: 'modulo', m: nuevos[0].id }; render();
}
$('#plantillas').addEventListener('click', (e) => {
  if (e.target.closest('[data-esquinero]')) { agregarEsquinero(); return; }
  if (e.target.closest('[data-esquinero-aereo]')) { agregarEsquinero(true); return; }
  if (e.target.closest('[data-freezer]')) { agregarFreezer(); return; }
  const t = e.target.closest('[data-plantilla]')?.dataset.plantilla; if (!t) return;
  const nuevos = generar(t, parametrosIniciales(t, modelo.espacio));
  cambiar((d) => { d.modulos.push(...nuevos); if (nuevos.objetos?.length) d.objetos = [...(d.objetos || []), ...nuevos.objetos]; });
  sel = { tipo: 'modulo', m: nuevos[0].id };
  if (vista === 'frente') setVista('planta');
  render(); encuadrar(true);
  aviso(`${PLANTILLAS[t].nombre} insertada (${nuevos.length} módulos). Cambia sus medidas en el panel derecho y se redistribuye sola.`);
});

// Imagen de referencia por vista (se guarda solo en este navegador)
const referencias = crearReferencias({
  vista: () => vista,
  clave: () => (proyActual ? proyActual.id : 'local'),
  render, aviso,
  moduloSel: () => (sel && sel.tipo !== 'muro' ? modulo(sel.m) : null),
  // Aplica la propuesta de divisiones al módulo seleccionado, o crea uno nuevo sobre la imagen
  aplicarPropuesta(p, ref) {
    const m0 = sel && sel.tipo !== 'muro' ? modulo(sel.m) : null;
    cambiar((d) => {
      const m = m0 || nuevoModulo({ x: ref.x0, elevacion: ref.y0, ancho: p.ancho, alto: p.alto });
      m.ancho = p.ancho; m.alto = p.alto; m.zocalo = m.tipo === 'aereo' ? 0 : p.zocalo;
      m.columnas = p.columnas; m.tiradores = [];
      if (!m0) { m.nombre = 'Desde imagen'; d.modulos.push(m); sel = { tipo: 'modulo', m: m.id }; }
    });
  },
});

const planta = crearPlanta({
  cotasMuros: () => capas.cotas_muros,
  modelo: () => modelo, sel: () => sel, setSel: (s) => { sel = s; },
  cambiar, registrar, render, aviso, herr: () => herr, setHerr, vista: () => vista,
  escala: () => ({ s: st.scale, c: st.center, Wp: lienzo.clientWidth, Hp: lienzo.clientHeight }),
  fondo: (svg, M) => referencias.pintar(svg, M, 'planta'),
  seleccionarVarios: (ids, sumar) => seleccionarVarios(ids, sumar),
  apoyar: (o) => apoyar(o),
  soltarObjeto: (id, ev) => proponerSitios(id, ev),
  alternar: (id) => alternar(id),
  dividirPlanta: (id, p) => dividirPlanta(id, p),
  moverSolucion: (id, a, b) => moverSolucion(id, a, b),
  solo: () => (aislado && vista === 'planta' ? grupoAislado() : null), // «Ver solo este mueble»: Planta para medir
  estado: (t) => { estadoEl.textContent = `${ayuda()}   ·   ${t}`; },
  sugerencia: () => (verSugerencia ? revision?.sug || [] : []), // revisión de la cocina: plantilla semitransparente
  pasoZonas: () => paso.r?.avisos.find((a) => a.id === pasoMarca)?.zonas || [], // lo que marca un aviso de paso
  plano, lienzo,
});

iniciarProyectos({
  modelo: () => modelo,
  aviso,
  elegir: (id) => { sel = { tipo: 'modulo', m: id }; render(); },
  // Abre un proyecto (raw del repo) o vuelve al modelo local (raw = null).
  abrir(raw, info, { conservarVista = false } = {}) {
    const cambioDeProyecto = (proyActual?.id || null) !== (info?.id || null);
    proyActual = info;
    if (cambioDeProyecto) referencias.cargar(); // cada proyecto tiene sus propias imágenes de referencia
    hist.length = 0; fut.length = 0; sel = null;
    if (!raw) { modelo = cargar() || ejemplo(); pines = []; }
    else {
      modelo = aModelo(raw, uid);
      const cli = info.cliente; // lo que eligió el cliente en su portal: su melamina y colores por pieza pasan al modelo
      // lo que el borrador ya incluye de esa elección no se aplica de nuevo (taparía lo cambiado en el editor)
      const selCli = soloNuevo(cli?.sel, incorporada(info.borrador, cli?.firma));
      let deCliente = selCli ? aplicarCliente(modelo, selCli) : null;
      // tipo de esquina que eligió el cliente: se aplica solo, reacomodando a los vecinos (dueño, 2026-11-26)
      let esqCliente = selCli ? aplicarEsquinerosCliente(modelo, selCli) : [];
      if (!conservarVista) { // ¿quedó un borrador sin publicar? (aunque el proyecto haya cambiado después en el administrador)
        let b = null; try { b = JSON.parse(localStorage.getItem(claveProy(info.id))); } catch (e) {}
        if (b?.modelo?.modulos && JSON.stringify(b.modelo.modulos) !== JSON.stringify(modelo.modulos)) {
          respaldar(info.id, b.modelo, 'borrador sin publicar');
          const msg = b.sha === info.sha
            ? `Tienes cambios sin publicar en este proyecto (${b.modelo.modulos.length} muebles). ¿Recuperarlos?`
            : `Tienes cambios sin publicar en este proyecto (${b.modelo.modulos.length} muebles), hechos antes de que el proyecto se modificara en el administrador.\n\n¿Recuperarlos? (Si no, quedan guardados en «Respaldos».)`;
          if (confirm(msg)) {
            modelo = { ...b.modelo, nombre: modelo.nombre || b.modelo.nombre };
            // el borrador ya trae la elección del cliente de ese momento; si cambió después, se aplica encima
            const nuevo = cli?.sel && b.cliente !== cli.firma ? soloNuevo(cli.sel, incorporada({ sel_firma: b.cliente }, cli.firma)) : null;
            deCliente = nuevo ? aplicarCliente(modelo, nuevo) : null;
            esqCliente = nuevo ? aplicarEsquinerosCliente(modelo, nuevo) : [];
          }
          else aviso('Tu borrador quedó guardado en «Respaldos» (barra superior) por si lo necesitas.');
        }
      }
      if (modelo.modulos.some((m) => +m.rotacion)) aviso('Ojo: hay módulos girados (muro izquierdo); el editor los muestra sin girar.');
      if (deCliente && (deCliente.melamina || deCliente.piezas || deCliente.union)) aviso(`Cargué lo que eligió el cliente en su portal: ${textoCambios(deCliente)}. Queda como base al publicar.`);
      if (esqCliente.length) aviso(`El cliente eligió en su portal: ${esqCliente.join('; ')}.`);
    }
    document.querySelector('.ed-cliente-aviso')?.remove();
    if (!modelo.frente) modelo.frente = MEL[0]?.id || '';
    modelo.modulos.forEach(normalizar);
    pintarSelMel(); pintarColores();
    guardar(); render();
    if (!conservarVista) { zoom = 1; pan2d.planta = [0, 0]; pan2d.frente = [0, 0]; encuadrar(true); dibujarPlano(); }
    if (raw && modelo.modulos.length === 0) { setVista('frente'); setHerr('dibujar'); aviso('Proyecto vacío: dibuja el primer módulo arrastrando.'); }
  },
  pines(lista) { pines = lista; render({ panel: false }); },
  // Nueva lectura de la elección del cliente: tirador, cubierta, borde y muebles se ven al tiro; los materiales, con aviso.
  // Devuelve true si hay materiales nuevos por aplicar.
  clienteNuevo(cli) {
    if (!proyActual) return false;
    const visto = proyActual.cliente?.visto, antes = String(proyActual.cliente?.cotizar || '');
    const base = proyActual.cliente?.base ?? visto; // la elección que el modelo ya incluye
    proyActual.cliente = cli;
    cli.visto = cli.firma; cli.base = base;
    render();
    if (String(cli.cotizar || '') !== antes && !$('#tab-mat').hidden) pintarMateriales();
    if (!cli?.sel || cli.firma === visto) return !!document.querySelector('.ed-cliente-aviso');
    const nuevo = soloNuevo(cli.sel, incorporada({ sel_firma: base }, cli.firma)); // solo lo que cambió desde entonces
    // tipo de esquina: se aplica solo (el cliente decide desde «Propuesta enviada»); Ctrl+Z lo deshace
    if (aplicarEsquinerosCliente(JSON.parse(JSON.stringify(modelo)), nuevo).length) {
      let av = []; cambiar((d) => { av = aplicarEsquinerosCliente(d, nuevo); });
      aviso(`El cliente eligió en su portal: ${av.join('; ')}. Ctrl+Z lo deshace.`);
    }
    // unión del rincón de la cubierta: también se aplica sola (la decide el cliente en su pestaña Cubierta)
    const uc = nuevo.union_cubierta;
    if ((uc === '45' || uc === '90') && uc !== (modelo.union_cubierta || '90')) { cambiar((d) => { d.union_cubierta = uc; }); aviso(`El cliente eligió la unión del rincón en ${uc}°. Ctrl+Z lo deshace.`); }
    const c = aplicarCliente(JSON.parse(JSON.stringify(modelo)), nuevo);
    if (!c.melamina && !c.piezas) return false;
    avisoCliente(c, nuevo, cli);
    return true;
  },
  enfocarPin(p) {
    setVista('3d');
    pinFoco = p.n; render({ panel: false });
    setTimeout(() => { pinFoco = null; }, 2000);
  },
});

modelo.modulos.forEach(normalizar);
setHerr('sel');
render();
referencias.cargar();
window.editor = { get modelo() { return modelo; }, st, setVista, setHerr, render, referencias, precios: aplicarPrecios }; // para depurar en la consola

// ===================== versión nueva del editor =====================
// Una pestaña abierta sigue con el código con que se cargó. Si se publicó una versión nueva, se avisa para recargar.
async function revisarVersion() {
  try {
    const v = await fetch(`${window.DM.base}/assets/data/version.json`, { cache: 'no-store' }).then((r) => r.json());
    if (v.build && window.DM.build && v.build !== window.DM.build && !document.querySelector('.ed-version')) {
      const b = document.createElement('div');
      b.className = 'ed-version';
      b.innerHTML = 'Hay una versión nueva del editor. <button>Recargar</button><small>Tus cambios quedan guardados en este navegador.</small>';
      b.querySelector('button').addEventListener('click', () => location.reload());
      document.body.append(b);
    }
  } catch (e) {}
}
setInterval(revisarVersion, 3 * 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarVersion(); });
