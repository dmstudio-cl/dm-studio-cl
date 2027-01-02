// Catálogo de Imperial (dueño, 2027-01-02): las planchas de cada color (espesor y formato) y los rollos de cada tapacanto
// (espesor y metros), con SKU, link, precio y stock. Vive en el repo privado (config/catalogo-imperial.json).
// Lo elegido queda en el modelo y solo eso usa el catálogo (las mismas reglas del Worker, «Catálogo de Imperial»):
//   · modelo.planchas_de['color|espesor'] = { sku, formato }  ·  modelo.canto_de[color] = espesor en mm
//   · modelo.canto_auto (proyectos nuevos): cada color parte con el espesor con stock más cercano a 0,45 mm
// Un proyecto anterior se cotiza igual que siempre mientras no se elija nada aquí.
import { despiece, cantosPorColor } from './despiece.js';
import { elegirTapacanto, hayRollos } from './tapacantos.js';
import { aMelamina } from './colores.js';

export const ESPESOR_ESTANDAR = 15, ESPESORES_MUEBLE = [15, 18]; // mm con los que se arma un mueble
const PARTIDA = '1830x2500', HOLGURA = 4; // mm que el rollo debe pasar del espesor de la plancha (regla de Imperial)
const limpio = (m) => aMelamina(String(m || '').replace(/^liston:/, ''));
export const claseMm = (mm) => (+mm < .6 ? .45 : +mm); // 0,4 y 0,45 mm son el mismo tapacanto
const skuDe = (url) => (/\/product\/([\w-]+)/.exec(String(url || '')) || [])[1] || '';
const planchaPropia = (cfg, mat) => (cfg?.planchas || []).find((x) => x.codigo === mat && +x.precio > 0);

// Precio y stock del día (leídos por el Worker) sobre el archivo
export function conVivo(cat, vivo) {
  if (!cat || !vivo) return cat;
  const al = (x) => (vivo[x.sku] ? { ...x, precio: vivo[x.sku][0] || x.precio, stock: vivo[x.sku][1] } : x);
  return { ...cat, melaminas: cat.melaminas.map(al), tapacantos: cat.tapacantos.map(al) };
}
const orden = (a, b) => a.espesor - b.espesor || (b.stock > 0) - (a.stock > 0) || !!a.nota - !!b.nota || (b.formato === PARTIDA) - (a.formato === PARTIDA) || a.precio - b.precio;
// Planchas que vende Imperial de un color. estandar = la de la Configuración de precios, con la que se cotiza sin elegir
export function planchasDe(cat, cfg, mat) {
  const propia = planchaPropia(cfg, mat), sku = skuDe(propia?.url_imperial);
  return (cat?.melaminas || []).filter((x) => x.codigo === mat).map((x) => ({ ...x, ...(sku && x.sku === sku ? { estandar: true } : {}), sirve: ESPESORES_MUEBLE.includes(+x.espesor) }))
    .sort((a, b) => a.espesor - b.espesor || !!b.estandar - !!a.estandar || orden(a, b));
}
export const mejorPlancha = (cat, mat, esp) => (cat?.melaminas || []).filter((x) => x.codigo === mat && +x.espesor === +esp).sort(orden)[0] || null;
export const planchaElegida = (modelo, mat, esp) => modelo.planchas_de?.[`${mat}|${esp}`]?.sku || '';

