// Propuesta congelada (dueño, 2027-01-02): si el cliente aprobó, no cambia nada (muebles, piezas, materiales ni precios) hasta
// que el estudio cambie el estado del proyecto. El Worker tiene la misma regla (`estaCongelado`), para lo que muestra y cotiza.
export const ESTADOS_CERRADOS = ['aprobado', 'fabricacion', 'entregado'];

// raw: el proyecto del repositorio; ap: su aprobación en esa versión ({ version, estado } del Worker) o null.
// `reabierta` = la versión que el estudio volvió a abrir con el botón. Cambiar el estado en «Proyectos de clientes» también la abre.
export function estaCongelado(raw, ap) {
  if (ESTADOS_CERRADOS.includes(raw?.estado)) return true;
  return !!ap && +raw.reabierta !== (+raw.version || 1) && (raw.estado || '') === (ap.estado || 'propuesta');
}
export const TEXTO_CONGELADO = 'La propuesta está aprobada y congelada: no se guardó nada. Para editar, cambia el estado del proyecto.';
// Pasa el proyecto a «Cambios solicitados» para volver a editarlo, o lo vuelve a congelar
export const reabrir = (raw) => ({ ...raw, estado: 'cambios', reabierta: +raw.version || 1 });
export const recongelar = (raw) => { const { reabierta, ...r } = raw; return { ...r, estado: 'aprobado' }; };
