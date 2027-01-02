// Características del elemento elegido (dueño, 2026-11-29): en el panel izquierdo, lo propio de una puerta o un cajón
// que sirve para comprar sus materiales — bisagras, tapacanto de cada borde, tiradores y el resumen de compra.
import { bordesPieza, bisagrasSeccion, cantosPorColor } from './despiece.js';
import { celdas, tablero, TIRADORES, tiradorDef } from './modelo.js';
import { frenteDe } from './secciones.js';
import { margenTirador, MARGEN_TIRADOR } from './tirador-auto.js';
import { TIPOS_BISAGRA, ESPESORES_DE, ALTO_TENSOR_15, ANCHO_BISAGRA_EXTRA, cantoGeneral, mmDeColor, textoMm } from './herrajes.js';

const cm = (v) => `${Math.round(v * 10) / 10}`.replace('.', ',');
const LADO = { sup: 'Arriba', inf: 'Abajo', izq: 'Izquierda', der: 'Derecha', frente: 'Delante', atras: 'Atrás' };
const COLOR_TIRADOR = { negro: 'Negro mate', acero: 'Acero', dorado: 'Dorado', blanco: 'Blanco' };
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const nombreElemento = (f) => ({ puerta: 'Puerta', puerta_doble: 'Puertas', cajon: 'Cajón', panel: 'Panel fijo', abierto: 'Sección abierta' }[f?.tipo] || 'Sección');

