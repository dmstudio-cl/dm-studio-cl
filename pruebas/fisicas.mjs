// Prueba fija de físicas: muebles inventados con una falla conocida (o sin ninguna) y lo que el revisor debe decir.
//   node pruebas/fisicas.mjs
globalThis.window ||= { DM: { base: '' }, MELAMINAS: [], addEventListener() {} };
const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, prepend() {}, appendChild() {}, setAttribute() {}, querySelectorAll: () => [], querySelector: () => null });
globalThis.document ||= { createElement: el, createElementNS: el };
const { nuevoModulo } = await import('../assets/js/editor/modelo.js');
const { nuevoEsquinero, medidasSugeridas } = await import('../assets/js/editor/esquinero.js');
const { revisarModulo, fisicaDe, escenario } = await import('../assets/js/editor/fisica.js');
const { despiece, bisagrasSeccion } = await import('../assets/js/editor/despiece.js');
const { APERTURA } = await import('../assets/js/editor/herrajes.js');
const { revisarEncaje, sinRevisar, cercaDelTecho } = await import('../assets/js/editor/encaje.js');

const ventana = { id: 'v', tipo: 'ventana', desde: 200, ancho: 120, alto: 130, antepecho: 100 };
const lugar = () => ({ puntos: [{ x: 0, z: 0 }, { x: 360, z: 0 }, { x: 360, z: 300 }, { x: 0, z: 300 }], cerrado: true, alto: 240, muros: [{ vanos: [ventana] }, {}, {}, {}] });
const M = (modulos, o = {}) => ({ nombre: 'Prueba', espacio: lugar(), colores: {}, objetos: [], modulos, ...o });
const m = (o, frentes, campos = {}) => { const x = { ...nuevoModulo(o), ...campos }; if (frentes) x.columnas = [{ ancho: x.ancho, frentes }]; return x; };
const aereo = (bisagra, o = {}) => m({ x: 20, ancho: 60, alto: 40, elevacion: 150, ...o }, [{ tipo: 'puerta', alto: 40, bisagra }]);
const giratoria = (x) => { const e = nuevoEsquinero('esquinero', { x }); e.solucion = '1'; return Object.assign(e, medidasSugeridas({ ...e, solucion: '' }, '1')); };

const malas = [];
const ver = (nombre, ok, detalle) => { if (!ok) malas.push(`${nombre}: ${JSON.stringify(detalle)}`); };
const tipos = (modelo) => revisarEncaje(modelo).avisos.map((a) => a.tipo);
const calce = (nombre, modelo, ...esperado) => { const t = tipos(modelo); ver(nombre, JSON.stringify(t) === JSON.stringify(esperado), t); };

