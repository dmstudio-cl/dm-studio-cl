// Prueba de los módulos predefinidos: que cada uno, con sus modificaciones y en su medida mínima, de partida y máxima,
// sume exacto, respete lo que «no cambia», dé una lista de piezas y quede ubicado sin toparse con nada.
//   node pruebas/modulos.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
globalThis.window = globalThis.window || { DM: { base: '' }, MELAMINAS: [{ id: 'blanca-clasica', linea: 'Unicolor' }], addEventListener() {} };
const P = await import('../assets/js/editor/predefinidos.js');
const { despiece } = await import('../assets/js/editor/despiece.js');
const { filasDeSet } = await import('../assets/js/editor/sets.js');
const { revisarSolucion } = await import('../assets/js/editor/soluciones.js');
const { MAX_HOJA } = await import('../assets/js/editor/modelo.js');
const base = JSON.parse(readFileSync(new URL('../_data/modulos.json', import.meta.url), 'utf8'));
const suma = (l, k) => l.reduce((s, x) => s + +x[k], 0), cerca = (a, b, t, e = .06) => assert.ok(Math.abs(a - b) < e, `${t}: ${a} ≠ ${b}`);
const espacio = (vanos = []) => ({ alto: 240, cerrado: true, puntos: [{ x: 0, z: 0 }, { x: 320, z: 0 }, { x: 320, z: 260 }, { x: 0, z: 260 }], muros: [{ vanos }, {}, {}, {}] });
const modelo = (modulos = [], vanos) => ({ frente: 'blanca-clasica', colores: {}, objetos: [], modulos, espacio: espacio(vanos) });
let n = 0;

assert.equal(new Set(base.modulos.map((p) => p.id)).size, base.modulos.length, 'id repetido');
for (const p of base.modulos) {
  assert.equal(P.problemaDe(p), null, p.nombre);
  for (const a of p.anchos || []) assert.ok(a >= p.medidas.ancho.min && a <= p.medidas.ancho.max, `${p.nombre}: ancho rápido ${a}`);
  for (const v of [null, ...(p.variantes || [])]) for (const cual of ['de', 'min', 'max']) {
    const med = Object.fromEntries(['ancho', 'alto', 'fondo'].map((k) => [k, p.medidas[k][cual]]));
    if (v?.medidas?.ancho && cual !== 'max') med.ancho = v.medidas.ancho;
    const m = P.armarModulo(p, med, v), t = `${p.nombre} · ${v?.nombre || 'de partida'} · ${cual}`; n++;
    cerca(suma(m.columnas, 'ancho'), m.ancho, `${t}: ancho`);
    m.columnas.forEach((c, i) => {
      cerca(suma(c.frentes, 'alto'), m.alto - m.zocalo, `${t}: alto`);
      c.frentes.forEach((f, j) => {
        assert.ok(f.alto >= 10, `${t}: fila de ${f.alto} cm`);
        const r = (v?.columnas || p.columnas)[i].frentes[j]; if (r.fijo) assert.equal(f.alto, r.alto, `${t}: cambió una fila fija`);
        if (f.tipo === 'puerta_doble') assert.ok(c.ancho / f.hojas <= MAX_HOJA + .35, `${t}: hoja de ${c.ancho / f.hojas}`);
      });
    });
    assert.ok(despiece(modelo([m])).piezas.length > 4, `${t}: sin piezas`);
  }
  const { m } = P.ubicarPredefinido(p, modelo()); assert.deepEqual(P.avisosPredef(m, p, modelo([m])), [], p.nombre);
}

