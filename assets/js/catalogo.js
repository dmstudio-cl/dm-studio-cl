// Reglas del catálogo: una sola función decide precio, plazo y pago directo de un producto.
// La usan la ficha y el carrito. Sin DOM: se prueba con `node pruebas/catalogo.mjs`.
//
// Elección = { [nombre de la opción]: nombre del valor, [nombre de la medida]: número en cm }

const lista = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const cm = (n) => `${String(Math.round(n * 10) / 10).replace('.', ',')} cm`;
// «104 cm» (como queda en el carrito) o 104 → 104
const aNumero = (v) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')));

export const opcionesDe = (p) => lista(p.opciones).filter((o) => o?.nombre && lista(o.valores).length);

// Una medida sin rango válido no se ofrece: mejor fija que mal cobrada.
export const medidasDe = (p) => lista(p.medidas).filter((m) =>
  m?.nombre && num(m.min) > 0 && num(m.max) > num(m.min) && num(m.partida) >= num(m.min) && num(m.partida) <= num(m.max));

/** Acerca un valor al rango y al paso de la medida (los pasos se cuentan desde la medida de partida). */
export function ajustarMedida(m, valor) {
  const v = aNumero(valor);
  if (!Number.isFinite(v)) return num(m.partida);
  const paso = num(m.paso) > 0 ? num(m.paso) : 1;
  const min = num(m.min), max = num(m.max), base = num(m.partida);
  let n = Math.round((Math.min(max, Math.max(min, v)) - base) / paso);
  if (base + n * paso > max + 1e-6) n -= 1;
  if (base + n * paso < min - 1e-6) n += 1;
  return Math.round((base + n * paso) * 10) / 10;
}

/** Lo estándar: el primer valor de cada opción y las medidas de partida. */
export function eleccionInicial(p) {
  const e = {};
  opcionesDe(p).forEach((o) => { e[o.nombre] = o.valores[0].nombre; });
  medidasDe(p).forEach((m) => { e[m.nombre] = num(m.partida); });
  return e;
}

/** ¿El par de valores está prohibido? */
const prohibido = (p, a, b) => lista(p.no_combina).some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));

/** Valor ya elegido (de otra opción) con el que choca `valor`, o null. */
export function chocaCon(p, eleccion, opcion, valor) {
  const otra = opcionesDe(p).find((o) => o.nombre !== opcion && prohibido(p, valor, eleccion[o.nombre]));
  return otra ? { opcion: otra.nombre, valor: eleccion[otra.nombre] } : null;
}

/** Tras elegir `opcion`, mueve las demás que no se combinan a su primer valor permitido. */
export function resolverCombinacion(p, eleccion, opcion) {
  const e = { ...eleccion }, cambios = [];
  opcionesDe(p).forEach((o) => {
    if (o.nombre === opcion || !chocaCon(p, e, o.nombre, e[o.nombre])) return;
    const v = o.valores.find((x) => !chocaCon(p, e, o.nombre, x.nombre));
    if (!v) return;
    cambios.push({ opcion: o.nombre, antes: e[o.nombre], ahora: v.nombre });
    e[o.nombre] = v.nombre;
  });
  return { eleccion: e, cambios };
}

/**
 * Precio y condiciones de una elección.
 * - Una medida más grande suma `recargo_cm` por cm; una más chica no descuenta.
 * - Estándar = nada cambiado. Solo lo estándar tiene pago directo: el link cobra un monto fijo y no dice qué se eligió.
 * @returns {{ valida, motivo, precio, estandar, enStock, plazo, textos, pago }}
 */
export function cotizarProducto(p, eleccion = {}) {
  let extra = 0, estandar = true, motivo = '';
  const textos = {};
  const conocidas = new Set();
  opcionesDe(p).forEach((o) => {
    conocidas.add(o.nombre);
    const i = o.valores.findIndex((v) => v.nombre === eleccion[o.nombre]);
    if (i < 0) { motivo ||= `Falta elegir ${o.nombre}`; return; }
    extra += num(o.valores[i].recargo);
    if (i) estandar = false;
    textos[o.nombre] = o.valores[i].nombre;
    const c = chocaCon(p, eleccion, o.nombre, o.valores[i].nombre);
    if (c) motivo ||= `${o.valores[i].nombre} no se combina con ${c.valor}`;
  });
  medidasDe(p).forEach((m) => {
    conocidas.add(m.nombre);
    const v = aNumero(eleccion[m.nombre]);
    if (!Number.isFinite(v) || Math.abs(ajustarMedida(m, v) - v) > 1e-6) { motivo ||= `${m.nombre} fuera de medida`; return; }
    extra += Math.max(0, v - num(m.partida)) * num(m.recargo_cm);
    if (v !== num(m.partida)) estandar = false;
    textos[m.nombre] = cm(v);
  });
  if (Object.keys(eleccion).some((k) => !conocidas.has(k))) motivo ||= 'Una opción ya no existe';

  const base = num(p.precio);
  const precio = base > 0 ? Math.round(base + extra) : 0; // 0 = a cotizar
  const plazo = (!estandar && num(p.plazo_personalizado)) || num(p.plazo);
  return {
    valida: !motivo, motivo, precio, estandar, plazo, textos,
    enStock: estandar && hayStock(p),
    pago: !motivo && estandar && precio > 0 && precio === base ? (p.link_mercadopago || '') : '',
  };
}

/** En stock, salvo que la cantidad cargada sea 0. Sin cantidad, manda «En stock». */
export const hayStock = (p) => !!p.disponible && !(p.stock !== null && p.stock !== undefined && p.stock !== '' && num(p.stock) <= 0);

/** Unidades listas, o null si no se cargó la cantidad. */
export const unidades = (p) => (hayStock(p) && num(p.stock) > 0 ? num(p.stock) : null);

/**
 * Vuelve a calcular las líneas guardadas en el navegador con el catálogo de hoy.
 * Lo que ya no existe o ya no se puede armar sale, con su aviso.
 */
export function actualizarLineas(lineas, catalogo) {
  const avisos = [], items = [];
  lineas.forEach((it) => {
    const p = catalogo.find((x) => x.id === it.id);
    const q = p && cotizarProducto(p, it.options || {});
    if (!q || !q.valida) {
      avisos.push(p ? `«${it.title}» cambió sus opciones: vuelve a elegirlo en su ficha.` : `«${it.title}» ya no está en el catálogo.`);
      return;
    }
    if (q.precio !== (it.price || 0)) avisos.push(`El precio de «${it.title}» se actualizó.`);
    items.push({ ...it, title: p.titulo, price: q.precio, img: p.imagen, url: p.url, mp: q.pago });
  });
  // Cuántas unidades estándar hay listas de cada producto
  catalogo.forEach((p) => {
    const n = unidades(p);
    if (n === null) return;
    const pedidas = items.filter((it) => it.id === p.id && cotizarProducto(p, it.options || {}).estandar).reduce((a, it) => a + it.qty, 0);
    if (pedidas > n) avisos.push(`De «${p.titulo}» ${n === 1 ? 'queda 1 unidad lista' : `quedan ${n} unidades listas`}: el resto se fabrica por encargo.`);
  });
  return { items, avisos };
}
