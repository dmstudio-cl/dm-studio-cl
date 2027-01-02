// Modelos fijos de la prueba de piezas: muebles inventados, sin datos de clientes ni precios.
// Cada caso es una función que arma un modelo igual al que tiene el editor justo antes de «Pasar al estudio».
// Para agregar uno: suma una línea a CASOS y corre `node pruebas/piezas.mjs --aceptar`.
import { readFileSync } from 'node:fs';
import { PLANTILLAS, parametrosIniciales, generar } from '../assets/js/editor/plantillas.js';
import { SETS, filasDeSet } from '../assets/js/editor/sets.js';
import { nuevoModulo, uid } from '../assets/js/editor/modelo.js';
import { nuevoEsquinero, medidasSugeridas, ORDEN_SOLUCIONES, ORDEN_AEREO } from '../assets/js/editor/esquinero.js';
import { pegarAlEsquinero, armarBrazo } from '../assets/js/editor/vecinos.js';
import { aModelo } from '../assets/js/editor/proyecto.js';

const espacio = () => ({ puntos: [{ x: 0, z: 0 }, { x: 360, z: 0 }, { x: 360, z: 300 }, { x: 0, z: 300 }], cerrado: true, alto: 240, muros: [{}, {}, {}, {}] });
const modelo = (modulos, extra = {}) => ({ nombre: 'Prueba', frente: 'madera-prueba', union_cubierta: '90', espacio: espacio(), colores: {}, objetos: [], modulos, ...extra });
const columna = (ancho, ...frentes) => ({ ancho, frentes });
const mueble = (o, ...columnas) => {
  const m = { ...nuevoModulo(o), cubierta: !(o?.elevacion > 100), ...(o?.campos || {}) };
  if (columnas.length) m.columnas = columnas;
  return m;
};
const UTIL = 75; // alto útil de un basal de 85 con zócalo de 10

const CASOS = {};

// 1) Cocinas e islas de referencia, con sus medidas de partida
for (const [id, p] of Object.entries(PLANTILLAS)) {
  CASOS[`Plantilla · ${p.nombre}`] = () => {
    const g = generar(id, parametrosIniciales(id, espacio()));
    return modelo(Array.isArray(g) ? g : g.modulos, Array.isArray(g) ? {} : { objetos: g.objetos || [] });
  };
}

// 2) Cada set de la biblioteca en un basal
for (const s of SETS) {
  CASOS[`Set · ${s.nombre}`] = () => {
    if (s.rincon) {
      return modelo([mueble({ ancho: 100, profundidad: 58 }, columna(50, { tipo: 'puerta', alto: UTIL, bisagra: 'izquierda' }),
        columna(50, { tipo: 'panel', alto: UTIL, bisagra: 'izquierda', hojas: 2, rincon: { repisas: s.rincon, ...(s.lateral ? { lateral: true } : {}) } }))]);
    }
    const filas = filasDeSet(s, UTIL);
    if (s.largo) return modelo([mueble({ ancho: 60 }, columna(s.ancho, ...filas), columna(60 - s.ancho, { tipo: 'puerta', alto: UTIL, bisagra: 'derecha' }))]);
    if (s.basurero) return modelo([mueble({ ancho: 29 }, columna(29, { tipo: 'cajon', alto: UTIL - 43.8 }, { ...filas[0], alto: 43.8 }))]);
    return modelo([mueble({ ancho: 60 }, columna(60, ...filas))]);
  };
}

// 3) Cada tipo de esquina, con sus medidas sugeridas
const esquinero = (sol, o = {}) => {
  const e = nuevoEsquinero('esquinero', o);
  e.solucion = sol; e.cubierta = !o.aereo;
  return Object.assign(e, medidasSugeridas({ ...e, solucion: '' }, sol), { tiradores: [{ id: 'esq', esq: true, modelo: 'barra-128', color: 'negro' }] });
};
for (const s of ORDEN_SOLUCIONES) CASOS[`Esquinero · tipo ${s}`] = () => modelo([esquinero(s)]);
for (const s of ORDEN_AEREO) CASOS[`Esquinero aéreo · tipo ${s}`] = () => modelo([esquinero(s, { aereo: true, elevacion: 150 })]);
const cocinaEsquina = (sol) => {
  const mods = [esquinero(sol), mueble({ ancho: 100 }, columna(100, { tipo: 'puerta_doble', alto: UTIL, hojas: 2, bisagra: 'izquierda' })),
    mueble({ ancho: 90, rotacion: 90 }, columna(90, { tipo: 'cajon', alto: 25 }, { tipo: 'cajon', alto: 25 }, { tipo: 'cajon', alto: 25 }))];
  for (const m of mods) { m.grupo = 'g'; m.grupo_nombre = 'Mueble en L'; }
  // el de la esquina girada puede ir a un lado o al otro: se usa el giro que el editor acepta como vecino
  for (const giro of [90, 270, -90]) { mods[2].rotacion = giro; pegarAlEsquinero(mods); if (mods[0].vecino_a && mods[0].vecino_b) break; }
  return modelo(mods);
};
CASOS['Esquina completa · 2a con 2 basales (y los otros tipos que elige el cliente)'] = () => cocinaEsquina('2a');
CASOS['Esquina completa · space corner con 2 basales'] = () => cocinaEsquina('3');
CASOS['Esquina completa · 2a con un brazo armado'] = () => {
  const M = modelo([esquinero('2a')]); const r = armarBrazo(M, M.modulos[0], 'a');
  if (r.error) throw new Error(r.error);
  return M;
};

