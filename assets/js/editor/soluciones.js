// Condiciones del taller de cada solución (dueño, 2026-12-01). Antes de poner una solución en una sección se revisan;
// si no se cumplen, se pregunta: devuelve el problema y los cambios posibles (cada uno con su plan), y no toca nada.
// Las reglas son las que ya tenía cada set: filas de al menos 10 cm, hojas de hasta 60 cm, el bolsillo de las puertas
// escondidas y el ancho que necesita un set largo.
import { celdas, filasDe, cuerpoDe, tablero, hojasMin, MAX_HOJA, BOLSILLO, BASURERO } from './modelo.js';
import { esSub, ubicar, altoMinimoFila } from './secciones.js';
import { SETS, MIN_FILA, filasDeSet, altoMinimo } from './sets.js';
import { ARTEFACTOS, caladosLavaplatos } from './artefactos.js';

export const MIN_COLUMNA = 15; // lo menos que queda de una columna al quitarle ancho (cm)
const MIN_PARTE = 10; // parte más angosta que puede quedar al sumar un set largo

const cm = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const arriba = (v) => Math.ceil(v * 2 - .01) / 2; // al medio centímetro de arriba
const altoCuerpo = (m) => +cuerpoDe(m).m.alto - (m.tipo === 'aereo' ? 0 : (+m.zocalo || 0));
const lado = (n) => (n > 0 ? 'derecha' : 'izquierda');

// Qué hojas pide un set: 1 (una puerta), 2 (puerta doble) o 0 (cajones y huecos)
const hojasPedidas = (set) => (set.filas.some((f) => f.tipo === 'puerta_doble') ? 2 : set.filas.some((f) => f.tipo === 'puerta') ? 1 : 0);
const escondidaDe = (set) => set.filas.find((f) => f.escondida);
// Ancho que necesita una sección para guardar las puertas escondidas
const anchoEscondida = (m, n) => n * (BOLSILLO + tablero(m)) + 12;

// Las condiciones de un set, en palabras (para su ayuda)
export function textoCondiciones(set) {
  const t = [], k = hojasPedidas(set);
  if (set.rincon) return `${set.nombre}: basal recto · se pone sobre una puerta · todo lo que haya hacia el lado de la placa se junta en 1 placa fija · puerta y placa quedan iguales (de 20 a 60 cm cada una)`;
  if (set.largo) t.push(`ocupa todo el alto, ${set.ancho} cm de ancho`, `la columna debe quedar con ${MIN_COLUMNA} cm o más`);
  else t.push(`alto desde ${cm(altoMinimo(set))} cm`);
  if (set.id === 'tachos') return `${set.nombre}: cajón normal con correderas · cualquier ancho y largo (los 2 tachos van uno tras otro y se ajustan al interior) · alto desde 30 cm · costados en 2 tiras de 10 cm`;
  if (set.basurero) return `${set.nombre}: ${cm(BASURERO.ancho)} cm de ancho entre costados (justo) · ${cm(BASURERO.altoLibre)} cm de alto libre o más · sale ${BASURERO.salida} cm · se compra el herraje de Imperial`;
  if (escondidaDe(set)) t.push(`hasta ${k * MAX_HOJA} cm de ancho`, 'deja su bolsillo junto a las bisagras', 'no va en islas');
  else if (k) t.push(`cada hoja hasta ${MAX_HOJA} cm`);
  return `${set.nombre}: ${t.join(' · ')}`;
}

