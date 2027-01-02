// Prueba de las reglas del optimizador de Imperial: node pruebas/imperial.mjs (sin internet ni datos de clientes)
import assert from 'node:assert/strict';
globalThis.window = globalThis.window || { DM: { base: '' }, addEventListener() {}, MELAMINAS: [{ id: 'madera-prueba', linea: 'Maderas' }, { id: 'lisa-prueba', linea: 'Unicolor' }, { id: 'blanca-clasica', linea: 'Unicolor' }] };
const { nuevoModulo } = await import('../assets/js/editor/modelo.js');
const { despiece } = await import('../assets/js/editor/despiece.js');
const { optimizarDespiece } = await import('../assets/js/editor/optimizador.js');
const { filasImperial, MINIMO } = await import('../assets/js/editor/imperial.js');
const { prepararPedido, textoPedido } = await import('../assets/js/editor/pedido-imperial.js');

const rollo = (sku, color, espesor_mm, ancho_mm = 22) => ({ sku, color, espesor_mm, ancho_mm, largo_m: 50, precio: 1000 });
const plancha = (codigo, n, espesor = '15') => ({ codigo, espesor, formato: '1830x2500', url_imperial: `https://www.imperial.cl/x/product/${n}`, tapacanto_color: codigo });
const CFG = { planchas: [plancha('madera-prueba', 111), plancha('blanca-clasica', 222), plancha('lisa-prueba', 333)],
  tapacantos: [rollo('M1', 'madera-prueba', 1), rollo('M45', 'madera-prueba', .45), rollo('B19', 'blanca-clasica', .45, 19), rollo('B22', 'blanca-clasica', .45), rollo('L1', 'lisa-prueba', 1)] };
const armar = (campos = {}, frentes = [{ tipo: 'puerta', alto: 75, bisagra: 'izquierda' }]) => {
  const m = { ...nuevoModulo({ ancho: 45, profundidad: 58 }), cubierta: true, columnas: [{ ancho: 45, frentes }], ...campos };
  return { nombre: 'Prueba', frente: 'madera-prueba', union_cubierta: '90', espacio: { puntos: [], muros: [] }, colores: {}, objetos: [], modulos: [m] };
};
const pedir = (modelo, material, cfg = CFG) => {
  const g = optimizarDespiece(despiece(modelo), { frente: modelo.frente }).find((x) => x.material === material);
  return { g, r: prepararPedido(g, { modelo, cfg }) };
};
const cantosDe = (f) => [f.g, f.i, f.k, f.m];
const casos = {
  'medidas en mm enteros, base = lado largo, sobre el mínimo y dentro de la plancha'() {
    for (const mat of ['madera-prueba', 'blanca-clasica']) for (const f of pedir(armar(), mat).r.filas) {
      assert(Number.isInteger(f.base) && Number.isInteger(f.altura) && f.base >= f.altura, f.nombre);
      assert(f.base >= MINIMO.largo && f.altura >= MINIMO.ancho && f.base <= 2490 && f.altura <= 1820, f.nombre);
    }
  },
  'la puerta se pide descontando el tapacanto de sus 4 cantos'() {
    const m = armar(), p = despiece(m).piezas.find((x) => /puerta/i.test(x.nombre)), f = pedir(m, 'madera-prueba').r.filas.find((x) => /puerta/i.test(x.nombre));
    assert.deepEqual([f.base, f.altura], [Math.round(p.alto * 10) - 2, Math.round(p.ancho * 10) - 2]);
    assert.deepEqual(cantosDe(f), [1, 1, 1, 1]);
  },
  'un solo tapacanto da las mismas filas que antes (salvo qué lado lleva un canto suelto)'() {
    const { g, r } = pedir(armar(), 'blanca-clasica'), norma = (fs) => fs.map((f) => [f.base, f.altura, f.nombre, f.veta, f.g + f.i, f.k + f.m, f.cantidad].join('|')).sort();
    assert.equal(r.cantos.length, 1); assert.deepEqual(norma(r.filas), norma(filasImperial(g)));
  },
  'el segundo tapacanto va con 2 en su lado, sin marca en el nombre'() {
    const { r } = pedir(armar({ materiales: { 'f|0|0|canto:sup': 'lisa-prueba' } }), 'madera-prueba'), f = r.filas.find((x) => /puerta/i.test(x.nombre));
    assert.deepEqual(r.cantos.map((t) => [t.n, t.color, t.sku]), [[1, 'madera-prueba', 'M1'], [2, 'lisa-prueba', 'L1']]);
    assert.deepEqual(cantosDe(f), [1, 1, 2, 1]); assert(!/\[/.test(f.nombre));
  },
  'el tercero no se pide: queda sin enchapar, marcado y avisado'() {
    const { r } = pedir(armar({ materiales: { 'f|0|0|canto:izq': 'lisa-prueba', 'f|0|0|canto:sup': 'blanca-clasica' } }), 'madera-prueba'), f = r.filas.find((x) => /puerta/i.test(x.nombre));
    assert.equal(r.cantos.length, 2); assert.equal(cantosDe(f).filter((v) => v === 0).length, 1);
    assert.match(f.nombre, /\[taller /); assert(r.avisos.some((a) => /acepta 2 tapacantos/.test(a)));
  },
  'avisa si el rollo no es del espesor que descuenta el corte'() {
    const cfg = { ...CFG, tapacantos: CFG.tapacantos.filter((t) => t.sku !== 'M1') }, { r } = pedir(armar(), 'madera-prueba', cfg);
    assert.equal(r.cantos[0].sku, 'M45'); assert(r.avisos.some((a) => /descuenta 1 mm.*0,45 mm.*0,55 mm más chica/.test(a)));
  },
  'en 18 mm no usa el SKU de 15 ni un rollo de 19 mm de ancho'() {
    const { r } = pedir(armar({ tablero: 18 }), 'blanca-clasica');
    assert.equal(r.sku, ''); assert(r.avisos.some((a) => /cargada en 15 mm y el pedido es de 18 mm/.test(a)));
    assert.equal(r.cantos[0].sku, 'B22');
  },
  'avisa las piezas que no caben en la plancha'() {
    const g = { material: 'madera-prueba', espesor: 15, piezas: [], noCaben: [{ mueble: 'Torre', nombre: 'Costado' }] };
    assert(prepararPedido(g, { modelo: armar(), cfg: CFG }).avisos.some((a) => /2490 × 1820 mm\): Torre · Costado/.test(a)));
  },
  'funciona sin Configuración de precios'() { const { r } = pedir(armar(), 'madera-prueba', null); assert(r.filas.length && textoPedido(r).length); },
};
let fallas = 0;
for (const [n, f] of Object.entries(casos)) { try { f(); console.log(`OK  ${n}`); } catch (e) { fallas++; console.error(`MAL ${n}\n    ${e.message}`); } }
process.exit(fallas ? 1 : 0);
