// Colores y materiales del modelo (fuera de la melamina de frentes). Se eligen de una paleta corta
// para que sea fácil de usar; se guardan en modelo.colores = { zocalo, cuerpo, costados, marco, hoja, lavaplatos, cocina }.
// 'frente' = igual a la melamina elegida.

export const PALETA = {
  zocalo: { titulo: 'Zócalo', def: 'grafito', opciones: {
    grafito: ['Gris grafito', '#3a3836'], negro: ['Negro', '#1d1c1b'], aluminio: ['Aluminio', 'linear-gradient(180deg, #cfd1d2, #9a9da0)'],
    blanco: ['Blanco', '#e9e6df'], frente: ['Igual a la melamina', null] } },
  cuerpo: { titulo: 'Interior y cuerpo', def: 'blanco', opciones: {
    blanco: ['Blanco', '#e9e6df'], gris: ['Gris claro', '#c9c7c2'], negro: ['Negro', '#2a2928'] } },
  costados: { titulo: 'Costados visibles', def: 'frente', opciones: {
    cuerpo: ['Como el cuerpo', null], frente: ['Igual a la melamina', null] } },
  marco: { titulo: 'Marcos de ventanas', def: 'blanco', opciones: {
    blanco: ['Blanco', '#e3e1dc'], negro: ['Negro', '#262526'], aluminio: ['Aluminio', '#b4b7b9'], madera: ['Madera', '#9b7650'],
    grafito: ['Grafito', '#4a4a4c'], bronce: ['Bronce', '#7a5a3a'], champagne: ['Champagne', '#c9b48e'] } },
  hoja: { titulo: 'Puertas de muro', def: 'madera', opciones: {
    madera: ['Madera clara', '#b49a78'], roble: ['Roble', '#a57c4f'], nogal: ['Nogal', '#6e4b33'], wengue: ['Wengué', '#3e2d24'],
    blanca: ['Blanca', '#e7e4de'], hueso: ['Hueso', '#d9d2c3'], gris: ['Gris', '#8d8a85'], grafito: ['Grafito', '#4a4a4c'], negra: ['Negra', '#2b2a29'],
    verde: ['Verde salvia', '#8a9a83'], azul: ['Azul petróleo', '#2f4a57'], terracota: ['Terracota', '#a65a3e'] } },
  lavaplatos: { titulo: 'Lavaplatos', def: 'acero', opciones: {
    acero: ['Acero inoxidable', '#b9bdc0'], negro: ['Negro (granito)', '#2b2b2d'], blanco: ['Blanco (granito)', '#e6e3dd'] } },
  cocina: { titulo: 'Cocina y encimeras', def: 'acero', opciones: {
    acero: ['Acero inoxidable', '#b9bdc0'], negro: ['Negra', '#232325'], blanco: ['Blanca', '#e6e3dd'] } },
};

// Una sola melamina blanca (dueño, 2026-11-30): la Blanca Clásica. Las otras blancas ya no se ofrecen y lo que las usaba
// pasa a ella, igual que el antiguo color básico «Blanco» sobre una pieza (los colores son solo referencia visual).
export const BLANCA = 'blanca-clasica';
export const RETIRADAS = new Set(['blanco-softwood', 'blanco-alto-brillo', 'blanca-premium']);
export const aMelamina = (v) => {
  if (v === 'color:#f2f0eb') return BLANCA;
  const [, antes = '', id] = /^(liston:|durolac:)?(.*)$/.exec(String(v ?? ''));
  return RETIRADAS.has(id) ? antes + BLANCA : v;
};
// materiales de un mueble al día (el pino pintado del zócalo se deja como está)
export const sinColoresViejos = (mats) => (mats ? Object.fromEntries(Object.entries(mats).map(([k, v]) => [k, k === 'zocalo' && String(v).startsWith('color:') ? v : aMelamina(v)])) : mats);

// Pinturas y tintes sobre las piezas de pino (dueño, 2026-12-10): se cobran. El tono de una madera es tinte, el blanco es
// su pintura blanca y cualquier otro color es pintura acrílica. «Madera natural» y «Madera oscura» son solo referencia.
const REFERENCIA = new Set(['color:#a97d4d', 'color:#6b4a2e']);
export function acabadoDe(mid, mel = globalThis.window?.MELAMINAS || []) {
  if (!String(mid || '').startsWith('color:') || REFERENCIA.has(mid)) return null;
  const hex = mid.slice(6).toLowerCase();
  if (hex === '#f4f2ee' || hex === '#f2f0eb') return 'blanca';
  return mel.some((x) => x.tipo === 'madera' && !x.marca && String(x.hex).toLowerCase() === hex) ? 'tinta' : 'acrilica';
}

export const colorDe = (c, k) => (PALETA[k].opciones[c?.[k]] ? c[k] : PALETA[k].def);

// Materiales para dibujar(): fondos CSS de cada parte. frente = fondo CSS de la melamina elegida.
export function matsColores(c = {}, frente = '#cfc6b8') {
  const bg = (k) => { const v = colorDe(c, k); return v === 'frente' ? frente : PALETA[k].opciones[v][1]; };
  const cuerpo = bg('cuerpo');
  return {
    frente, cuerpo,
    zocalo: bg('zocalo'),
    costado: colorDe(c, 'costados') === 'frente' ? frente : cuerpo,
    marco: bg('marco'), hoja: bg('hoja'),
    lavaplatos: colorDe(c, 'lavaplatos'), cocina: colorDe(c, 'cocina'),
  };
}

// Fondo CSS de una cubierta del catálogo: su foto (si la tiene) sobre el color de respaldo. En el 3D la foto se repite cada 60 cm.
export const fondoCub = (c, tam = '60em 60em') => (!c ? null : c.imagen ? `url(${window.DM.base}/${String(c.imagen).replace(/^\//, '')}) center / ${tam}, ${c.color || '#cfc9bc'}` : c.color || null);