// ayuda = { esc, esfera, nombre(mid), catalogo (tiradores de la configuración de precios), modelo, despiece }
export function bloqueElemento(m, col, fila, frente, ayuda) {
  const d = ayuda.despiece, k = `f|${col}|${fila}`, c = celdas(m).find((x) => x.col === col && x.fila === fila);
  if (!c || !d) return '';
  const frentes = d.piezas.filter((p) => p.m === m.id && p.k === k);
  ayuda = { ...ayuda, elegir: (k, label, v, pares, cls = '') => `<label class="ed-campo ${cls}">${label}<select data-k="${ayuda.esc(k)}">${pares.map(([a, b]) => `<option value="${ayuda.esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${ayuda.esc(b)}</option>`).join('')}</select></label>` };
  return bisagras(m, col, fila, frente, ayuda) + tapacantos(m, frentes, ayuda) + tiradores(m, col, fila, ayuda) + compra(m, col, fila, ayuda);
}

function bisagras(m, col, fila, f, { elegir, esc }) {
  const hojas = bisagrasSeccion(m, col, fila); if (!hojas.length) return '';
  const T = tablero(m) * 10, h0 = hojas[0], alto15 = T < 18 && !h0.abatible && h0.alto > ALTO_TENSOR_15 + .05;
  const filas = hojas.map((h) => {
    const o = f.bisagras?.[h.hoja] || {};
    const cantidades = [['', `Automática (${h.auto_n})`], ...[1, 2, 3, 4, 5, 6, 7].map((n) => [n, n])];
    const tipos = [['', `Automático (${TIPOS_BISAGRA[h.auto_t].toLowerCase()})`], ...Object.entries(TIPOS_BISAGRA)];
    return `${hojas.length > 1 ? `<p class="ed-el-hoja">Hoja ${h.hoja + 1}</p>` : ''}<div class="ed-campos">
      ${elegir(`el.bis.${h.hoja}.n`, 'Cantidad', o.n ?? '', cantidades)}${elegir(`el.bis.${h.hoja}.t`, 'Tipo', o.t || '', tipos)}</div>`;
  }).join('');
  const porque = h0.abatible ? 'Abatible: parte con 2 bisagras (la tabla por altura es para las que abren de lado).'
    : `Automática por medida: ${cm(h0.alto)} de alto × ${cm(h0.ancho)} de ancho en ${T} mm${h0.ancho > ANCHO_BISAGRA_EXTRA[T >= 18 ? 18 : 15] + .05 ? ' (suma 1 por ancha)' : ''}.`;
  return `<div class="ed-plantilla ed-el"><p class="sub">Bisagras</p>${filas}<p class="ed-ayuda">${esc(porque)}${T < 18 ? ' En 15 mm: cazoleta a 12 mm como máximo (broca con tope) y tornillos de 3,5 × 13 mm.' : ''}</p>
    ${alto15 ? `<p class="ed-ayuda ed-error">Sobre ${ALTO_TENSOR_15} cm en 15 mm la puerta tiende a pandearse: ponle un tensor embutido o hazla en 18 mm.</p>` : ''}</div>`;
}

function tapacantos(m, piezas, { modelo, elegir, esc, esfera, nombre, espesores }) {
  if (!piezas.length) return '';
  const general = cantoGeneral(modelo), mmDe = (tono) => ESPESORES_DE[tono].map((v) => [v, `${textoMm(v)} mm`]);
  const bloques = piezas.filter((p) => p.tipo === 'tablero').map((p, _, todas) => {
    const filas = bordesPieza(m, p, general).map((e) => {
      const color = e.mid || (p.material === 'frente' ? modelo.frente : p.material);
      const lleva = e.dePartida || e.mid, dePartida = lleva ? `${general.de?.[color] ? 'Del color' : 'General'} (${textoMm(mmDeColor(general, color, e.tono))} mm)` : 'Sin canto (de partida)';
      const venden = espesores?.(color), medidas = venden?.length ? venden.map((v) => [v, `${textoMm(v)} mm`]) : mmDe(e.tono); // los que vende Imperial en ese color
      if (e.propio > 0 && !medidas.some(([v]) => v === e.propio)) medidas.push([e.propio, `${textoMm(e.propio)} mm`]);
      const lista = [['', dePartida], ...medidas, ...(lleva && !e.ultimo ? [[0, 'Sin canto']] : [])];
      return `<div class="ed-el-canto"><button type="button" data-elc="${esc(e.clave)}" title="Color del canto: ${esc(e.mid ? nombre(e.mid) : 'el de la pieza')} · tocar para cambiar"${e.lleva ? '' : ' disabled'}><i class="ed-esfera" style="${e.lleva ? esfera(color) : 'background: transparent'}"></i></button>
        ${elegir(`el.tc|${e.clave}`, LADO[e.lado], e.propio ?? '', lista)}</div>`;
    }).join('');
    return `${todas.length > 1 ? `<p class="ed-el-hoja">Hoja ${(p.hoja ?? 0) + 1}</p>` : ''}${filas}`;
  }).join('');
  if (!bloques) return '';
  return `<div class="ed-plantilla ed-el"><p class="sub">Tapacanto de cada borde</p>${bloques}
    <p class="ed-el-hoja">Espesor general del proyecto</p><div class="ed-campos">${elegir('el.tcg.blanco', 'Blanco', general.blanco, mmDe('blanco'))}${elegir('el.tcg.color', 'Color', general.color, mmDe('color'))}</div>
    <p class="ed-ayuda">La medida de corte descuenta el espesor de cada canto. Los bordes distintos al general van marcados en el Excel de Imperial para elegirlos en su optimizador.</p></div>`;
}

function tiradores(m, col, fila, { elegir, catalogo }) {
  const mios = (m.tiradores || []).filter((t) => !t.esq && t.col === col && t.fila === fila);
  const filas = mios.map((t, i) => {
    const enCat = catalogo.findIndex((c) => c.nombre === t.nombre);
    const modelos = { ...Object.fromEntries(catalogo.map((c, j) => [`cat|${j}`, c.nombre])), ...Object.fromEntries(Object.entries(TIRADORES).map(([k, v]) => [k, `Básico · ${v.nombre}`])) };
    if (enCat < 0 && !modelos[t.modelo]) modelos[t.modelo] = tiradorDef(t.modelo)?.nombre || t.modelo;
    const colores = { ...COLOR_TIRADOR }; if (!colores[t.color]) colores[t.color] = t.color;
    return `${mios.length > 1 ? `<p class="ed-el-hoja">Tirador ${i + 1}</p>` : ''}<div class="ed-campos">
      ${elegir(`el.tir|${t.id}|modelo`, 'Modelo', enCat >= 0 ? `cat|${enCat}` : t.modelo, Object.entries(modelos), 'ancho2')}${elegir(`el.tir|${t.id}|color`, 'Color', t.color, Object.entries(colores), 'ancho2')}</div>
      <div class="ed-botones"><button data-a="el-tir-ver:${t.id}">Ubicarlo</button><button data-a="el-tir-quitar:${t.id}" class="peligro">Quitar</button></div>`;
  }).join('');
  const f = frenteDe(m, col, fila), medidas = [1.5, 2, 2.5, 3, 4, 5], en = (v) => [...new Set([...medidas, v])].sort((a, b) => a - b).map((n) => [n, `${String(n).replace('.', ',')} cm`]);
  const propio = f?.tirador_margen ?? '', delMueble = Number.isFinite(+m.tirador_margen) && m.tirador_margen !== '' && m.tirador_margen != null ? +m.tirador_margen : MARGEN_TIRADOR;
  const distancia = mios.length ? `<p class="ed-el-hoja">Distancia al canto</p><div class="ed-campos">
      ${elegir('el.tm|f', 'Esta puerta', propio === '' ? '' : +propio, [['', `Igual al mueble (${String(margenTirador(m, {})).replace('.', ',')})`], ...en(+propio || 0).filter(([n]) => n)])}
      ${elegir('el.tm|m', 'Todo el mueble', delMueble, en(delMueble))}
      ${elegir('el.tm|p', 'Todo el proyecto', '', [['', 'Elegir…'], ...en(delMueble).filter(([n]) => n)])}</div>
      <p class="ed-ayuda">Del extremo del tirador al canto de la puerta (2,5 cm de partida). Al cambiarla, los tiradores de esa puerta, mueble o proyecto se ponen de nuevo con las reglas: puerta con el tirador al lado contrario de sus bisagras, arriba en basales y abajo en aéreos, a altura de mano si pasa de 100 cm de alto; cajón ancho al centro. Se deshace con Ctrl+Z.</p>` : '';
  return `<div class="ed-plantilla ed-el"><p class="sub">Tiradores</p>${filas || '<p class="ed-ayuda">Sin tirador.</p>'}<div class="ed-botones"><button data-a="tirador">+ Tirador</button></div>${distancia}</div>`;
}

// Todo lo que hay que comprar para esta sección: sus piezas (puerta o cajón, repisas, división, caja) y sus herrajes
function compra(m, col, fila, { modelo, despiece: d, esc, nombre }) {
  const k = `f|${col}|${fila}`;
  const piezas = d.piezas.filter((p) => p.m === m.id && (p.k === k || p.k.startsWith(`${k}|`)));
  const cortes = new Map();
  for (const p of piezas) {
    if (p.tipo === 'pino') continue;
    const mat = p.tipo === 'cholguan' ? `Cholguán ${nombre(p.material.replace('cholguan:', ''))}` : nombre(p.material);
    const medida = `${cm((p.corte || p).ancho)} × ${cm((p.corte || p).alto)}`, clave = `${mat}|${medida}`;
    cortes.set(clave, { mat, medida, n: (cortes.get(clave)?.n || 0) + 1 });
  }
  const lista = [...cortes.values()].map((x) => `${x.n} × ${x.medida} cm · ${x.mat}`);
  for (const c of cantosPorColor(modelo, piezas)) lista.push(`Tapacanto ${nombre(c.color)} de ${textoMm(c.mm)} mm: ${cm(c.m)} m`);
  const porTipo = {};
  for (const h of bisagrasSeccion(m, col, fila)) porTipo[h.t] = (porTipo[h.t] || 0) + h.n;
  for (const [t, n] of Object.entries(porTipo)) if (n) lista.push(plural(n, `bisagra ${TIPOS_BISAGRA[t].toLowerCase()}`, `bisagras ${TIPOS_BISAGRA[t].toLowerCase()}${t === 'g180' ? '' : 's'}`));
  const cajon = (d.cajones || []).find((x) => x.m === m.id && x.k === k);
  if (cajon) lista.push(`${plural(cajon.juegos || 1, 'juego', 'juegos')} de correderas de ${cajon.corredera} cm`);
  const tirs = new Map();
  for (const t of (m.tiradores || []).filter((x) => !x.esq && x.col === col && x.fila === fila)) {
    const n = `${t.nombre || tiradorDef(t.modelo)?.nombre || t.modelo} (${(COLOR_TIRADOR[t.color] || t.color).toLowerCase()})`; tirs.set(n, (tirs.get(n) || 0) + 1);
  }
  for (const [n, c] of tirs) lista.push(`${plural(c, 'tirador', 'tiradores')} ${n}`);
  if (!lista.length) return '';
  return `<div class="ed-plantilla ed-el"><p class="sub">Para comprar · esta sección</p><ul class="ed-el-compra">${lista.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}

// Aplica un cambio de la sección «Elemento» (claves «el.…» o «el.…|…»). Devuelve true si la clave era suya.
export function aplicarElemento(modelo, m, k, v, s, catalogo, aCatalogo) {
  if (!k.startsWith('el.')) return false;
  if (k.startsWith('el.tcg.')) { const g = cantoGeneral(modelo); modelo.tapacanto = { blanco: g.blanco, color: g.color, [k.slice(7)]: +v }; return true; }
  if (k.startsWith('el.tc|')) {
    const clave = k.slice(6); m.cantos = { ...(m.cantos || {}) };
    if (v === '') delete m.cantos[clave]; else m.cantos[clave] = +v;
    if (!Object.keys(m.cantos).length) delete m.cantos;
    return true;
  }
  if (k.startsWith('el.tm|')) { // distancia del tirador al canto: de esta puerta, de todo el mueble o de todo el proyecto
    const poner = (o) => { if (v === '' || !(+v >= 0)) delete o.tirador_margen; else o.tirador_margen = +v; };
    if (k === 'el.tm|f' && s.frente) poner(s.frente); else if (k === 'el.tm|m') poner(m); else if (k === 'el.tm|p' && v !== '') for (const x of modelo.modulos) x.tirador_margen = +v;
    return true;
  }
  if (k.startsWith('el.tir|')) {
    const [, id, campo] = k.split('|'), t = (m.tiradores || []).find((x) => x.id === id); if (!t) return true;
    if (campo === 'modelo' && String(v).startsWith('cat|')) { const c = catalogo[+String(v).slice(4)]; if (c) Object.assign(t, { modelo: aCatalogo(c), color: c.color || t.color, nombre: c.nombre }); } else { t[campo] = v; if (campo === 'modelo') delete t.nombre; }
    return true;
  }
  const r = /^el\.bis\.(\d+)\.(n|t)$/.exec(k);
  if (r && s.fila != null) {
    const f = s.frente; if (!f) return true;
    const [, hoja, campo] = r, o = { ...(f.bisagras?.[hoja] || {}) };
    if (v === '') delete o[campo]; else o[campo] = campo === 'n' ? +v : v;
    f.bisagras = { ...(f.bisagras || {}), [hoja]: o };
    if (!Object.keys(o).length) delete f.bisagras[hoja];
    if (!Object.keys(f.bisagras).length) delete f.bisagras;
  }
  return true;
}
