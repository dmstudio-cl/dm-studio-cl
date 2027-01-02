// El código del editor está hecho para el navegador: aquí va lo mínimo para correrlo con Node.
// Se importa antes que cualquier módulo del sitio.
const AHORA = 1700000000000;
Date.now = () => AHORA; // los id de los muebles salen de la hora: con la hora fija son siempre los mismos
export const MARCA_ID = AHORA.toString(36);
globalThis.window = globalThis.window || {
  DM: { base: '' }, addEventListener() {},
  // 2 melaminas inventadas: una con veta (no se gira en la plancha) y otra lisa. No dependen del catálogo real.
  MELAMINAS: [{ id: 'madera-prueba', linea: 'Maderas' }, { id: 'lisa-prueba', linea: 'Unicolor' }, { id: 'blanca-clasica', linea: 'Unicolor' }],
};
