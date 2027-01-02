// Sets prehechos de una sección (dueño, 2026-11-29): en «Ver solo este mueble», el + abre este catálogo; un set se
// arrastra sobre una sección (puerta, cajón o abierta) y la reemplaza por sus filas, con medidas estándar que después
// se ajustan con las cotas. Cada fila es un frente normal: se corta, se cotiza y se divide como cualquiera.
// Los sets largos (largo: true) deciden su alto: se vuelven una columna nueva de todo el alto, con su ancho de partida.
export const MIN_FILA = 10; // alto mínimo de cada fila de un set (cm)
const CHICO = 18; // alto estándar del cajón chico de arriba (cm)

const cajon = (alto) => ({ tipo: 'cajon', ...(alto ? { alto } : {}) });
const puerta = (bisagra) => ({ tipo: 'puerta', bisagra });
export const SETS = [ // filas de arriba hacia abajo; la que no trae alto se reparte lo que queda
  { id: 'cajon', grupo: 'Cajones', nombre: '1 cajón', filas: [cajon()] },
  { id: 'cajones-2', grupo: 'Cajones', nombre: '2 cajones iguales', filas: [cajon(), cajon()] },
  { id: 'cajones-3', grupo: 'Cajones', nombre: '3 cajones iguales', filas: [cajon(), cajon(), cajon()] },
  { id: 'cajones-4', grupo: 'Cajones', nombre: '4 cajones iguales', filas: [cajon(), cajon(), cajon(), cajon()] },
  { id: 'cajones-chico', grupo: 'Cajones', nombre: '1 chico + 2 grandes', filas: [cajon(CHICO), cajon(), cajon()] },
  { id: 'basurero', grupo: 'Cajones', nombre: 'Basurero extraíble 20 + 10 L (Kutz)', basurero: true, filas: [{ tipo: 'cajon', caja: 'basurero', alto: 43.8 }] },
  { id: 'tachos', grupo: 'Cajones', nombre: 'Cajón con 2 tachos de basura', filas: [{ tipo: 'cajon', caja: 'tachos', alto: 30 }] },
  { id: 'cajon-puerta', grupo: 'Cajones', nombre: 'Cajón + puerta', filas: [cajon(CHICO), puerta('izquierda')] },
  { id: 'puerta-izq', grupo: 'Puertas', nombre: 'Puerta, bisagras a la izquierda', filas: [puerta('izquierda')] },
  { id: 'puerta-der', grupo: 'Puertas', nombre: 'Puerta, bisagras a la derecha', filas: [puerta('derecha')] },
  { id: 'puertas-2', grupo: 'Puertas', nombre: '2 puertas', filas: [{ tipo: 'puerta_doble', hojas: 2, bisagra: 'izquierda' }] },
  { id: 'escondida-izq', grupo: 'Puertas', nombre: 'Escondida a la izquierda', filas: [{ ...puerta('izquierda'), escondida: true }] },
  { id: 'escondida-der', grupo: 'Puertas', nombre: 'Escondida a la derecha', filas: [{ ...puerta('derecha'), escondida: true }] },
  { id: 'escondidas-2', grupo: 'Puertas', nombre: '2 escondidas', filas: [{ tipo: 'puerta_doble', hojas: 2, bisagra: 'izquierda', escondida: true }] },
  { id: 'rincon-2', grupo: 'Puertas', nombre: 'Esquina: puerta + placa fija, 2 repisas extraíbles por lado', rincon: 2, filas: [puerta('derecha')] },
  { id: 'rincon-3', grupo: 'Puertas', nombre: 'Esquina: puerta + placa fija, 3 repisas extraíbles por lado', rincon: 3, filas: [puerta('derecha')] },
  { id: 'rincon-lat-2', grupo: 'Puertas', nombre: 'Esquina: 2 carros en L (el de atrás arrastra al de adelante)', rincon: 2, lateral: true, filas: [puerta('derecha')] },
  { id: 'abatible-arriba', grupo: 'Puertas', nombre: 'Abatible hacia arriba', filas: [puerta('arriba')] },
  { id: 'abatible-abajo', grupo: 'Puertas', nombre: 'Abatible hacia abajo', filas: [puerta('abajo')] },
  { id: 'abierto-1', grupo: 'Abiertos', nombre: 'Abierto con 1 repisa', filas: [{ tipo: 'abierto', repisas: 1 }] },
  { id: 'abierto-2', grupo: 'Abiertos', nombre: 'Abierto con 2 repisas', filas: [{ tipo: 'abierto', repisas: 2 }] },
  { id: 'largo-puerta', grupo: 'Largos (todo el alto)', nombre: 'Puerta larga', largo: true, ancho: 15, filas: [puerta('izquierda')] },
  { id: 'largo-hueco', grupo: 'Largos (todo el alto)', nombre: 'Hueco largo', largo: true, ancho: 15, filas: [{ tipo: 'abierto', repisas: 2 }] },
  { id: 'largo-tablas', grupo: 'Largos (todo el alto)', nombre: 'Cajón de tablas', largo: true, ancho: 15, filas: [{ tipo: 'cajon', caja: 'tablas' }] },
  { id: 'largo-especiero', grupo: 'Largos (todo el alto)', nombre: 'Especiero', largo: true, ancho: 15, filas: [{ tipo: 'cajon', caja: 'especiero' }] },
];