// aperturas
for (const b of ['arriba', 'abajo']) {
  const libre = aereo(b), r = revisarModulo(M([libre]), libre.id);
  ver(`abatible ${b} libre`, r.partes === 1 && !r.fallas.length, r);
  const tapada = aereo(b), t = revisarModulo(M([tapada, m({ x: 20, pz: 60, ancho: 60, alto: 200 }, null, { tipo: 'torre' })]), tapada.id);
  ver(`abatible ${b} contra una torre`, t.fallas[0]?.logra < 90, t);
  ver(`abatible ${b} en el portal`, fisicaDe(M([libre]), libre.id).claves.length === 1, 'sin parte que se abra');
}
{
  const e = giratoria(0), r = revisarModulo(M([e]), e.id); ver('giratoria libre', r.partes === 1 && !r.fallas.length, r);
  const g = giratoria(0), d = m({ x: g.x, pz: g.z + 75, ancho: 60 }), t = revisarModulo(M([g, d]), g.id); ver('giratoria contra un mueble', t.fallas[0]?.vuelta, t);
  const s = m({ x: 20, ancho: 60 }, [{ tipo: 'puerta', alto: 75, bisagra: 'izquierda', escondida: true }]), q = revisarModulo(M([s]), s.id);
  ver('escondida más alta que su bolsillo', q.fallas[0]?.bolsillo && q.fallas[0].alta, q);
}
// cada herraje se mueve lo que da de verdad, y es el mismo que se corta y se compra
const abre = (modelo, id) => Object.fromEntries([...escenario(modelo, id, {}, true).anims].map(([k, a]) => [k, { gira: Math.abs(a.a.ry - a.c.ry), sale: Math.hypot(a.a.x - a.c.x, a.a.z - a.c.z) }]));
{
  const dos = (f0 = {}) => { const x = m({ x: 20, ancho: 90 }); x.columnas = [{ ancho: 45, frentes: [{ tipo: 'puerta', alto: 75, bisagra: 'derecha', ...f0 }] }, { ancho: 45, frentes: [{ tipo: 'puerta', alto: 75, bisagra: 'derecha' }] }]; return x; };
  for (const [nombre, f, espera] of [['semicurva', {}, 110], ['recta elegida', { bisagras: { 0: { t: 'recta' } } }, 90], ['con tope', { tope: 75 }, 75], ['tope mayor que la bisagra', { tope: 170 }, 110]]) {
    const x = dos(f), a = abre(M([x]), x.id), t = bisagrasSeccion(x, 0, 0)[0].t;
    ver(`abre la ${nombre}`, a[`${x.id}|f|0|0`].gira === espera && espera <= APERTURA[t] && a[`${x.id}|f|1|0`].gira === 90, a);
  }
  for (const tipo of ['base', 'aereo']) for (const trasera of ['', 'melamina']) for (let p = 30; p < 66; p += .7) {
    const x = m({ x: 20, ancho: 60, profundidad: Math.round(p * 10) / 10 }, [{ tipo: 'cajon', alto: tipo === 'aereo' ? 40 : 75 }], { tipo, trasera, ...(tipo === 'aereo' ? { alto: 40, zocalo: 0 } : {}) });
    const sale = abre(M([x]), x.id)[`${x.id}|f|0|0`].sale, compra = Object.keys(despiece(M([x])).herrajes.correderas);
    ver(`cajón ${tipo} ${trasera} de ${x.profundidad} de fondo`, compra.length === 1 && Math.abs(+compra[0] - sale) < .01, { sale, compra });
  }
  const e = nuevoEsquinero('esquinero', { x: 0 }); e.solucion = '3'; Object.assign(e, medidasSugeridas({ ...e, solucion: '' }, '3'));
  const a = abre(M([e]), e.id), d = despiece(M([e]));
  ver('space corner: puerta con semicurva', a.pA.gira === 110 && a.pB.gira === 110, a);
  ver('space corner: cajón sale su corredera', d.herrajes.correderas[Math.round(a.c0.sale)] > 0, { a, c: d.herrajes.correderas });
}
// aviso a 5 cm del techo (240)
for (const [alto, libre] of [[234.9, null], [235, 5], [238, 2], [240, 0], [243, -3]]) { const c = cercaDelTecho(M([m({ x: 10, alto }, null, { tipo: 'torre' })])); ver(`techo con ${alto}`, libre == null ? !c.length : c[0]?.libre === libre, c); }
// calce al instalar
calce('dos basales que se tocan', M([m({ x: 10 }), m({ x: 70 })]));
calce('dos basales encimados 3 cm', M([m({ x: 10 }), m({ x: 67 })]), 'encimado');
ver('cuánto correrlo', /3 cm a la izquierda/.test(revisarEncaje(M([m({ x: 10 }), m({ x: 67 })])).avisos[0].arreglo), 'otra medida');
calce('basal metido en el muro', M([m({ x: -4 })]), 'muro');
calce('torre de 220', M([m({ x: 10, alto: 220 }, null, { tipo: 'torre' })]));
calce('torre de 235 que no se levanta', M([m({ x: 10, alto: 235 }, null, { tipo: 'torre' })]), 'cerca', 'levantar');
calce('torre más alta que el techo', M([m({ x: 10, alto: 245 }, null, { tipo: 'torre' })]), 'techo');
calce('aéreo bien puesto', M([aereo('izquierda')]));
calce('aéreo lejos del muro', M([aereo('izquierda', { pz: 20 })]), 'sosten');
calce('aéreo en parte sobre una ventana', M([aereo('izquierda', { x: 170 })]), 'sosten', 'vano');
ver('sin muros se dice', revisarEncaje(M([aereo('arriba')], { espacio: {} })).sin.length === 2, 'no avisa');
ver('pistones sin ficha', sinRevisar(M([aereo('arriba')])).length === 1, 'no avisa');

if (malas.length) { console.error(`FALLA en ${malas.length}:\n${malas.join('\n')}`); process.exit(1); }
console.log('OK: las físicas responden lo esperado.');
