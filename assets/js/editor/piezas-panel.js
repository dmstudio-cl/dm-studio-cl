// Lista de piezas del mueble en el panel (dueño, 2026-11-28): son las mismas piezas que van a corte (despiece.js). En
// cada fila: material (se toca para cambiarlo), medida final y de corte, sus 4 cantos (se toca un lado para su
// tapacanto) y, en las piezas que pueden variar (trasera, placas, repisas), su ancho y su alto.
import { bordesPieza, planoPieza } from './despiece.js';
import { claveDePieza, admiteRecorte } from './modelo.js';

const cm = (v) => `${Math.round(v * 10) / 10}`.replace('.', ',');
const corto = (n) => String(n).split(' · ')[0].replace(/\s*\([^)]*\)/g, '').replace(/^Caja de cajón: /, 'Cajón: ');
export const NOMBRE_BORDE = { sup: 'arriba', inf: 'abajo', izq: 'izquierdo', der: 'derecho', frente: 'del frente', atras: 'de atrás' };
// Lado por el que se achica al escribir el ancho o el alto de una pieza
export const ladosLibres = (m, p) => { const pl = planoPieza(m, p); return { ancho: pl === 'zy' ? 'frente' : 'der', alto: pl === 'xz' ? 'frente' : 'inf' }; };

// ayuda = { esc, esfera(mid), nombre(mid), elegida: clave de la pieza seleccionada }
export function bloquePiezas(m, piezas, ayuda) {
  const mias = piezas.filter((p) => p.m === m.id); if (!mias.length) return '';
  const grupos = new Map();
  for (const p of mias) {
    const firma = JSON.stringify([p.k, p.hoja ?? null, corto(p.nombre), p.ancho, p.alto, p.material, p.cantos]);
    const g = grupos.get(firma); if (g) g.n++; else grupos.set(firma, { p, n: 1 });
  }
  const { esc } = ayuda;
  const filas = [...grupos.values()].map(({ p, n }) => {
    const clave = claveDePieza(p.k), tablero = p.tipo === 'tablero', ch = p.tipo === 'cholguan', pino = p.tipo === 'pino';
    const mid = ch ? String(p.material).replace('cholguan:', '') : p.material;
    const nombreMat = pino ? (p.color ? `Pino · ${ayuda.nombre(p.color)}` : 'Pino tapa') : `${ch ? 'Cholguán ' : ''}${ayuda.nombre(mid)}`;
    const medida = `${cm(p.ancho)} × ${cm(p.alto)} cm`;
    const corte = p.corte && (Math.abs(p.corte.ancho - p.ancho) > .01 || Math.abs(p.corte.alto - p.alto) > .01) ? `corte ${cm(p.corte.ancho)} × ${cm(p.corte.alto)}` : '';
    const bordes = tablero ? bordesPieza(m, p, ayuda.general) : null;
    // dibujo de la pieza: arriba y abajo son los 2 cantos del ancho; los de los lados, los del alto
    const canto = (b, pos) => `<button type="button" class="c ${pos}${b.lleva ? ' lleva' : ''}${b.mid ? ' propio' : ''}" data-pzc="${esc(b.clave)}" title="Canto ${NOMBRE_BORDE[b.lado]}${b.mid ? `: ${esc(ayuda.nombre(b.mid))}` : b.lleva ? `: tapacanto de ${`${b.mm}`.replace('.', ',')} mm` : ': sin tapacanto'} · tocar para cambiar" aria-label="Canto ${NOMBRE_BORDE[b.lado]}"${b.mid ? ` style="${ayuda.esfera(b.mid)}"` : ''}></button>`;
    const dib = bordes ? `<div class="ed-pz-cantos">${canto(bordes[0], 't')}${canto(bordes[1], 'b')}${canto(bordes[2], 'l')}${canto(bordes[3], 'r')}</div>` : '';
    const medidas = admiteRecorte(clave) ? `<div class="ed-pz-med">${['ancho', 'alto'].map((e) => `<label>${e === 'alto' && planoPieza(m, p) === 'xz' ? 'fondo' : e}<input type="number" step="0.1" min="2" value="${Math.round(p[e] * 10) / 10}" data-pzd="${e}" data-pzk="${esc(clave)}" data-antes="${p[e]}"></label>`).join('')}</div>` : '';
    return `<li class="ed-pz${ayuda.elegida === clave ? ' sel' : ''}">
      <button type="button" class="ed-pz-mat" data-pzm="${esc(clave)}" title="Cambiar el material"><i class="ed-esfera" style="${ayuda.esfera(pino ? p.color || 'color:#c8a878' : mid)}"></i></button>
      <div class="ed-pz-txt" data-pzs="${esc(p.k)}"><b>${n > 1 ? `${n} × ` : ''}${esc(corto(p.nombre))}${p.hoja != null && n === 1 ? ` ${p.hoja + 1}` : ''}</b>
        <span>${medida}</span>${corte ? `<small>${corte}</small>` : ''}<small>${esc(nombreMat)}</small></div>
      ${dib}${medidas}</li>`;
  }).join('');
  return `<div class="ed-piezas"><p class="sub">Piezas que van a corte · ${mias.length}</p><ul>${filas}</ul>
    <p class="ed-ayuda">Medidas finales en cm (el corte descuenta el tapacanto). Toca la esfera para cambiar el material, o un lado del dibujo para su tapacanto.</p></div>`;
}