const r1 = (v) => Math.round(v * 10) / 10;
// Las filas de un set para una sección de ese alto, o null si no caben (mínimo 10 cm cada una)
// (una sección guardada trae «peso»: lo que queda se reparte en esa proporción)
export function filasDeSet(set, alto) {
  const fijo = set.filas.reduce((s, f) => s + (f.alto || 0), 0), libres = set.filas.reduce((s, f) => s + (f.alto ? 0 : f.peso || 1), 0);
  const filas = set.filas.map(({ peso, ...f }) => ({ ...f, alto: f.alto || r1(((alto - fijo) * (peso || 1)) / libres) }));
  filas[filas.length - 1].alto = r1(alto - filas.slice(0, -1).reduce((s, f) => s + f.alto, 0)); // la de abajo cierra exacto
  return filas.some((f) => f.alto < MIN_FILA - .05) ? null : filas;
}
export const altoMinimo = (set) => Math.max(set.medidas?.alto?.min || 0, set.filas.reduce((s, f) => s + (f.alto || MIN_FILA), 0));

// Silueta de frente (SVG): lo que se ve del set. Las líneas punteadas se juntan en el lado de las bisagras.
const l = (x1, y1, x2, y2, c = 'tirador') => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const apertura = (p) => `<polyline class="apertura" points="${p.map((q) => q.join(',')).join(' ')}"/>`;
export function silueta(set) {
  const A = 56, W = set.largo ? 19 : A, H = 70, filas = filasDeSet(set, H) || set.filas.map((f) => ({ ...f, alto: H / set.filas.length }));
  if (set.rincon) { // placa fija (con su cruz) a la izquierda y la puerta de 180° a la derecha, con las repisas que salen
    const x1 = A / 2 - .5, x2 = A / 2 + .5, m = H / 2; let r = `<rect class="frente" x="1" y="1" width="${x1 - 1}" height="${H - 2}"/>` + l(1, 1, x1, H - 1, 'bolsillo') + l(x1, 1, 1, H - 1, 'bolsillo');
    r += `<rect class="frente" x="${x2}" y="1" width="${A - x2 - 1}" height="${H - 2}"/>` + apertura([[A - 1, 1], [x2, m], [A - 1, H - 1]]) + l(A - 5, m - 7, A - 5, m + 7);
    for (let i = 1; i <= set.rincon; i++) r += l(x2 + 3, (H * i) / (set.rincon + 1), A - 8, (H * i) / (set.rincon + 1), 'repisa');
    return `<svg viewBox="0 0 ${A} ${H}" aria-hidden="true">${r}</svg>`;
  }
  let s = filasSvg(filas, W);
  if (set.largo) s += `<rect class="resto" x="${W + 1}" y="1" width="${A - W - 2}" height="${H - 2}"/>`; // lo demás se angosta
  return `<svg viewBox="0 0 ${A} ${H}" aria-hidden="true">${s}</svg>`;
}
// Las filas de una columna de W de ancho, con su alto en las mismas unidades
function filasSvg(filas, W) {
  let y = 0, s = ''; const t8 = Math.min(8, W / 4);
  for (const f of filas) {
    const a = y + 1, b = y + f.alto - 1, m = (a + b) / 2, v7 = Math.min(7, (b - a) / 4);
    const hoja = (x0, x1, bis) => {
      const xm = (x0 + x1) / 2, t7 = Math.min(7, (x1 - x0) / 4);
      s += `<rect class="frente" x="${x0}" y="${a}" width="${x1 - x0}" height="${b - a}"/>`;
      if (bis === 'arriba') s += apertura([[x0, b], [xm, a], [x1, b]]) + l(xm - t7, b - 4, xm + t7, b - 4);
      else if (bis === 'abajo') s += apertura([[x0, a], [xm, b], [x1, a]]) + l(xm - t7, a + 4, xm + t7, a + 4);
      else if (bis === 'derecha') s += apertura([[x0, a], [x1, m], [x0, b]]) + l(x0 + 4, m - v7, x0 + 4, m + v7);
      else s += apertura([[x1, a], [x0, m], [x1, b]]) + l(x1 - 4, m - v7, x1 - 4, m + v7);
    };
    if (f.escondida) { // la puerta y, junto a sus bisagras, la línea del bolsillo con la flecha hacia adentro
      const lados = f.tipo === 'puerta_doble' ? ['izquierda', 'derecha'] : [f.bisagra];
      if (lados.length > 1) { hoja(1, W / 2 - .5, 'izquierda'); hoja(W / 2 + .5, W - 1, 'derecha'); } else hoja(1, W - 1, f.bisagra);
      for (const q of lados) { const x = q === 'derecha' ? W - 8 : 8, s1 = q === 'derecha' ? 1 : -1; s += l(x, a + 2, x, b - 2, 'bolsillo') + `<polyline class="flecha" points="${x - s1 * 9},${a + 9} ${x - s1 * 3},${a + 9} ${x - s1 * 6},${a + 6} ${x - s1 * 3},${a + 9} ${x - s1 * 6},${a + 12}"/>`; }
    } else if (f.caja === 'tachos') { // frente liso con 2 tachos uno tras otro (en la silueta, uno sobre otro)
      s += `<rect class="frente" x="1" y="${a}" width="${W - 2}" height="${b - a}"/>${l(W / 2 - 8, a + 5, W / 2 + 8, a + 5)}<rect class="hueco" x="${W / 2 - 16}" y="${a + 12}" width="32" height="${(b - a - 20) / 2}"/><rect class="hueco" x="${W / 2 - 16}" y="${a + 14 + (b - a - 20) / 2}" width="32" height="${(b - a - 20) / 2}"/>`;
    } else if (f.caja === 'basurero') { // frente liso y, detrás, los 2 tarros (más grande atrás)
      s += `<rect class="frente" x="1" y="${a}" width="${W - 2}" height="${b - a}"/>${l(W / 2 - 8, a + 5, W / 2 + 8, a + 5)}<rect class="hueco" x="${W / 2 - 14}" y="${a + 12}" width="17" height="${b - a - 18}"/><rect class="hueco" x="${W / 2 + 4}" y="${a + 12}" width="10" height="${b - a - 18}"/>`;
    } else if (f.caja === 'tablas' || f.caja === 'especiero') { // frente alto con tirador vertical; atrás, travesaños o repisas
      s += `<rect class="frente" x="1" y="${a}" width="${W - 2}" height="${b - a}"/>${l(W / 2, a + 6, W / 2, a + 22)}`;
      for (const q of f.caja === 'especiero' ? [.36, .66, .96] : [.5, .96]) s += l(3, a + (b - a) * q - 2, W - 3, a + (b - a) * q - 2, 'repisa');
    } else if (f.tipo === 'cajon') s += `<rect class="frente" x="1" y="${a}" width="${W - 2}" height="${b - a}"/>${l(W / 2 - t8, a + Math.min(5, (b - a) / 2), W / 2 + t8, a + Math.min(5, (b - a) / 2))}`;
    else if (f.tipo === 'puerta_doble') { hoja(1, W / 2 - .5, 'izquierda'); hoja(W / 2 + .5, W - 1, 'derecha'); }
    else if (f.tipo === 'puerta') hoja(1, W - 1, f.bisagra);
    else { s += `<rect class="hueco" x="1" y="${a}" width="${W - 2}" height="${b - a}"/>`; for (let i = 1; i <= f.repisas; i++) s += l(1, a + ((b - a) * i) / (f.repisas + 1), W - 1, a + ((b - a) * i) / (f.repisas + 1), 'repisa'); }
    y += f.alto;
  }
  return s;
}
// Silueta de un módulo predefinido: sus columnas de frente, a escala, con su zócalo
export function siluetaModulo(columnas, ancho, alto, zocalo = 0) {
  const k = Math.min(76 / ancho, 70 / alto), W = ancho * k, H = alto * k; let x = 0;
  const cols = columnas.map((c) => { const w = c.ancho * k, g = `<g transform="translate(${x.toFixed(1)} 0)">${filasSvg(c.frentes.map((f) => ({ ...f, alto: f.alto * k })), w)}</g>`; x += w; return g; }).join('');
  return `<svg viewBox="${(W - 78) / 2} ${H - 71} 78 72" aria-hidden="true">${cols}${zocalo ? `<rect class="hueco" x="3" y="${H - zocalo * k}" width="${W - 6}" height="${zocalo * k}"/>` : ''}</svg>`;
}