// Dónde quedaría un set largo: { m, col, lado, x0, x1 } o { error }
export function largoEn(set, m, d) {
  if (!m || d.esq || m.tipo === 'esquinero' || m.artefacto) return { error: 'Los sets largos van en un mueble recto (en el esquinero, en sus secciones).' };
  const filas = filasDe(m), cols = [...new Set(filas.map((f) => f.col))].map((col) => { const s = filas.filter((f) => f.col === col && f.fila < 1000); return { col, a: s[0].x0, b: s[0].x0 + s[0].w }; });
  const c = d.x == null ? cols[d.col] : cols.find((k) => d.x <= k.b + .01) || cols[cols.length - 1]; if (!c) return null;
  const x = d.x ?? (c.a + c.b) / 2, donde = x > (c.a + c.b) / 2 + .01 ? 'der' : 'izq', w = c.b - c.a, queda = w - set.ancho;
  const angosta = Math.min(w, ...filas.filter((f) => f.col === c.col && f.fila >= 1000).map((f) => f.w)); // la parte más angosta que ya tiene
  if (queda < MIN_COLUMNA || angosta * queda / w < MIN_PARTE) return { error: `La columna mide ${cm(w)} cm: muy angosta para sumarle «${set.nombre}» de ${cm(set.ancho)} cm.`, col: c.col, w, angosta };
  const x0 = donde === 'izq' ? c.a : c.b - set.ancho;
  return { m, col: c.col, lado: donde, x0, x1: x0 + set.ancho };
}

// Cambios para ganar «falta» cm en una columna: quitárselos a una vecina o agrandar el mueble
function masAncho(m, col, falta) {
  const out = [];
  for (const n of [1, -1]) {
    const v = m.columnas[col + n]; if (!v || +v.ancho - falta < MIN_COLUMNA - .05) continue;
    out.push({ texto: `Quitar ${cm(falta)} cm a la columna de la ${lado(n)}`, detalle: `Esta queda de ${cm(+m.columnas[col].ancho + falta)} cm y la de la ${lado(n)}, de ${cm(+v.ancho - falta)} cm. El mueble mide lo mismo.`, plan: { op: 'ancho', col, j: col + n, cm: falta } });
  }
  out.push({ texto: `Agrandar el mueble ${cm(falta)} cm`, detalle: `El mueble pasa de ${cm(+m.ancho)} a ${cm(+m.ancho + falta)} cm de ancho. Revisa que quepa en el muro.`, plan: { op: 'agrandar', col, cm: falta } });
  return out;
}
// Cambios para que la solución quede en una parte de «ancho» cm de la sección
function partir(ancho, total, nombre) {
  if (total - ancho < MIN_COLUMNA - .05) return []; // lo que sobra no puede ser más angosto que una puerta de 15
  return [['izq', 'la izquierda', 'la derecha'], ['der', 'la derecha', 'la izquierda']].map(([l, aqui, alla]) => ({
    texto: `Dividir: «${nombre}» de ${cm(ancho)} cm a ${aqui}`, detalle: `A ${alla} queda una parte de ${cm(total - ancho)} cm con lo que había en la sección${total - ancho <= MAX_HOJA ? ' (si eran 2 puertas, queda 1)' : ''}.`, plan: { op: 'partir', ancho, lado: l },
  }));
}

function revisarLargo(set, m, d) {
  if (!filasDeSet(set, altoCuerpo(m))) return { problema: `«${set.nombre}» necesita al menos ${cm(altoMinimo(set))} cm de alto y el mueble tiene ${cm(altoCuerpo(m))} cm.`, opciones: [] };
  const l = largoEn(set, m, d); if (!l?.error || l.col == null) return null;
  const opciones = [];
  m.columnas.forEach((_, col) => {
    if (col === l.col || largoEn(set, m, { col }).error) return;
    opciones.push({ texto: `Ponerlo en la columna ${col + 1}`, detalle: `Esa columna mide ${cm(+m.columnas[col].ancho)} cm y tiene espacio.`, plan: { op: 'col', col } });
  });
  let falta = Math.max(.5, arriba(set.ancho + MIN_COLUMNA - l.w));
  while (falta < 200 && l.angosta * (l.w + falta - set.ancho) / l.w < MIN_PARTE) falta += .5;
  return { problema: l.error, opciones: [...opciones, ...masAncho(m, l.col, falta)] };
}

const CUBA = 18; // lo que baja la cuba bajo la cubierta (la misma del 3D)
const bajoCuba = (m, c) => (m.artefactos || []).some((a) => ARTEFACTOS[a.tipo]?.cubas && caladosLavaplatos(a, ARTEFACTOS[a.tipo]).some((k) => +a.desde + k.x0 < c.x1 - .5 && +a.desde + k.x1 > c.x0 + .5));

