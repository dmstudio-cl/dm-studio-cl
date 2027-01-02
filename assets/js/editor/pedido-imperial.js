// Pedido de corte a Imperial (dueño, 2027-01-02): revisa cada melamina contra las reglas de su optimizador y arma las
// filas del Excel. Lo usan el editor y el estudio. No cambia piezas, planchas ni precios: solo cómo se pide el corte.
// Reglas comprobadas en su optimizador (soa-iis.imperial.cl, 2027-01-02):
//   · pieza mínima 300 × 100 mm; máxima, la plancha menos 10 mm de refilado en total (2490 × 1820)
//   · el tapacanto SUMA su espesor: se pide la medida de corte (final − canto), que ya trae el despiece
//   · hasta 2 tapacantos por pedido. En las columnas G/I/K/M: 0 = sin canto, 1 = «Tapacanto 1», 2 = «Tapacanto 2»
//     (el comentario del template dice «2 = no aplica», pero su importador lo lee como el segundo tapacanto)
//   · el SKU del tapacanto de la celda G3 no lo lee: se eligen los dos en la ventana que abre al cargar el Excel
//   · el tapacanto debe ser al menos 4 mm más ancho que el espesor de la plancha
//   · un pedido por material y espesor; el SKU tiene que ser el de ese espesor
import { PLANCHA } from './optimizador.js';
import { filasImperial, skuDe, bajoMinimo, MINIMO } from './imperial.js';
import { bordesPieza } from './despiece.js';
import { cuerpoDe } from './modelo.js';
import { cantoGeneral, textoMm } from './herrajes.js';
import { aMelamina } from './colores.js';
import { hayRollos, colorTapacanto, elegirTapacanto, comprarRollos, textoRollos } from './tapacantos.js';

export const MAX_TAPACANTOS = 2, HOLGURA_CANTO = 4; // mm que el rollo debe pasar del espesor de la plancha
const limpio = (m) => aMelamina(String(m || '').replace(/^liston:/, ''));
const distinto = (a, b) => Math.abs(a - b) > .06; // 0,4 y 0,45 mm cuentan como el mismo
const mm = (v) => `${textoMm(v)} mm`;

// Los 4 cantos de una pieza: [los 2 del ancho, los 2 del alto] = { clave, color, mm } o null si va sin canto
function lectorDeCantos(modelo) {
  const general = cantoGeneral(modelo), cuerpos = new Map();
  return (p) => {
    if (!cuerpos.has(p.m)) { const o = (modelo.modulos || []).find((x) => x.id === p.m); cuerpos.set(p.m, o ? cuerpoDe(o).m : null); }
    const m = cuerpos.get(p.m); if (!m) return null;
    const propia = p.canto || (p.canto_color ? 'frente' : p.material);
    return bordesPieza(m, p, general).map((e) => {
      if (!e.lleva) return null;
      const c = limpio(e.mid || propia), color = c === 'frente' ? modelo.frente || c : c;
      return { clave: `${color}|${e.mm}`, color, mm: e.mm };
    });
  };
}

// Rollo para un canto: del espesor que descuenta el corte; si no hay, el que cotiza el precio (y avisa la diferencia)
function rolloPara(cfg, t, espesor) {
  const col = colorTapacanto(cfg, t.color); if (!col) return { aviso: 'no tiene color de tapacanto asignado en Configuración de precios' };
  const anchos = (cfg.tapacantos || []).filter((r) => +r.ancho_mm >= espesor + HOLGURA_CANTO);
  const exacto = elegirTapacanto({ ...cfg, tapacantos: anchos.filter((r) => !distinto(+r.espesor_mm, t.mm)) }, col, espesor);
  if (!exacto.motivo) return { el: exacto };
  const otro = elegirTapacanto({ ...cfg, tapacantos: anchos }, col, espesor);
  if (otro.motivo) return { aviso: `${otro.motivo} (ancho mínimo ${espesor + HOLGURA_CANTO} mm)` };
  return { el: otro, aviso: `el corte descuenta ${mm(t.mm)} por canto y el rollo que hay es de ${mm(otro.espesor)}: cada canto deja la pieza ${mm(Math.round(Math.abs(t.mm - otro.espesor) * 100) / 100)} más ${t.mm > otro.espesor ? 'chica' : 'grande'}. Para que calce, cambia el espesor general del tapacanto en Elemento y vuelve a descargar` };
}

