// Reglas de ubicación automática de tiradores (dueño, 2026-12-25). Función pura: la usan el portal, el editor al agregar un
// tirador y el reacomodo de secciones, así todos ubican igual. No toca el modelo ni el precio (la cantidad de tiradores no cambia).
//
// · Toda hoja lleva su tirador en el lado CONTRARIO a sus bisagras (las hojas de una puerta doble abren desde el centro).
// · Puerta de basal (vertical): cargado a la esquina de arriba. Aéreo (o puerta con el canto de abajo sobre 140 cm): abajo.
// · Puerta alta (más de 100 cm de alto): a altura de mano (ALTURA_MANO), no en la esquina de arriba, que queda fuera de alcance.
// · Cajón más ancho que alto: horizontal, centrado. Más alto que ancho: igual que una puerta.
// · Distancia al canto: desde el extremo del tirador (2,5 cm de partida), general del mueble o propia de cada puerta.

export const MARGEN_TIRADOR = 2.5;   // cm, del extremo del tirador al canto que toca la otra puerta (o al borde de arriba o abajo)
export const ALTURA_MANO = 105;      // cm desde el piso: dónde va el tirador de una puerta alta
export const PUERTA_ALTA = 100;      // cm de alto desde donde una puerta lleva el tirador a altura de mano
export const MARGEN_PERFIL = .6;     // la gola (perfil) va pegada al canto

const num = (v) => (v === '' || v == null ? NaN : +v);
// Distancia al canto de una sección: la de la puerta, si no la del mueble, si no la de partida
export const margenTirador = (m, f) => [num(f?.tirador_margen), num(m?.tirador_margen)].find((v) => v >= 0 && v <= 15) ?? MARGEN_TIRADOR;
// Lado de las bisagras de la hoja i de una puerta de n hojas (abren desde el centro; en el medio, a la izquierda)
export const ladoBisagraHoja = (n, i) => (i <= (n - 1) / 2 ? 'izq' : 'der');

// c = celda { w, h }, f = frente. piso = cm del piso al canto de abajo de la celda; alta = tirador abajo (aéreo o sobre 140 cm).
// Devuelve [{ dx, dy, rot, ancho, hoja }] (cm desde el centro de la celda; rot 90 = vertical; ancho = ancho de la hoja).
export function ubicacionesTirador({ c, f, forma, largo, grosor, margen, alta, piso, gap = .3 }) {
  const perfil = forma === 'perfil', boton = forma === 'boton';
  const L = perfil ? 0 : boton ? grosor : largo, g = perfil ? 1.4 : grosor, mg = perfil ? MARGEN_PERFIL : margen;
  const tipo = f.tipo || 'puerta', rot = boton ? 0 : 90;
  // altura del tirador vertical dentro de la hoja
  const dyVertical = () => {
    if (perfil) return 0;
    const tope = Math.max(0, c.h / 2 - mg - L / 2);
    if (alta) return -tope;
    if (c.h > PUERTA_ALTA) return Math.max(-tope, Math.min(tope, ALTURA_MANO - (piso + c.h / 2)));
    return tope;
  };
  const dxLado = (ancho, cx, bisagra) => cx + (bisagra === 'izq' ? 1 : -1) * Math.max(0, ancho / 2 - mg - g / 2);
  const vertical = (ancho, cx, bisagra, hoja) => ({ dx: dxLado(ancho, cx, bisagra), dy: dyVertical(), rot: perfil ? 90 : rot, ancho, hoja });

  // puertas abatibles y cajones anchos: horizontales
  if (tipo === 'puerta' || tipo === 'puerta_doble') {
    if (f.bisagra === 'arriba' || f.bisagra === 'abajo') { // junto al canto que se abre; varias hojas: un tirador cada una
      const n = tipo === 'puerta_doble' ? c.hojas : 1, lw = (c.w - (n - 1) * gap) / n;
      const off = perfil ? c.h / 2 - .7 : c.h / 2 - Math.min(mg + g / 2, c.h / 3);
      return Array.from({ length: n }, (_, i) => ({ dx: -c.w / 2 + lw / 2 + i * (lw + gap), dy: f.bisagra === 'arriba' ? -off : off, rot: 0, ancho: lw, hoja: n > 1 ? i : undefined }));
    }
    if (tipo === 'puerta_doble') {
      const n = c.hojas, lw = (c.w - (n - 1) * gap) / n;
      return Array.from({ length: n }, (_, i) => vertical(lw, -c.w / 2 + lw / 2 + i * (lw + gap), ladoBisagraHoja(n, i), i));
    }
    return [vertical(c.w, 0, (f.bisagra || 'izquierda') === 'izquierda' ? 'izq' : 'der')];
  }
  // cajón
  if (c.w >= c.h) return [{ dx: 0, dy: perfil ? c.h / 2 - .7 : 0, rot: 0, ancho: c.w }]; // horizontal, centrado
  return [vertical(c.w, 0, (f.bisagra || 'izquierda') === 'izquierda' ? 'izq' : 'der')]; // alto y angosto: como una puerta
}