// m: el mueble; d: { col, fila, x?, aceptado? }. Devuelve null si se puede poner tal cual
export function revisarSolucion(set, m, d) {
  if (!m || m.tipo === 'esquinero' || m.artefacto) return null; // el esquinero explica lo suyo
  if (set.largo) return revisarLargo(set, m, d);
  const u = ubicar(m, d.col, d.fila), c = celdas(m).find((k) => k.col === d.col && k.fila === d.fila);
  if (!u || !c || esSub(u.frente)) return null;
  const alto = +u.frente.alto, ancho = c.w, k = hojasPedidas(set), esc = escondidaDe(set);
  if (esc && m.tipo === 'isla') return { problema: 'La isla lleva sus puertas empotradas: no admite puertas escondidas.', opciones: [] };

  const pide = altoMinimo(set);
  if (alto < pide - .05) {
    const falta = arriba(pide - alto), opciones = [];
    for (const [n, donde] of [[1, 'abajo'], [-1, 'arriba']]) {
      const v = u.frentes[u.i + n]; if (!v || +v.alto - falta < altoMinimoFila(v, MIN_FILA) - .05) continue;
      opciones.push({ texto: `Tomar ${cm(falta)} cm de la sección de ${donde}`, detalle: `Esta queda de ${cm(alto + falta)} cm y la de ${donde}, de ${cm(+v.alto - falta)} cm.`, plan: { op: 'alto', n, cm: falta } });
    }
    const total = u.frentes.reduce((s, f) => s + +f.alto, 0);
    if (!u.padre && u.frentes.length > 1 && total >= pide - .05) opciones.push({ texto: 'Usar toda la columna', detalle: `Quedan ${cm(total)} cm de alto. Se quitan las otras ${u.frentes.length - 1} secciones de la columna.`, plan: { op: 'columna' } });
    return { problema: `La sección mide ${cm(alto)} cm de alto y «${set.nombre}» necesita al menos ${cm(pide)} cm.`, opciones };
  }

  const r = set.medidas; // rango de una sección propia (dueño, 2027-01-02)
  if (r?.alto?.max && alto > r.alto.max + .05 && !d.aceptado?.includes('alto')) return { problema: `«${set.nombre}» está pensada para hasta ${cm(r.alto.max)} cm de alto y la sección mide ${cm(alto)} cm.`, opciones: [{ texto: 'Ponerla igual', detalle: 'Ocupa todo el alto de la sección.', plan: { op: 'aceptar', id: 'alto' } }] };
  if (r?.ancho?.max && ancho > r.ancho.max + .05 && !d.aceptado?.includes('ancho')) return { problema: `«${set.nombre}» está pensada para hasta ${cm(r.ancho.max)} cm de ancho y la sección mide ${cm(ancho)} cm.`, opciones: [{ texto: 'Ponerla igual', detalle: 'Ocupa todo el ancho de la sección.', plan: { op: 'aceptar', id: 'ancho' } }, ...partir(r.ancho.max, ancho, set.nombre)] };
  if (r?.ancho?.min && ancho < r.ancho.min - .05 && !d.aceptado?.includes('ancho')) return { problema: `«${set.nombre}» necesita al menos ${cm(r.ancho.min)} cm de ancho y la sección mide ${cm(ancho)} cm.`, opciones: [...(u.padre ? [] : masAncho(m, d.col, arriba(r.ancho.min - ancho))), { texto: 'Ponerla igual', detalle: 'Queda más angosta de lo que pide.', plan: { op: 'aceptar', id: 'ancho' } }] };
  // Un cajón bajo la cuba del lavaplatos no cierra: se pregunta antes de ponerlo
  if (set.filas[0].tipo === 'cajon' && c.y1 > +m.alto - CUBA && !d.aceptado?.includes('cuba') && bajoCuba(m, c)) return { problema: `Arriba de esta sección está la cuba del lavaplatos: el primer cajón de «${set.nombre}» chocaría con ella.`,
    opciones: [{ texto: 'Poner puertas aquí', detalle: 'El espacio bajo la cuba queda libre para el sifón y los desagües.', plan: { op: 'otra', set: ancho > MAX_HOJA ? 'puertas-2' : 'puerta-izq' } }, { texto: 'Poner los cajones igual', detalle: 'Después hay que bajar el primero o recortarlo en el taller.', plan: { op: 'aceptar', id: 'cuba' } }] };

  if (set.basurero) { // el herraje es de tamaño fijo: la sección debe medir 26 cm entre costados (dueño, 2026-12-12; el alto ya se revisó arriba)
    const T = tablero(m), lados = (c.x0 < .05 ? T : T / 2) + (c.x1 > +m.ancho - .05 ? T : T / 2), wi = ancho - lados; // costados: entero en el borde del mueble, medio si es una división
    if (Math.abs(wi - BASURERO.ancho) > BASURERO.tol) {
      const justo = BASURERO.ancho + lados, opciones = [];
      if (wi > BASURERO.ancho) opciones.push(...partir(justo, ancho, set.nombre));
      else if (!u.padre) opciones.push(...masAncho(m, d.col, arriba(justo - ancho)));
      if (wi > BASURERO.ancho && !u.padre && !opciones.length) for (const n of [1, -1]) if (m.columnas[d.col + n]) opciones.push({ texto: `Pasar ${cm(ancho - justo)} cm a la columna de la ${lado(n)}`, detalle: `Esta queda de ${cm(+m.columnas[d.col].ancho - (ancho - justo))} cm.`, plan: { op: 'ancho', col: d.col, j: d.col + n, cm: -(ancho - justo) } });
      return { problema: `La sección mide ${cm(wi)} cm entre costados y el basurero (herraje de ${cm(BASURERO.ancho)} cm de ancho) solo entra en ${cm(BASURERO.ancho)} cm justos.`, opciones };
    }
    return null;
  }
  if (esc) {
    const min = anchoEscondida(m, k), max = k * MAX_HOJA;
    if (ancho > max + .5) {
      const partes = partir(max, ancho, set.nombre), opciones = [...partes];
      if (k === 1 && ancho <= 2 * MAX_HOJA + .5) opciones.push({ texto: 'Usar «2 escondidas»', detalle: `Dos puertas de la sección de ${cm(ancho)} cm, cada una con su bolsillo.`, plan: { op: 'otra', set: 'escondidas-2' } });
      if (!u.padre && !partes.length) { // no alcanza para dividir: se puede pasar lo que sobra a una columna vecina
        const sobra = arriba(ancho - max);
        for (const n of [1, -1]) if (m.columnas[d.col + n]) opciones.push({ texto: `Pasar ${cm(sobra)} cm a la columna de la ${lado(n)}`, detalle: `Esta queda de ${cm(+m.columnas[d.col].ancho - sobra)} cm.`, plan: { op: 'ancho', col: d.col, j: d.col + n, cm: -sobra } });
      }
      return { problema: `La sección mide ${cm(ancho)} cm de ancho y «${set.nombre}» llega hasta ${max} cm.`, opciones };
    }
    if (ancho < min - .05) {
      const falta = arriba(min - ancho), opciones = u.padre ? [] : masAncho(m, d.col, falta);
      if (k === 2 && ancho >= anchoEscondida(m, 1)) opciones.push({ texto: 'Usar una sola escondida', detalle: 'Una puerta con su bolsillo cabe en esta sección.', plan: { op: 'otra', set: 'escondida-izq' } });
      return { problema: `La sección mide ${cm(ancho)} cm de ancho y «${set.nombre}» necesita ${cm(min)} cm para la puerta y su bolsillo.`, opciones };
    }
    return null;
  }

  if (k && ancho > k * MAX_HOJA + .35 && !d.aceptado?.includes('hojas')) {
    const n = Math.max(k, hojasMin(ancho));
    return { problema: `La sección mide ${cm(ancho)} cm y una hoja de puerta llega hasta ${MAX_HOJA} cm.`,
      opciones: [{ texto: `Ponerla con ${n} hojas`, detalle: `Ocupa toda la sección con ${n} hojas iguales.`, plan: { op: 'aceptar', id: 'hojas' } }, ...partir(k * MAX_HOJA, ancho, set.nombre)] };
  }
  return null;
}
export const setPorId = (id) => SETS.find((s) => s.id === id);
