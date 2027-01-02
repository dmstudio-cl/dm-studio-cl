// Reglas del catálogo: node pruebas/catalogo.mjs
import assert from 'node:assert/strict';
import { ajustarMedida, eleccionInicial, resolverCombinacion, cotizarProducto, actualizarLineas } from '../assets/js/catalogo.js';

const p = {
  id: 'mesa', titulo: 'Mesa', url: '/mesa/', imagen: 'm.webp', precio: 100000, disponible: true, stock: 2, plazo: 5, plazo_personalizado: 15, link_mercadopago: 'https://mpago.la/x',
  opciones: [
    { nombre: 'Madera', valores: [{ nombre: 'Roble', recargo: 0 }, { nombre: 'Nogal', recargo: 20000 }] },
    { nombre: 'Terminación', valores: [{ nombre: 'Natural', recargo: 0 }, { nombre: 'Teñido', recargo: 5000 }] },
  ],
  medidas: [{ nombre: 'Largo', partida: 100, min: 80, max: 153, paso: 5, recargo_cm: 1000 }],
  no_combina: [{ a: 'Nogal', b: 'Teñido' }],
};
const e0 = eleccionInicial(p);
const q = (x) => cotizarProducto(p, { ...e0, ...x });

// Estándar: precio base, en stock y con pago directo
assert.deepEqual([q().precio, q().plazo, q().enStock, q().pago], [100000, 5, true, 'https://mpago.la/x']);
// Cualquier cambio: sin pago directo, por encargo y plazo mayor, aunque no tenga recargo
assert.deepEqual([q({ Largo: 90 }).precio, q({ Largo: 90 }).pago, q({ Largo: 90 }).enStock, q({ Largo: 90 }).plazo], [100000, '', false, 15]);
assert.equal(q({ Madera: 'Nogal', Largo: 110 }).precio, 130000);
// Medidas: rango, paso y texto inválido
const m = p.medidas[0];
assert.deepEqual([10, 999, 102, 103, 'x', '', '110 cm'].map((v) => ajustarMedida(m, v)), [80, 150, 100, 105, 100, 100, 110]);
assert.equal(q({ Largo: 200 }).valida, false);
// Combinaciones prohibidas
assert.equal(q({ Madera: 'Nogal', Terminación: 'Teñido' }).valida, false);
const r = resolverCombinacion(p, { ...e0, Terminación: 'Teñido', Madera: 'Nogal' }, 'Madera');
assert.deepEqual([r.eleccion.Madera, r.eleccion.Terminación, r.cambios.length], ['Nogal', 'Natural', 1]);
// Sin precio = a cotizar, aunque haya recargos
assert.equal(cotizarProducto({ ...p, precio: 0 }, { ...e0, Madera: 'Nogal' }).precio, 0);
// Stock 0 = por encargo; sin cantidad manda «En stock»
assert.equal(cotizarProducto({ ...p, stock: 0 }, e0).enStock, false);
assert.equal(cotizarProducto({ ...p, stock: null }, e0).enStock, true);
// Producto sin opciones ni medidas (como llega de Jekyll: null)
assert.equal(cotizarProducto({ precio: 5000, opciones: null, medidas: null, no_combina: null, link_mercadopago: 'l' }, {}).pago, 'l');

// Carrito: precio viejo, producto retirado, opción retirada y más unidades que las listas
const linea = (x) => ({ id: 'mesa', title: 'Mesa', qty: 1, price: 100000, options: q().textos, ...x });
assert.deepEqual(actualizarLineas([linea()], [p]).avisos, []);
const viejo = actualizarLineas([linea({ price: 1, options: q({ Largo: 110 }).textos })], [p]);
assert.equal(viejo.items[0].price, 110000); assert.equal(viejo.avisos.length, 1);
assert.equal(actualizarLineas([linea({ id: 'otra' })], [p]).items.length, 0);
assert.equal(actualizarLineas([linea({ options: { ...q().textos, Madera: 'Pino' } })], [p]).items.length, 0);
assert.match(actualizarLineas([linea({ qty: 3 })], [p]).avisos[0], /quedan 2 unidades/);
console.log('Catálogo: todo bien');
