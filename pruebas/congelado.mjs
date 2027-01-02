// Prueba fija: piezas que no caben en la plancha y propuesta aprobada congelada.   node pruebas/congelado.mjs
import assert from 'node:assert/strict';
globalThis.window ||= { DM: { base: '' }, MELAMINAS: [], addEventListener() {} };
const { nuevoModulo } = await import('../assets/js/editor/modelo.js');
const { despiece } = await import('../assets/js/editor/despiece.js');
const { optimizarDespiece, piezasQueNoCaben } = await import('../assets/js/editor/optimizador.js');
const { piezasGrandes } = await import('../assets/js/editor/proyecto.js');
const { estaCongelado, reabrir, recongelar } = await import('../assets/js/editor/congelado.js');

const modelo = (ancho, o = {}) => ({ nombre: 'Prueba', frente: 'x', colores: {}, objetos: [], espacio: null, modulos: [{ ...nuevoModulo({ x: 0, ancho, alto: 88 }), id: 'm1', columnas: [{ ancho, frentes: [{ tipo: 'abierto', alto: 78 }] }], ...o }] });
for (const ancho of [60, 249, 249.5, 260, 300]) { // dice lo mismo que el acomodo de planchas
  const d = despiece(modelo(ancho)), nombres = (l) => l.map((p) => p.nombre).sort();
  assert.deepEqual(nombres(piezasQueNoCaben(d.piezas)), nombres(optimizarDespiece(d).flatMap((g) => g.noCaben)), `${ancho} cm`);
}
assert.equal(piezasGrandes(modelo(120)).length, 0);
const g = piezasGrandes(modelo(300)); assert.ok(g.length > 0); assert.equal(g[0].m, 'm1'); assert.ok(g.every((p) => p.largo > 2490));

const p = { estado: 'propuesta', version: 2 }, ap = { version: 2, estado: 'propuesta' };
assert.equal(estaCongelado(p, null), false); assert.equal(estaCongelado(p, ap), true);
assert.equal(estaCongelado(p, { version: 2 }), true, 'aprobación anterior, sin estado guardado');
assert.equal(estaCongelado({ ...p, estado: 'cambios' }, ap), false, 'estado cambiado en «Proyectos de clientes»');
assert.equal(estaCongelado({ ...p, estado: 'cambios' }, { ...ap, estado: 'cambios' }), true, 'aprobada estando en cambios');
assert.equal(estaCongelado(reabrir({ ...p, estado: 'cambios' }), { ...ap, estado: 'cambios' }), false, 'reabierta con el botón');
assert.equal(estaCongelado({ ...reabrir(p), version: 3 }, { version: 3, estado: 'cambios' }), true, 'la versión siguiente se congela igual');
for (const estado of ['aprobado', 'fabricacion', 'entregado']) assert.equal(estaCongelado({ ...p, estado }, null), true);
assert.equal(estaCongelado(reabrir({ ...p, estado: 'fabricacion' }), ap), false); assert.equal(estaCongelado(recongelar(reabrir(p)), ap), true);
console.log('OK: piezas grandes y propuesta congelada');