// Una cocina entera, de a uno: ninguno queda encima de otro, del muro de al lado ni de la ventana
const pre = (id) => base.modulos.find((p) => p.id === id), M = modelo([], [{ id: 'v', tipo: 'ventana', desde: 100, ancho: 120, alto: 110, antepecho: 100 }]);
for (const id of ['torre-despensa', 'lavaplatos', 'cajonera', 'basal-2-puertas', 'torre-horno', 'aereo-2-puertas', 'aereo-campana', 'aereo-refrigerador']) M.modulos.push(P.ubicarPredefinido(pre(id), M).m);
for (const m of M.modulos) assert.deepEqual(P.avisosPredef(m, pre(m.predef), M), [], m.nombre);
const tope = new Set(M.modulos.filter((m) => m.tipo === 'aereo').map((m) => Math.round((m.elevacion + m.alto) * 10))); assert.equal(tope.size, 1, 'aéreos sin alinear');
// Un hueco más angosto que la medida de partida: usa el hueco
const angosto = { ...modelo(), espacio: { alto: 240, puntos: [{ x: 0, z: 0 }, { x: 70, z: 0 }], muros: [{}] } };
assert.equal(P.ubicarPredefinido(pre('basal-2-puertas'), angosto).m.ancho, 70);

// «No cambia»: la fija se mantiene y el resto toma la diferencia; sin fijas (todos los muebles de antes) no interviene
assert.deepEqual(P.repartirFijas([{ ancho: 30, fijo: true }, { ancho: 60 }, { ancho: 30 }], 'ancho', 150), [30, 80, 40]);
assert.equal(P.repartirFijas([{ ancho: 30 }, { ancho: 60 }], 'ancho', 150), null);
assert.equal(P.repartirFijas([{ ancho: 30, fijo: true }, { ancho: 60 }], 'ancho', 32), null);

// Guardar un mueble y volver a usarlo da las mismas piezas; una modificación conserva lugar y colores generales
const orig = P.armarModulo(pre('vanitorio')), propio = P.desdeModulo(orig, { id: 'mio-x', nombre: orig.nombre, medidas: pre('vanitorio').medidas });
const medidas = (m) => despiece(modelo([m])).piezas.map((x) => [x.nombre, x.corte]);
assert.deepEqual(medidas(P.armarModulo(propio)), medidas(orig));
const l = P.armarModulo(pre('lavaplatos')); Object.assign(l, { x: 50, materiales: { 'cuerpo|izq': 'a', 'f|0|0': 'b' } });
P.aplicarVariante(l, pre('lavaplatos'), pre('lavaplatos').variantes[0]);
assert.deepEqual([l.x, l.ancho, l.columnas[0].ancho, l.materiales, l.artefactos.length, l.artefactos[0].desde], [50, 120, 80, { 'cuerpo|izq': 'a' }, 1, 0]);
// Bajo la cuba se pregunta antes de poner cajones; en la cajonera de al lado, no
const cajones = { id: 'x', nombre: 'x', filas: [{ tipo: 'cajon' }, { tipo: 'cajon' }] };
assert.match(revisarSolucion(cajones, l, { col: 0, fila: 0 }).problema, /cuba/); assert.equal(revisarSolucion(cajones, l, { col: 1, fila: 1 }), null);

// Propios sobre los de partida, y secciones propias con filas fijas
let mios = P.guardarEn(null, 'modulos', { ...pre('cajonera'), nombre: 'Mi cajonera', deFabrica: true });
assert.equal(P.mezclar(base, mios).modulos.find((p) => p.id === 'cajonera').nombre, 'Mi cajonera'); assert.equal(mios.modulos[0].deFabrica, undefined);
assert.equal(P.mezclar(base, P.quitarDe(mios, 'modulos', 'cajonera')).modulos.find((p) => p.id === 'cajonera').nombre, 'Cajonera');
assert.equal(P.mezclar(base, P.guardarEn(null, 'modulos', { id: 'closet', oculto: true })).modulos.length, base.modulos.length - 1);
assert.deepEqual(filasDeSet(P.comoSet({ nombre: 'x', filas: [{ tipo: 'cajon', alto: 18, fijo: true }, { tipo: 'cajon', alto: 20 }, { tipo: 'puerta', alto: 40 }] }), 78).map((f) => f.alto), [18, 20, 40]);
assert.deepEqual(filasDeSet(P.comoSet({ nombre: 'x', filas: [{ tipo: 'cajon', alto: 18, fijo: true }, { tipo: 'cajon', alto: 20 }, { tipo: 'puerta', alto: 40 }] }), 48).map((f) => f.alto), [18, 10, 20]);
console.log(`OK: ${base.modulos.length} módulos predefinidos en ${n} versiones, ubicación, modificaciones y guardado.`);
