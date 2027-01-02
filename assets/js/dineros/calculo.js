// Cuentas de los dineros del estudio (dueño, 2027-01-02). Solo sumas y restas sobre los movimientos: sin precios, costos ni
// datos de clientes en el código. Cada movimiento dice de qué proyecto y de qué cuenta es la plata; el proyecto '' es «Mío».
// Pruebas: node pruebas/dineros.test.mjs
export const MIO = '';
const suma = (l, f) => l.reduce((s, x) => s + (+f(x) || 0), 0);

// A quién y en qué cuenta le suma o le resta un movimiento: [proyecto, cuenta, monto]
export function efectos(m) {
  const n = +m.monto || 0;
  if (m.anulado) return [];
  switch (m.tipo) {
    case 'abono': return [[m.proyecto, m.cuenta, n]];
    case 'gasto': return [[m.proyecto, m.cuenta, -n]];
    case 'pago_mio': return [[m.proyecto, m.cuenta, -n], [MIO, m.cuenta, n]]; // no sale del banco: cambia de dueño
    case 'aporte': return [[MIO, m.cuenta, -n], [m.proyecto, m.cuenta, n]];
    case 'traspaso': return [[m.proyecto, m.cuenta, -n], [m.proyecto, m.destino, n]];
    case 'ajuste': return [[MIO, m.cuenta, n]]; // lo que dice el banco manda; la diferencia es mía
    default: return [];
  }
}
// { porCuenta: { c1: { total, por: { proyecto: monto } } }, porProyecto: { id: { total, por: { c1: monto } } } }
export function saldos(movs) {
  const porCuenta = {}, porProyecto = {};
  const sumar = (o, k, sub, n) => { const x = (o[k] ||= { total: 0, por: {} }); x.total += n; x.por[sub] = (x.por[sub] || 0) + n; };
  for (const m of movs) for (const [p, c, n] of efectos(m)) { sumar(porCuenta, c, p, n); sumar(porProyecto, p, c, n); }
  return { porCuenta, porProyecto };
}
// Lista de compras con lo que ya se compró y lo que falta de cada cosa
export function compras(p, movs) {
  const lista = [...(p.presupuesto?.lista || []), ...(p.datos?.previstos || []).map((x) => ({ clave: `previsto-${x.id}`, grupo: 'Agregado a mano', nombre: x.nombre, unidad: 'un', cantidad: x.cantidad, costo: x.costo, previsto: x.id }))];
  const comprado = new Map();
  for (const m of movs) if (!m.anulado && m.tipo === 'gasto' && m.proyecto === p.id) for (const x of m.items || []) {
    const c = comprado.get(x.clave) || { cantidad: 0, nombre: x.nombre }; c.cantidad += +x.cantidad || 0; comprado.set(x.clave, c);
  }
  const claves = new Set(lista.map((x) => x.clave));
  const out = lista.map((x) => {
    const c = Math.round((comprado.get(x.clave)?.cantidad || 0) * 100) / 100, falta = Math.max(0, Math.round((x.cantidad - c) * 100) / 100);
    return { ...x, comprado: c, falta, costo_falta: x.cantidad > 0 ? Math.round(x.costo * falta / x.cantidad) : 0 };
  });
  // comprado que ya no está en la lista (el diseño cambió después): se muestra para no perderlo de vista
  for (const [clave, c] of comprado) if (!claves.has(clave)) out.push({ clave, grupo: 'Comprado y ya no está en la lista', nombre: c.nombre, unidad: '', cantidad: 0, costo: 0, comprado: c.cantidad, falta: 0, costo_falta: 0 });
  return out;
}
// Todo lo que se muestra de un proyecto
export function resumen(p, movs) {
  const mios = movs.filter((m) => m.proyecto === p.id && !m.anulado), de = (t) => mios.filter((m) => m.tipo === t);
  const pre = p.presupuesto || {}, d = p.datos || {};
  const total = +d.total || +p.aprobacion?.total || +pre.total || 0;
  const pct = p.aprobacion?.total > 0 ? p.aprobacion.anticipo / p.aprobacion.total : pre.total > 0 ? pre.anticipo / pre.total : .5;
  const anticipo = !d.total && p.aprobacion ? p.aprobacion.anticipo : Math.round(total * pct);
  const recibido = suma(de('abono'), (m) => m.monto), gastos = de('gasto'), gastado = suma(gastos, (m) => m.monto);
  const cat = (c) => suma(gastos.filter((m) => m.categoria === c), (m) => m.monto);
  const lista = compras(p, movs), vivo = !d.cerrado;
  const falta = (previsto, c) => (vivo ? Math.max(0, (+previsto || 0) - cat(c)) : 0);
  const por_comprar = vivo ? suma(lista, (x) => x.costo_falta) : 0;
  const luz = falta(pre.luz, 'luz'), al_instalar = falta(pre.cubiertas, 'cubierta') + falta(pre.despacho, 'despacho');
  const por_cobrar = Math.max(0, total - recibido), saldo = suma(mios.flatMap(efectos).filter(([x]) => x === p.id), ([, , n]) => n);
  // Se aparta lo que falta comprar y la luz; cubierta y despacho los paga el saldo del cliente, salvo lo que ese saldo no alcance
  const apartado = por_comprar + luz + Math.max(0, al_instalar - por_cobrar);
  return {
    total, anticipo, recibido, por_cobrar, gastado, por_comprar, luz, al_instalar, apartado, saldo, lista,
    libre: saldo - apartado,
    pagado_mio: suma(de('pago_mio'), (m) => m.monto) - suma(de('aporte'), (m) => m.monto),
    ganancia: total - gastado - por_comprar - luz - al_instalar,
    sin_marcar: suma(gastos.filter((m) => m.categoria === 'materiales' && !m.items?.length), (m) => m.monto),
    con_movimientos: mios.length > 0,
  };
}
// Avisos: plata de un proyecto usada en otro, plata de proyectos usada en lo propio y anticipos sin anotar
export function avisos(proyectos, cuentas, movs, clp) {
  const s = saldos(movs), out = [], nombre = Object.fromEntries(cuentas.map((c) => [c.id, c.nombre]));
  for (const c of cuentas) {
    const mio = s.porCuenta[c.id]?.por[MIO] || 0;
    if (mio < 0) out.push({ grave: true, texto: `En ${c.nombre} faltan ${clp(-mio)} que son de proyectos: se usaron en gastos tuyos.` });
  }
  for (const p of proyectos) {
    const x = s.porProyecto[p.id];
    for (const [c, n] of Object.entries(x?.por || {})) if (n < 0) {
      out.push(x.total >= 0 ? { proyecto: p.id, texto: `«${p.titulo}» gastó ${clp(-n)} de más en ${nombre[c] || c}, pero los tiene en la otra cuenta: basta con un traspaso.` }
        : { grave: true, proyecto: p.id, texto: `«${p.titulo}» está usando ${clp(-n)} de otros en ${nombre[c] || c}.` });
    }
    if (p.aprobacion && !p.datos?.cerrado && !movs.some((m) => !m.anulado && m.tipo === 'abono' && m.proyecto === p.id)) out.push({ proyecto: p.id, texto: `«${p.titulo}» está aprobado y no has anotado su anticipo de ${clp(resumen(p, movs).anticipo)}.` });
  }
  return out;
}