const colorPropio = (cfg, mat) => (cfg?.planchas || []).find((x) => x.codigo === mat && x.tapacanto_color)?.tapacanto_color;
export const colorCanto = (cat, cfg, mat) => colorPropio(cfg, mat) || cat?.tapacanto_de?.[mat] || null;
function rollosCanto(cat, cfg, mat) {
  const color = colorCanto(cat, cfg, mat); if (!color) return [];
  const suyos = (cat?.tapacantos || []).filter((r) => r.color === color).map((r) => ({ ...r, sin_stock: !(r.stock > 0) })), vistos = new Set(suyos.map((r) => r.sku));
  return [...suyos, ...(cfg?.tapacantos || []).filter((r) => r.color === color && !r.encolado && +r.precio > 0 && !vistos.has(String(r.sku)))];
}
const anchosPara = (rollos, esp) => { const a = rollos.filter((r) => +r.ancho_mm >= +esp + HOLGURA); return a.length ? a : rollos; };
// Tapacantos de un color por espesor: [{ mm, rollos (con stock primero), hay, ancho }]
export function cantosDe(cat, cfg, mat, esp = ESPESOR_ESTANDAR) {
  const grupos = new Map();
  for (const r of anchosPara(rollosCanto(cat, cfg, mat), esp)) { const c = claseMm(r.espesor_mm); grupos.set(c, [...(grupos.get(c) || []), r]); }
  return [...grupos].sort((a, b) => a[0] - b[0]).map(([mm, rs]) => {
    const color = rs[0].color, el = elegirTapacanto({ tapacantos: rs }, color, esp), rollos = el.motivo ? rs : el.rollos;
    return { mm, hay: !el.motivo, ancho: el.ancho || +rs[0].ancho_mm, tipo: el.tipo || rs[0].tipo || 'pvc', rollos: [...rollos].sort((a, b) => a.largo_m - b.largo_m) };
  });
}
// Espesor con el que parte un color: el más cercano a 0,45 mm que tenga stock
export const cantoDePartida = (cat, cfg, mat, esp) => cantosDe(cat, cfg, mat, esp).filter((c) => c.hay).sort((a, b) => Math.abs(a.mm - .45) - Math.abs(b.mm - .45))[0]?.mm || 0;
// Rollo que se compra para un color, espesor de plancha y de canto (como el Worker)
export function rolloPara(cat, cfg, mat, esp, mm) {
  const todos = anchosPara(rollosCanto(cat, cfg, mat), esp), color = colorCanto(cat, cfg, mat);
  const exacto = elegirTapacanto({ tapacantos: todos.filter((r) => claseMm(r.espesor_mm) === claseMm(mm)) }, color, esp);
  return exacto.motivo ? elegirTapacanto({ tapacantos: todos }, color, esp) : exacto;
}

// Colores y espesores que usa el modelo: Map color → { espesores: Set, muebles: Set }
export function usados(modelo, d = despiece(modelo)) {
  const out = new Map(), de = (c) => { const k = limpio(c) === 'frente' ? limpio(modelo.frente) : limpio(c); if (!k || k.startsWith('color:')) return null; if (!out.has(k)) out.set(k, { espesores: new Set(), muebles: new Set() }); return out.get(k); };
  for (const p of d.piezas) if (p.tipo === 'tablero') { const u = de(p.material); if (u) { u.espesores.add(+p.espesor); u.muebles.add(p.m); } }
  for (const c of cantosPorColor(modelo, d.piezas)) de(c.color);
  return out;
}
// ¿Este color se cotiza con el catálogo?
export const conReglaNueva = (modelo, cfg, mat) => !!modelo.canto_auto || +modelo.canto_de?.[mat] > 0 || (!colorPropio(cfg, mat) && !(cfg?.planchas || []).some((x) => x.codigo === mat));

// Proyecto nuevo: cada color usado parte con un tapacanto que existe y tiene stock. Devuelve true si agregó alguno.
export function completarCantos(modelo, cat, cfg) {
  if (!modelo.canto_auto || !cat || !hayRollos(cfg)) return false;
  let cambio = false;
  for (const [mat, u] of usados(modelo)) {
    if (modelo.canto_de?.[mat] > 0) continue;
    const mm = cantoDePartida(cat, cfg, mat, Math.max(0, ...u.espesores) || ESPESOR_ESTANDAR); if (!mm) continue;
    modelo.canto_de = { ...(modelo.canto_de || {}), [mat]: mm }; cambio = true;
  }
  return cambio;
}

