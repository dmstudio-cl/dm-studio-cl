// Tapacanto por rollos de Imperial (dueño, 2026-12-03). Las mismas reglas que aplica el Worker al cotizar
// (dmstudio-worker/src/index.js, «Tapacanto por rollos»): si se cambia una, se cambia en las dos.
//   · cfg.tapacantos = [{ sku, color, ancho_mm, espesor_mm, largo_m, precio, sin_stock }] (Configuración de precios)
//   · cada melamina apunta a su color con planchas[].tapacanto_color
//   · los encolados no se usan nunca; el PVC va siempre primero y el melamínico solo si no hay PVC con stock (con aviso); se parte por 0,45 mm y, si no hay con stock, el espesor siguiente;
//     dentro del espesor, el ancho más cercano al espesor de la plancha (15 mm) y, si no queda, el siguiente
//   · se compran rollos enteros: la combinación más barata que alcance los metros
//   · la melamina cuyo tapacanto no existe o no tiene stock queda bloqueada para el cliente
const ESPESOR_BASE = .45;

export const hayRollos = (cfg) => (cfg?.tapacantos || []).length > 0;
const rollosDe = (cfg, color) => (cfg?.tapacantos || []).filter((r) => r.color === color && !r.encolado && +r.precio > 0 && +r.largo_m > 0);
export const colorTapacanto = (cfg, codigo) => (cfg?.planchas || []).find((x) => x.codigo === codigo && x.tapacanto_color)?.tapacanto_color || null;

// { ancho, espesor, tipo, rollos (con stock), avisos } o { motivo } si no se puede comprar
export function elegirTapacanto(cfg, color, espPlancha = 15) {
  const todos = rollosDe(cfg, color); if (!todos.length) return { motivo: 'su tapacanto no está en la lista de rollos' };
  const esp = Math.max(1, +espPlancha || 15);
  // El PVC va siempre primero (más resistente a golpes, humedad y desgaste); el melamínico solo si no hay PVC con stock, y se avisa
  for (const tipo of ['pvc', 'melaminico']) {
    const vars = {};
    for (const r of todos.filter((x) => (x.tipo === 'melaminico' ? 'melaminico' : 'pvc') === tipo)) { const v = (vars[`${r.ancho_mm}|${r.espesor_mm}`] ||= { ancho: +r.ancho_mm, espesor: +r.espesor_mm, stock: [] }); if (!r.sin_stock) v.stock.push(r); }
    const lista = Object.values(vars); if (!lista.length) continue;
    const cerca = (vs) => vs.slice().sort((a, b) => Math.abs(a.ancho - esp) - Math.abs(b.ancho - esp) || a.ancho - b.ancho)[0];
    const espesores = [...new Set(lista.map((v) => v.espesor))].sort((a, b) => Math.abs(a - ESPESOR_BASE) - Math.abs(b - ESPESOR_BASE) || b - a);
    const ideal = cerca(lista.filter((v) => v.espesor === espesores[0]));
    for (const e of espesores) {
      const v = cerca(lista.filter((x) => x.espesor === e && x.stock.length));
      if (!v) continue;
      const avisos = [];
      if (tipo === 'melaminico') avisos.push('no hay tapacanto de PVC con stock: usa tapacanto melamínico (menos resistente a golpes, humedad y desgaste)');
      if (v.espesor !== ESPESOR_BASE) avisos.push(`usa tapacanto de ${num(v.espesor)} mm: no hay de ${num(ESPESOR_BASE)} mm con stock`);
      if (v.ancho !== ideal.ancho || (v.espesor !== ideal.espesor && v.ancho !== cerca(lista.filter((x) => x.espesor === v.espesor)).ancho)) avisos.push(`usa tapacanto de ${v.ancho} mm de ancho: el más cercano a la plancha (${ideal.ancho} mm) no está disponible`);
      return { ancho: v.ancho, espesor: v.espesor, tipo, rollos: v.stock, avisos };
    }
  }
  return { motivo: 'su tapacanto no tiene stock en Imperial' };
}
const num = (n) => String(n).replace('.', ',');

// Combinación más barata de rollos que alcance los metros: { costo, rollos: [{ sku, largo_m, precio, n }] }
export function comprarRollos(rollos, metros) {
  const U = Math.max(1, Math.ceil(metros / 25 - 1e-9)), dp = [{ c: 0, n: 0 }];
  for (let u = 1; u <= U; u++) for (const r of rollos) {
    const prev = Math.max(0, u - Math.max(1, Math.floor(r.largo_m / 25))), b = dp[prev]; if (!b) continue;
    const c = b.c + r.precio, n = b.n + 1;
    if (!dp[u] || c < dp[u].c || (c === dp[u].c && n < dp[u].n)) dp[u] = { c, n, prev, r };
  }
  const cuenta = new Map(); let u = U;
  while (u > 0) { const d = dp[u], a = cuenta.get(d.r.sku) || { sku: d.r.sku, largo_m: +d.r.largo_m, precio: +d.r.precio, n: 0 }; a.n++; cuenta.set(d.r.sku, a); u = d.prev; }
  return { costo: dp[U].c, rollos: [...cuenta.values()].sort((a, b) => b.largo_m - a.largo_m) };
}
export const textoRollos = (rollos) => rollos.map((r) => `${r.n} × ${r.largo_m} m (SKU ${r.sku})`).join(' + ');

// ¿Puede venderse esta melamina? null = la regla no aplica (aún no hay rollos cargados)
export function estadoTapacanto(cfg, codigo) {
  if (!hayRollos(cfg)) return null;
  const color = colorTapacanto(cfg, codigo);
  if (!color) return { ok: false, motivo: 'no tiene un tapacanto asignado (Configuración de precios → color de tapacanto)' };
  const r = elegirTapacanto(cfg, color, 15);
  return r.motivo ? { ok: false, motivo: r.motivo, color } : { ok: true, color, ...r };
}
