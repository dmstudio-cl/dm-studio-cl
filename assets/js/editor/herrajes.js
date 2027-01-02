// Reglas de herrajes y tapacanto que se eligen por pieza (dueño, 2026-11-29). Módulo puro: lo usan el despiece y el
// panel «Elemento» del editor.

// ----- bisagras de las puertas que abren de lado: cantidad según el alto, el ancho y el espesor del tablero
// Alto de la hoja hasta el que alcanza cada cantidad (2, 3, 4; sobre el último, 5). En 15 mm se adelantan.
export const ALTOS_BISAGRA = { 15: [75, 125, 175], 18: [90, 150, 200] };
export const ANCHO_BISAGRA_EXTRA = { 15: 50, 18: 60 }; // una hoja más ancha suma 1 bisagra
export const ALTO_TENSOR_15 = 180; // en 15 mm, una puerta más alta tiende a pandearse sin tensor
const mmTablero = (t) => (+t >= 18 ? 18 : 15);
export function bisagrasPorMedida(alto, ancho, tablero) {
  const t = mmTablero(tablero);
  return 2 + ALTOS_BISAGRA[t].filter((l) => +alto > l + .05).length + (+ancho > ANCHO_BISAGRA_EXTRA[t] + .05 ? 1 : 0);
}
export const TIPOS_BISAGRA = { recta: 'Recta', semicurva: 'Semicurva', curva: 'Curva', g180: 'De 180°' };
export const PLURAL_BISAGRA = { recta: 'bisagras_rectas', semicurva: 'bisagras_semicurvas', curva: 'bisagras_curvas', g180: 'bisagras_180' };

// ----- tapacanto: espesores que vende Imperial (mm). Cada proyecto tiene uno general para el blanco y otro para el
// color (modelo.tapacanto); cada borde de una pieza puede llevar otro o ir sin canto (m.cantos, 0 = sin canto).
export const ESPESORES_CANTO = [.45, 1, 1.5];
export const CANTO_DE_PARTIDA = { blanco: .45, color: 1 };
export const ESPESORES_DE = { blanco: [.45, 1.5], color: ESPESORES_CANTO }; // el blanco de 1 mm no se vende (dueño, 2026-11-30)
export function cantoGeneral(modelo) {
  const de = (k) => (ESPESORES_DE[k].includes(+modelo?.tapacanto?.[k]) ? +modelo.tapacanto[k] : CANTO_DE_PARTIDA[k]);
  return { blanco: de('blanco'), color: de('color'), ...(modelo?.canto_de ? { de: modelo.canto_de, frente: modelo.frente } : {}) };
}
// Espesor del tapacanto de un color: el que se eligió entre los que vende Imperial (modelo.canto_de, dueño 2027-01-02) o,
// sin elegir, el general de su tono. El corte descuenta este mismo espesor.
export const cantoElegido = (general, color) => +general?.de?.[color === 'frente' ? general.frente : color] || 0;
export const mmDeColor = (general, color, tono) => cantoElegido(general, color) || general[tono];
export const textoMm = (v) => `${v}`.replace('.', ',');
// Nombre del precio de cada tapacanto en la Configuración de precios (el Worker usa los mismos)
export const claveCantoPrecio = (tono, mm) => (tono === 'blanco' ? { .45: 'tapacanto_blanco_ml', 1: 'tapacanto_blanco_1_ml', 1.5: 'tapacanto_blanco_15_ml' } : { .45: 'tapacanto_045_ml', 1: 'tapacanto_ml', 1.5: 'tapacanto_15_ml' })[mm];