// Muebles que cambian de tablero juntos: un esquinero con las secciones que lleva adentro
function conSecciones(modelo, ids) {
  const out = new Set(ids);
  for (const m of modelo.modulos) if (m.anexo?.esq && (out.has(m.id) || out.has(m.anexo.esq))) out.add(m.anexo.esq);
  for (const m of modelo.modulos) if (m.anexo?.esq && out.has(m.anexo.esq)) out.add(m.id);
  return out;
}
// Aplica lo elegido para un color. plancha = una de planchasDe() o null; canto = mm o 0; ids = muebles donde vale el espesor
export function aplicarMedida(modelo, cat, cfg, { mat, plancha = null, canto = 0, ids = [] }) {
  const poner = (k, o) => { modelo.planchas_de = { ...(modelo.planchas_de || {}) }; if (o) modelo.planchas_de[k] = { sku: o.sku, formato: o.formato }; else delete modelo.planchas_de[k]; if (!Object.keys(modelo.planchas_de).length) delete modelo.planchas_de; };
  if (plancha) {
    poner(`${mat}|${plancha.espesor}`, plancha.estandar ? null : plancha);
    const todos = conSecciones(modelo, ids); let cambio = false;
    for (const m of modelo.modulos) if (todos.has(m.id) && !m.artefacto && (+m.tablero || ESPESOR_ESTANDAR) !== +plancha.espesor) { m.tablero = +plancha.espesor; cambio = true; }
    // el mueble completo pasa a ese espesor: sus otros colores también necesitan su plancha
    if (cambio && +plancha.espesor !== ESPESOR_ESTANDAR) for (const [c, u] of usados(modelo)) {
      if (c === mat || !u.espesores.has(+plancha.espesor) || planchaElegida(modelo, c, plancha.espesor)) continue;
      const b = mejorPlancha(cat, c, plancha.espesor); if (b) poner(`${c}|${plancha.espesor}`, b);
    }
  }
  if (canto > 0) modelo.canto_de = { ...(modelo.canto_de || {}), [mat]: +canto };
}

// Configuración de precios con lo elegido del catálogo encima, para el Excel, los rollos y las planchas del proyecto
export function conCatalogo(cfg, cat, modelo) {
  if (!cfg || !cat || !modelo) return cfg;
  const planchas = [], skus = new Set(), rollos = [], tapados = new Set(), us = usados(modelo);
  for (const [mat, u] of us) {
    const propia = planchaPropia(cfg, mat);
    for (const esp of u.espesores) {
      const sku = planchaElegida(modelo, mat, esp), x = (sku && cat.melaminas.find((y) => y.sku === sku && y.codigo === mat))
        || (!propia || (modelo.canto_auto && (+propia.espesor || 15) !== esp) ? mejorPlancha(cat, mat, esp) : null);
      if (!x) continue;
      if (sku && propia && (+propia.espesor || 15) === esp) tapados.add(propia);
      planchas.push({ ...(propia || {}), codigo: mat, espesor: esp, formato: x.formato, precio: x.precio, url_imperial: x.url, tapacanto_color: colorCanto(cat, cfg, mat) || undefined });
    }
    if (conReglaNueva(modelo, cfg, mat)) for (const r of rollosCanto(cat, cfg, mat)) if (!skus.has(String(r.sku))) { skus.add(String(r.sku)); rollos.push(r); }
  }
  if (!planchas.length && !rollos.length) return cfg;
  const base = (cfg.planchas || []).filter((x) => !tapados.has(x)), en15 = (x) => +x.espesor === ESPESOR_ESTANDAR;
  const otra = (x) => us.has(x.codigo) && !us.get(x.codigo).espesores.has(+x.espesor || ESPESOR_ESTANDAR); // plancha de un espesor que el color no usa: al final
  return { ...cfg, planchas: [...planchas.filter(en15), ...base.filter((x) => !otra(x)), ...planchas.filter((x) => !en15(x)), ...base.filter(otra)],
    ...(hayRollos(cfg) ? { tapacantos: [...rollos, ...cfg.tapacantos.filter((r) => !skus.has(String(r.sku)))] } : {}) };
}
