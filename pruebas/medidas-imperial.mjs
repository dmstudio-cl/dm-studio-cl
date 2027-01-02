// Medidas de Imperial: plancha y tapacanto elegidos, descuento de corte y soporte delantero. Uso: node pruebas/medidas-imperial.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const aqui = new URL('../assets/js/editor/', import.meta.url), dir = mkdtempSync(join(tmpdir(), 'dm-')), css = join(dir, 'css3d'), ed = join(dir, 'editor');
for (const [d, u] of [[ed, aqui], [css, new URL('../css3d/', aqui)]]) { mkdirSync(d); for (const f of readdirSync(u)) if (f.endsWith('.js')) writeFileSync(join(d, f), readFileSync(new URL(f, u))); }
writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); // el sitio no tiene package.json: sin esto Node no lee los .js como módulos
globalThis.window = { MELAMINAS: [{ id: 'rojo', linea: 'Unicolor', nombre: 'Rojo' }], DM: { base: '' } };
const { despiece, bordesPieza } = await import(join(ed, 'despiece.js')), C = await import(join(ed, 'catalogo-imperial.js')), { nuevoModulo } = await import(join(ed, 'modelo.js')), { cantoGeneral } = await import(join(ed, 'herrajes.js'));

const rollo = (color, espesor_mm, sku, stock = 9) => ({ color, sku, ancho_mm: 22, espesor_mm, largo_m: 50, precio: 1000, stock, url: '' });
const cat = { tapacanto_de: { rojo: 'rojo', 'blanca-clasica': 'blanco' },
  melaminas: [{ codigo: 'rojo', espesor: 15, formato: '1830x2500', sku: '1', precio: 100, stock: 5, url: '' }, { codigo: 'rojo', espesor: 18, formato: '1520x2440', sku: '2', precio: 150, stock: 5, url: '' }, { codigo: 'blanca-clasica', espesor: 18, formato: '1830x2500', sku: '3', precio: 90, stock: 5, url: '' }],
  tapacantos: [rollo('rojo', .4, '10', 0), rollo('rojo', 1, '11'), rollo('rojo', 2, '12'), rollo('blanco', .45, '13')] };
const cfg = { planchas: [{ codigo: '*', precio: 50 }], tapacantos: [{ sku: '99', color: 'otro', ancho_mm: 22, espesor_mm: .45, largo_m: 50, precio: 1 }] };
const modelo = () => ({ frente: 'rojo', colores: {}, modulos: [{ ...nuevoModulo({ ancho: 80, alto: 85, profundidad: 60 }), id: 'm1' }] });
const puerta = (M) => despiece(M).piezas.find((p) => /^f\|0\|0$/.test(p.k));

let M = modelo(); const antes = puerta(M);
C.aplicarMedida(M, cat, cfg, { mat: 'rojo', plancha: null, canto: 2, ids: ['m1'] });
const despues = puerta(M);
assert.equal(antes.ancho, despues.ancho, 'la medida final no cambia');
assert.ok(Math.abs((despues.ancho - despues.corte.ancho) - .4) < 1e-6, 'con 2 mm el corte descuenta 4 mm entre los dos cantos');
assert.equal(C.cantoDePartida(cat, cfg, 'rojo'), 1, 'sin stock de 0,4 mm se parte con el de 1 mm');

M = { ...modelo(), canto_auto: true }; C.completarCantos(M, cat, cfg);
assert.equal(M.canto_de.rojo, 1, 'proyecto nuevo: cada color parte con un tapacanto con stock');

M = modelo(); C.aplicarMedida(M, cat, cfg, { mat: 'rojo', plancha: C.planchasDe(cat, cfg, 'rojo')[1], canto: 1, ids: ['m1'] });
assert.equal(M.modulos[0].tablero, 18); assert.equal(M.planchas_de['rojo|18'].sku, '2'); assert.equal(M.planchas_de['blanca-clasica|18'].sku, '3', 'el interior también pasa a una plancha de 18 mm');
const con = C.conCatalogo(cfg, cat, M); assert.ok(con.planchas.some((x) => x.codigo === 'rojo' && x.espesor === 18 && x.precio === 150));

// soporte delantero: se le pueden agregar cantos, pero nunca queda sin ninguno
M = modelo(); const m = M.modulos[0]; m.cantos = Object.fromEntries(['sup', 'inf', 'izq', 'der'].map((l) => [`soporte|canto:${l}`, 0]));
const sop = despiece(M).piezas.find((p) => p.k === 'soporte|frente'), bs = bordesPieza(m, sop, cantoGeneral(M));
assert.equal(bs.filter((b) => b.lleva).length, 1, 'el soporte conserva 1 canto');
m.cantos = { 'soporte|canto:sup': 1 };
assert.equal(bordesPieza(m, despiece(M).piezas.find((p) => p.k === 'soporte|frente'), cantoGeneral(M)).filter((b) => b.lleva).length, 2, 'y se le puede agregar otro');
console.log('OK: medidas de Imperial');