// g: un grupo de optimizarDespiece → { sku, tapacanto, filas, cantos: [{ n, color, mm, m, sku, pedir }], avisos: [texto] }
export function prepararPedido(g, { modelo, cfg = null, nombre = (x) => x }) {
  const avisos = [], leer = lectorDeCantos(modelo), cantosDe = new Map(), tipos = new Map();
  for (const p of g.piezas) {
    const c = leer(p); if (!c) continue;
    cantosDe.set(p, c);
    c.forEach((e, i) => { if (!e) return; const t = tipos.get(e.clave) || { ...e, m: 0 }; t.m += (i < 2 ? p.ancho : p.alto) / 1000; tipos.set(e.clave, t); });
  }
  const orden = [...tipos.values()].sort((a, b) => b.m - a.m || (a.clave < b.clave ? -1 : 1));
  const cantos = orden.slice(0, MAX_TAPACANTOS).map((t, i) => ({ n: i + 1, ...t })), fuera = orden.slice(MAX_TAPACANTOS);
  const numero = new Map(cantos.map((t) => [t.clave, t.n])), nombreCanto = (t) => `${nombre(t.color)} de ${mm(t.mm)}`;

  // plancha: el SKU tiene que ser de este espesor
  const mismas = (cfg?.planchas || []).filter((x) => x.codigo === g.material), deEspesor = mismas.filter((x) => (+x.espesor || 15) === +g.espesor);
  const plancha = deEspesor.find((x) => skuDe(x.url_imperial)) || deEspesor[0], sku = skuDe(plancha?.url_imperial);
  if (!sku) {
    avisos.push(mismas.length && !deEspesor.length
      ? `Falta el SKU: en Configuración de precios esta melamina está cargada en ${[...new Set(mismas.map((x) => +x.espesor || 15))].join(' y ')} mm y el pedido es de ${g.espesor} mm.`
      : 'Falta el SKU: agrega el link de Imperial de esa plancha en Configuración de precios (o escríbelo en la celda B3).');
  }
  const f = String(plancha?.formato || '').split('x').map(Number);
  if (f[0] > 0 && f[1] > 0 && (Math.max(...f) !== PLANCHA.base || Math.min(...f) !== PLANCHA.altura)) avisos.push(`La plancha es de ${Math.max(...f)} × ${Math.min(...f)} mm y el acomodo se calculó en ${PLANCHA.base} × ${PLANCHA.altura} mm: la cantidad de planchas puede variar.`);

  // tapacantos: cuál es el 1 y cuál el 2
  for (const t of cantos) {
    if (!hayRollos(cfg)) { if (t.color === g.material) t.sku = plancha?.tapacanto_sku || ''; continue; }
    const r = rolloPara(cfg, t, +g.espesor);
    if (r.el) { const c = comprarRollos(r.el.rollos, t.m || 1).rollos; t.sku = c[0]?.sku || ''; t.rollo = r.el.espesor; t.pedir = textoRollos(c); if (r.el.tipo === 'melaminico') avisos.push(`Tapacanto ${nombreCanto(t)}: no hay de PVC con stock, es melamínico (menos resistente).`); }
    else if (t.color === g.material) t.sku = plancha?.tapacanto_sku || '';
    if (r.aviso) avisos.push(`Tapacanto ${nombreCanto(t)}: ${r.aviso}.`);
  }
  if (fuera.length) avisos.push(`Imperial acepta ${MAX_TAPACANTOS} tapacantos por pedido y este lleva ${orden.length}. Los cantos de ${fuera.map((t) => `${nombreCanto(t)} (${t.m.toFixed(1).replace('.', ',')} m)`).join(' y ')} van sin enchapar y marcados «[taller …]» en el nombre: se pegan en el taller.`);

  // piezas fuera de medida
  const quien = (p) => `${p.mueble} · ${p.nombre}`;
  const contar = (ps) => { const n = new Map(); for (const p of ps) { const k = quien(p).replace(/ \(.*$/, ''); n.set(k, (n.get(k) || 0) + 1); } return [...n].map(([k, v]) => (v > 1 ? `${k} (${v})` : k)).join('; '); };
  const grandes = g.noCaben || [];
  if (grandes.length) avisos.push(`No caben en la plancha (máximo ${PLANCHA.base - PLANCHA.refilado} × ${PLANCHA.altura - PLANCHA.refilado} mm): ${contar(grandes)}. Imperial rechaza el pedido mientras no se dividan.`);
  // Una pieza agrandada al mínimo se repasa por un lado: si sus 2 cantos de ese eje van enchapados, uno se corta al repasar
  const repegar = g.piezas.filter((p) => {
    const c = cantosDe.get(p), real = { ancho: Math.round(p.corte.ancho * 10), alto: Math.round(p.corte.alto * 10) };
    if (!c || !bajoMinimo(real)) return false;
    return (p.ancho > real.ancho + 1 && c[2] && c[3]) || (p.alto > real.alto + 1 && c[0] && c[1]); // 1 mm de más se deja
  });
  if (repegar.length) avisos.push(`Se piden al mínimo de ${MINIMO.largo} × ${MINIMO.ancho} mm y llevan tapacanto en los 2 lados opuestos: al repasarlas en el taller se pierde uno y hay que volver a pegarlo: ${contar(repegar)}.`);

  const filas = filasImperial(g, (p) => {
    const c = cantosDe.get(p); if (!c) return null;
    return { n: c.map((e) => (e ? numero.get(e.clave) || 0 : 0)), taller: [...new Set(c.filter((e) => e && !numero.has(e.clave)).map((e) => `${nombre(e.color)} ${textoMm(e.mm)}`))].join(' / ') };
  });
  return { sku, tapacanto: cantos[0]?.sku || '', filas, cantos, avisos };
}

// Texto para mostrar después de descargar: qué elegir en su ventana y qué revisar
export function textoPedido(r, nombre = (x) => x) {
  return [
    r.sku ? `Descargado (SKU ${r.sku}).` : 'Descargado sin SKU.',
    ...r.cantos.map((t) => `Tapacanto ${t.n}: ${nombre(t.color)} de ${mm(t.rollo || t.mm)}${t.sku ? ` (SKU ${t.sku})` : ''}, ${t.m.toFixed(1).replace('.', ',')} m${t.pedir ? `; rollos: ${t.pedir}` : ''}.`),
    ...(r.cantos.length ? ['Al cargar el Excel, Imperial pregunta los tapacantos: elígelos en ese orden.'] : []),
    ...r.avisos.map((a) => `⚠ ${a}`),
    'El stock de la web es referencial: se confirma al pagar en la tienda.',
  ];
}
