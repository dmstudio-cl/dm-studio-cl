// Cuentas de /admin/dineros/. Ejecutar: node pruebas/dineros.test.mjs
import assert from 'node:assert/strict';
import { saldos, resumen, compras, avisos } from '../assets/js/dineros/calculo.js';
let n = 0;
const mov = (tipo, proyecto, cuenta, monto, mas = {}) => ({ id: `m${++n}`, tipo, proyecto, cuenta, monto, ...mas });
const clp = (v) => `$${v}`;

// Ejemplo de 4 basales con granito (precios del 2026-11-25): anticipo − compras = lo que queda para vivir
const p = { id: 'a', titulo: 'A', aprobacion: { total: 1473442, anticipo: 736721 }, datos: {}, presupuesto: { total: 1473442, anticipo: 736721, luz: 60400, cubiertas: 400000, despacho: 40772,
  lista: [{ clave: 'plancha', nombre: 'Plancha', cantidad: 4, costo: 200000 }, { clave: 'bisagra', nombre: 'Bisagra', cantidad: 10, costo: 100000 }] } };
let m = [mov('abono', 'a', 'c1', 736721)];
let r = resumen(p, m);
assert.equal(r.libre, 376321); assert.equal(r.al_instalar, 440772); assert.equal(r.por_cobrar, 736721);
const ganancia = r.ganancia;

// Comprar la mitad de las planchas al precio estimado no cambia lo libre ni la ganancia; más caro, baja en la diferencia
m.push(mov('gasto', 'a', 'c1', 100000, { categoria: 'materiales', items: [{ clave: 'plancha', nombre: 'Plancha', cantidad: 2 }] }));
r = resumen(p, m); assert.equal(r.libre, 376321); assert.equal(r.ganancia, ganancia); assert.equal(r.por_comprar, 200000);
assert.equal(compras(p, m)[0].falta, 2);
m.push(mov('gasto', 'a', 'c1', 130000, { categoria: 'materiales', items: [{ clave: 'plancha', nombre: 'Plancha', cantidad: 2 }] }));
r = resumen(p, m); assert.equal(r.libre, 346321); assert.equal(r.ganancia, ganancia - 30000);

// Pagarse no cambia el banco, sí de quién es la plata; no es un gasto del proyecto
const antes = saldos(m).porCuenta.c1.total;
m.push(mov('pago_mio', 'a', 'c1', 300000));
assert.equal(saldos(m).porCuenta.c1.total, antes); assert.equal(saldos(m).porCuenta.c1.por[''], 300000);
r = resumen(p, m); assert.equal(r.libre, 46321); assert.equal(r.pagado_mio, 300000); assert.equal(r.ganancia, ganancia - 30000);

// Otro proyecto que gasta sin anticipo usa plata ajena; el traspaso entre cuentas no cambia su total
const b = { id: 'b', titulo: 'B', datos: {} };
m.push(mov('gasto', 'b', 'c1', 50000, { categoria: 'otros' }));
assert.ok(avisos([p, b], [{ id: 'c1', nombre: 'Uno' }], m, clp).some((x) => x.grave && x.proyecto === 'b'));
const tp = saldos(m).porProyecto.a.total; m.push(mov('traspaso', 'a', 'c1', 10000, { destino: 'c2' }));
assert.equal(saldos(m).porProyecto.a.total, tp); assert.equal(saldos(m).porCuenta.c2.total, 10000);

// Gastos propios que superan lo mío: aviso. La suma por dueño siempre es el total de la cuenta
m.push(mov('ajuste', '', 'c1', -350000));
assert.ok(avisos([p, b], [{ id: 'c1', nombre: 'Uno' }], m, clp).some((x) => x.grave && !x.proyecto));
for (const c of Object.values(saldos(m).porCuenta)) assert.equal(Object.values(c.por).reduce((s, v) => s + v, 0), c.total);

// Anulado no cuenta; cerrado deja de apartar; lo comprado que salió de la lista se sigue viendo
m.push(mov('abono', 'a', 'c1', 999999, { anulado: 1 })); assert.equal(resumen(p, m).recibido, 736721);
assert.equal(resumen({ ...p, datos: { cerrado: true } }, m).apartado, 0);
assert.ok(compras({ ...p, presupuesto: { lista: [] } }, m).some((x) => x.clave === 'plancha' && x.comprado === 4));
// Con todo cobrado, la cubierta y el despacho sí se apartan
assert.equal(resumen(p, [mov('abono', 'a', 'c1', 1473442)]).libre, ganancia);
console.log('OK: dineros');