// 4) Decisiones que cambian piezas: trasera, tablero, techo, zócalo, placas, cubierta, repisas
const dos = () => [columna(60, { tipo: 'puerta_doble', alto: UTIL, hojas: 2, bisagra: 'izquierda' }), columna(40, { tipo: 'cajon', alto: 18 }, { tipo: 'puerta', alto: 57, bisagra: 'derecha' })];
const basal = (campos = {}) => () => modelo([mueble({ ancho: 100, campos }, ...dos())]);
CASOS['Basal · de partida'] = basal();
CASOS['Basal · trasera de melamina'] = basal({ trasera: 'melamina' });
CASOS['Basal · tablero de 18 mm'] = basal({ tablero: 18 });
CASOS['Basal · con techo y sin cubierta'] = basal({ techo: 'si', cubierta: false });
CASOS['Basal · placa de 15 mm en un costado'] = basal({ placas: [{ id: 'p1', lado: 'der' }] });
CASOS['Basal · zócalo con melamina al frente y cholguán al costado'] = basal({ materiales: { 'zocalo|frente': 'lisa-prueba', 'zocalo|der': 'durolac:blanco' } });
CASOS['Basal · colores por pieza'] = basal({ materiales: { 'cuerpo|izq': 'lisa-prueba', 'f|1|0|caja': 'madera-prueba', 'f|1|1': 'lisa-prueba' } });
CASOS['Basal · cubierta de sinterizado con respaldo'] = basal({ cubierta_sinterizada: true, cubierta_regrueso: 6, cubierta_respaldo: true, cubierta_respaldo_alto: 10 });
CASOS['Basal · vuelos y lavaplatos'] = basal({ vuelo_izq: 3, vuelo_atras: 2, artefactos: [{ id: 'a1', tipo: 'lavaplatos_1', desde: 5, frente: 5, ancho: 50, fondo: 45, lado: 'derecha' }] });
CASOS['Basal · luz bajo la cubierta'] = basal({ luces: [{ id: 'l1', en: 'cubierta', lado: 'frente', tono: 'calida', intensidad: 0.85 }] });
CASOS['Aéreo · 2 puertas y abierto con repisas'] = () => modelo([mueble({ ancho: 120, alto: 70, elevacion: 150 }, columna(80, { tipo: 'puerta_doble', alto: 70, hojas: 2, bisagra: 'izquierda' }), columna(40, { tipo: 'abierto', alto: 70, repisas: 2 }))]);
CASOS['Torre · horno, puertas y repisas'] = () => modelo([mueble({ ancho: 60, alto: 210, campos: { tipo: 'torre', cubierta: false } }, columna(60, { tipo: 'puerta_doble', alto: 70, hojas: 2, bisagra: 'izquierda', repisas: 2 }, { tipo: 'abierto', alto: 60, repisas: 0 }, { tipo: 'puerta_doble', alto: 70, hojas: 2, bisagra: 'izquierda' }))]);
CASOS['Tres basales seguidos · una sola tira de cubierta'] = () => modelo([0, 90, 180].map((x) => mueble({ x, ancho: 90 }, columna(90, { tipo: 'puerta_doble', alto: UTIL, hojas: 2, bisagra: 'izquierda' }))));

// 5) El proyecto de demostración público del sitio
CASOS['Demo pública del portal'] = () => aModelo(JSON.parse(readFileSync(new URL('../assets/data/proyecto-demo.json', import.meta.url), 'utf8')), uid);

export { CASOS };
