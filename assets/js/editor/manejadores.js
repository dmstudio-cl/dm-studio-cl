// Qué se puede extruir según lo elegido (dueño, 2026-11-29, como en Shapr3D): cada «manejador» es una flecha sobre una
// cara. Costados, techo y base cambian la medida del mueble; una puerta o un cajón, su columna o su fila; trasera, placa
// y repisa, solo esa pieza; en el esquinero, el largo y el fondo de cada lado y sus puertas laterales.
// Cada manejador: { id, m, c: punto [x, y, z] en cm del mundo, n: hacia dónde crece, titulo, texto, valor, signo (si
// arrastrar hacia afuera sube o baja el valor), poner(mueble, valor), soloFlecha (la medida ya se ve en las cotas) }.
import { girar, celdas, cuerpoDe, fondoTotal, cajaPieza, recorteDe, margenPieza, admiteRecorte, cubiertaDe, marcoZocalo, CT } from './modelo.js';
import { ubicar, filaQueCambia, altoMinimoFila } from './secciones.js';
import { geoEsquinero, frentesEsquinero, hojasEditables, vuelosEsquinero, puntaLibre } from './esquinero.js';
import { frenteCajonEnUnion } from './union.js';

const r1 = (v) => Math.round(v * 10) / 10;
const cm = (v) => `${r1(v)}`.replace('.', ',');
const MIN = 5; // alto o ancho mínimo de una sección (cm)

// ed = { modelo(), campo(m, clave, valor, seccion), aMano(m), aviso(texto) }
export function manejadores(m, sel, ed) {
  if (!m || !sel || m.artefacto) return [];
  const rot = +m.rotacion || 0, E = +m.elevacion || 0, out = [];
  const punto = (x, y, z) => { const [dx, dz] = girar(x, z, rot); return [+m.x + dx, E + y, +m.z + dz]; };
  const dir = (x, y, z) => { const [dx, dz] = girar(x, z, rot); return [dx, y, dz]; };
  // desde (opcional): punto del borde del mueble; se dibuja la cota entre ese punto y la flecha
  const mas = (id, c, n, nombre, valor, poner, extra = {}) => out.push({ id, m: m.id, c: punto(...c), n: dir(...n), titulo: `${nombre} (cm)`, texto: `${nombre.toLowerCase()} ${cm(valor)}`, valor: r1(valor), signo: 1, poner, ...extra, ...(extra.desde ? { desde: punto(...extra.desde) } : {}) });
  const correr = (x, dxl, dzl) => { const [dx, dz] = girar(dxl, dzl, +x.rotacion || 0); x.x = r1(+x.x + dx); x.z = r1(+x.z + dz); };

  // ----- trasera, placa o repisa: solo esa pieza (medida propia, m.recortes)
  const clave = sel.tipo === 'placa' ? `placa|${sel.id}` : sel.tipo === 'pieza' && /^fondo/.test(sel.p) ? `cuerpo|${sel.p}` : sel.tipo === 'repisa' ? `f|${sel.col}|${sel.fila}|rep|${sel.i}` : null;
  if (clave) {
    if (!admiteRecorte(clave)) return [];
    const base = cajaPieza(m, clave); if (!base) return [];
    const r = recorteDe(m, clave) || {}, q = (l) => r[l] || 0;
    const c = { x0: base.x0 + q('izq'), x1: base.x1 - q('der'), y0: base.y0 + q('inf'), y1: base.y1 - q('sup'), z0: base.z0 + q('atras'), z1: base.z1 - q('frente') };
    const med = [c.x1 - c.x0, c.y1 - c.y0, c.z1 - c.z0], grosor = med.indexOf(Math.min(...med));
    const mx = (c.x0 + c.x1) / 2, my = (c.y0 + c.y1) / 2, mz = (c.z0 + c.z1) / 2;
    const lados = { izq: [0, [c.x0, my, mz], [-1, 0, 0], 0], der: [0, [c.x1, my, mz], [1, 0, 0], 0], inf: [1, [mx, c.y0, mz], [0, -1, 0], 1], sup: [1, [mx, c.y1, mz], [0, 1, 0], 1], atras: [2, [mx, my, c.z0], [0, 0, -1], 2], frente: [2, [mx, my, c.z1], [0, 0, 1], 2] };
    const cuales = sel.tipo === 'repisa' ? ['izq', 'der', 'frente'] : Object.keys(lados).filter((l) => lados[l][0] !== grosor);
    const nombres = { izq: 'Espacio izquierdo', der: 'Espacio derecho', inf: 'Espacio abajo', sup: 'Espacio arriba', atras: 'Espacio atrás', frente: 'Espacio adelante' };
    for (const l of cuales) {
      const [eje, p, n] = lados[l];
      mas(`rec-${l}`, p, n, nombres[l], q(l), (x, v) => {
        const M = margenPieza(x, clave)[l], nuevo = r1(v);
        if (nuevo < -M - .05) return ed.aviso(M > 0 ? `Por ese lado puede crecer como máximo ${cm(M)} cm.` : 'Por ese lado no puede crecer: ya llega a la medida del mueble o topa con otra pieza.');
        if (med[eje] + q(l) - nuevo < 2) return ed.aviso('La pieza no puede quedar bajo 2 cm.');
        const rr = { ...(x.recortes?.[clave] || {}), [l]: nuevo }; for (const k of Object.keys(rr)) if (!+rr[k]) delete rr[k];
        x.recortes = { ...(x.recortes || {}), [clave]: rr };
        if (!Object.keys(rr).length) delete x.recortes[clave];
        if (!Object.keys(x.recortes).length) delete x.recortes;
      }, { signo: -1, soloFlecha: sel.tipo !== 'repisa' });
    }
    return out;
  }

  if (m.tipo === 'esquinero') { delEsquinero(m, sel, ed, mas); return out; }

  const W = +m.ancho, H = +m.alto, D = fondoTotal(m), Z = m.tipo === 'aereo' ? 0 : +m.zocalo || 0, elevado = E > 0;
  // ----- cubierta: sus 4 vuelos
  if (sel.tipo === 'cubierta') {
    if (!m.cubierta) return [];
    const cb = cubiertaDe(m), xm = (cb.x0 + cb.x1) / 2, zm = (cb.z0 + cb.z1) / 2, y = H + CT / 2;
    for (const [l, c, desde, n, nombre] of [['frente', [xm, y, cb.z1], [xm, y, D], [0, 0, 1], 'Vuelo adelante'], ['atras', [xm, y, cb.z0], [xm, y, 0], [0, 0, -1], 'Vuelo atrás'], ['izq', [cb.x0, y, zm], [0, y, zm], [-1, 0, 0], 'Vuelo izquierdo'], ['der', [cb.x1, y, zm], [W, y, zm], [1, 0, 0], 'Vuelo derecho']])
      mas(`vuelo-${l}`, c, n, nombre, cb.v[l], (x, v) => { x[`vuelo_${l}`] = Math.max(0, Math.min(150, r1(v))); }, { desde, texto: `sale ${cm(cb.v[l])}` });
    return out;
  }
  // ----- zócalo: su alto y cuánto entra en cada lado
  if (sel.tipo === 'zocalo') {
    if (!(Z > 0)) return [];
    const z = marcoZocalo(m), xm = (z.x0 + z.x1) / 2, zm = (z.z0 + z.z1) / 2;
    mas('zoc-alto', [xm, Z, z.z1], [0, 1, 0], 'Alto del zócalo', Z, (x, v) => ed.campo(x, 'zocalo', r1(v)));
    for (const [k, valor, c, n, nombre] of [['zocalo_retiro', z.frente, [xm, Z / 2, z.z1], [0, 0, 1], 'Retiro del frente'], ['zocalo_izq', z.izq, [z.x0, Z / 2, zm], [-1, 0, 0], 'Retiro izquierdo'], ['zocalo_der', z.der, [z.x1, Z / 2, zm], [1, 0, 0], 'Retiro derecho']])
      mas(k, c, n, nombre, valor, (x, v) => ed.campo(x, k, Math.max(0, r1(v))), { signo: -1 });
    return out;
  }
  // ----- puerta, cajón o hueco: su columna y su fila
  if (sel.tipo === 'frente') {
    const celda = celdas(m).find((k) => k.col === sel.col && k.fila === sel.fila), u = ubicar(m, sel.col, sel.fila); if (!celda || !u) return [];
    const cu = cuerpoDe(m), z = (cu.dz || 0) + fondoTotal(cu.m) + .4, x0 = cu.dx + celda.x0, x1 = cu.dx + celda.x1, y0 = cu.dy + celda.y0, y1 = cu.dy + celda.y1;
    const columnas = u.padre ? u.padre.columnas : m.columnas, n = u.padre ? u.parte : sel.col, ancho = +columnas[n].ancho;
    const F = filaQueCambia(m, sel.col, sel.fila), alto = +F.frente.alto; // si ocupa toda su parte, manda la fila que la contiene
    const fila = (lado) => (x, v) => { // la fila vecina cede el alto; en el borde del mueble, crece el mueble
      const q = ubicar(x, sel.col, F.id), f = q.frente, d = r1(v) - +f.alto, j = q.i + (lado === 'sup' ? -1 : 1), vec = q.frentes[j];
      if (v < altoMinimoFila(f, MIN) - .05) return ed.aviso(`Una sección mide al menos ${MIN} cm.`);
      if (vec) { if (+vec.alto - d < altoMinimoFila(vec, MIN) - .05) return ed.aviso(`La sección vecina quedaría con menos de ${MIN} cm.`); f.alto = r1(v); vec.alto = r1(+vec.alto - d); return undefined; }
      f.alto = r1(v); x.alto = r1(+x.alto + d); if (lado === 'inf') x.elevacion = Math.max(0, r1((+x.elevacion || 0) - d));
      return undefined;
    };
    const columna = (lado) => (x, v) => {
      const q = ubicar(x, sel.col, sel.fila), cols = q.padre ? q.padre.columnas : x.columnas, k = q.padre ? q.parte : sel.col, d = v - +cols[k].ancho, j = k + (lado === 'der' ? 1 : -1), vec = cols[j];
      if (v < MIN) return ed.aviso(`Una sección mide al menos ${MIN} cm.`);
      if (vec && +vec.ancho - d < MIN) return ed.aviso(`La sección vecina quedaría con menos de ${MIN} cm.`);
      ed.aMano(x); cols[k].ancho = v;
      if (vec) vec.ancho = +vec.ancho - d;
      else { x.ancho = r1(+x.ancho + d); if (lado === 'izq') correr(x, -d, 0); }
      return undefined;
    };
    const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    // en el borde de una fila partida no hay vecina propia: esa flecha no se ofrece
    if (F.i > 0 || !F.padre) mas('fila-sup', [xm, y1, z], [0, 1, 0], 'Alto', alto, fila('sup'));
    if (F.i < F.frentes.length - 1 || (!F.padre && elevado)) mas('fila-inf', [xm, y0, z], [0, -1, 0], 'Alto', alto, fila('inf'));
    if (n > 0 || !u.padre) mas('col-izq', [x0, ym, z], [-1, 0, 0], 'Ancho', ancho, columna('izq'));
    if (n < columnas.length - 1 || !u.padre) mas('col-der', [x1, ym, z], [1, 0, 0], 'Ancho', ancho, columna('der'));
    return out;
  }
  // ----- el mueble, o una pieza que le da su medida
  const lados = {
    der: () => mas('ancho-der', [W, H / 2, D / 2], [1, 0, 0], 'Ancho', W, (x, v) => ed.campo(x, 'ancho', r1(v))),
    izq: () => mas('ancho-izq', [0, H / 2, D / 2], [-1, 0, 0], 'Ancho', W, (x, v) => { const antes = +x.ancho; ed.campo(x, 'ancho', r1(v)); correr(x, -(+x.ancho - antes), 0); }),
    sup: () => mas('alto-sup', [W / 2, H, D / 2], [0, 1, 0], 'Alto', H, (x, v) => ed.campo(x, 'alto', r1(v))),
    inf: () => elevado && mas('alto-inf', [W / 2, 0, D / 2], [0, -1, 0], 'Alto', H, (x, v) => { const antes = +x.alto; ed.campo(x, 'alto', r1(v)); x.elevacion = Math.max(0, r1((+x.elevacion || 0) - (+x.alto - antes))); }),
    frente: () => mas('fondo', [W / 2, H * .3, D], [0, 0, 1], 'Fondo', +m.profundidad, (x, v) => { if (v < 10) return ed.aviso('Fondo mínimo: 10 cm.'); ed.campo(x, 'profundidad', r1(v)); return undefined; }),
  };
  const por = { modulo: ['izq', 'der', 'sup', 'inf', 'frente'], cuerpo: ['izq', 'der', 'sup', 'inf', 'frente'], soporte: ['izq', 'der'],
    pieza: { izq: ['izq', 'sup', 'frente'], der: ['der', 'sup', 'frente'], techo: ['sup', 'frente'], piso: ['frente', 'izq', 'der'] }[sel.p] };
  for (const l of por[sel.tipo] || []) lados[l]();
  return out;
}

// Cubierta del esquinero: cuánto sale del frente de cada lado y de las puntas sin otro mueble pegado
function vuelosDelEsquinero(m, mas) {
  if (!m.cubierta || m.aereo) return;
  const cu = cuerpoDe(m), g = geoEsquinero(cu.m), u = vuelosEsquinero(m), { T, H, W, L, fa, xb, izq } = g, y = H + CT / 2, s = izq ? 1 : -1;
  const P = (x, z) => [cu.dx + g.X(x), cu.dy + y, (cu.dz || 0) + z];
  const vuelo = (id, c, desde, n, nombre, valor, campo) => mas(id, c, n, nombre, valor, (x, v) => { x[campo] = Math.max(0, Math.min(150, r1(v))); }, { desde, texto: `sale ${cm(valor)}` });
  const xa = xb * .45, zb = fa + (L - fa) * .6;
  vuelo('vuelo-a', P(xa, fa + T + u.a), P(xa, fa + T), [0, 0, 1], 'Vuelo del frente, lado 1', u.a, 'vuelo_a');
  vuelo('vuelo-b', P(xb - T - u.b, zb), P(xb - T, zb), [s, 0, 0], 'Vuelo del frente, lado 2', u.b, 'vuelo_b');
  vuelo('vuelo-atras-a', P(xa, -u.atrasA), P(xa, 0), [0, 0, -1], 'Vuelo atrás, lado 1', u.atrasA, 'vuelo_atras_a');
  vuelo('vuelo-atras-b', P(W + u.atrasB, zb), P(W, zb), [-s, 0, 0], 'Vuelo atrás, lado 2', u.atrasB, 'vuelo_atras_b');
  if (puntaLibre(m, 'a')) vuelo('vuelo-fin-a', P(-u.finA, fa / 2), P(0, fa / 2), [s, 0, 0], 'Vuelo de la punta, lado 1', u.finA, 'vuelo_fin_a');
  if (puntaLibre(m, 'b')) vuelo('vuelo-fin-b', P((xb + W) / 2, L + u.finB), P((xb + W) / 2, L), [0, 0, 1], 'Vuelo de la punta, lado 2', u.finB, 'vuelo_fin_b');
}
// Esquinero: largo y fondo de cada lado, alto, y las puertas laterales (borde de afuera = largo del lado; borde hacia el
// rincón en el space corner = frente del cajón)
function delEsquinero(m, sel, ed, mas) {
  if (!['modulo', 'cuerpo', 'esq', 'pieza', 'soporte', 'cubierta', 'zocalo', 'frente'].includes(sel.tipo)) return;
  if (sel.tipo === 'cubierta') { vuelosDelEsquinero(m, mas); return; }
  const cu = cuerpoDe(m), g = geoEsquinero(cu.m), { T, H, fa, xb, L, W, izq } = g, s = izq ? 1 : -1; // s: hacia la punta del lado 1
  const P = (x, y, z) => [cu.dx + g.X(x), cu.dy + y, (cu.dz || 0) + z];
  // la hoja elegida se recuerda por su lado: al cambiar medidas una puerta puede dividirse en 2 y correr los números
  let hoja = null;
  if (sel.tipo === 'esq' && sel.hoja != null) {
    const frs = frentesEsquinero(cu.m, g), f = frs[sel.hoja];
    if (!sel.cual && f) sel.cual = { lado: f.lado, clase: f.clase, central: !!f.central };
    const c = sel.cual, es = (x) => x && c && x.lado === c.lado && x.clase === c.clase && !!x.central === c.central;
    hoja = es(f) ? f : frs.find(es) || null;
  }
  if (hoja && hoja.clase === 'puerta') {
    const A = hoja.lado === 'A', ym = (hoja.y0 + hoja.y1) / 2, l = A ? 'a' : 'b';
    const fin = (e) => (A ? P(e, ym, fa + T + .4) : P(xb - T - .4, ym, e));
    const nFuera = A ? [s, 0, 0] : [0, 0, 1], nDentro = nFuera.map((v) => -v);
    const cajon = (quien, id) => { // el frente del cajón de ese esquinero: si crece, la puerta se achica
      const o = quien === m.id ? m : ed.modelo().modulos.find((x) => x.id === quien); if (!o) return;
      return { valor: geoEsquinero(o).ld, poner: (x, v) => { const t = x.id === quien ? x : ed.modelo().modulos.find((y) => y.id === quien); const no = frenteCajonEnUnion(ed.modelo(), t, v); return no ? ed.aviso(no) : undefined; }, id };
    };
    if (hoja.central) { // puerta compartida: cada borde es la diagonal de uno de los 2 esquineros
      const propio = cajon(m.id, 'cajon-propio'), otro = cajon(m.union.con, 'cajon-otro');
      const dos = String(m.union_hojas) === '2', mia = hoja.bisagra === (A ? 's1' : 's0'); // con 2 puertas, cada una toca una sola diagonal
      if (propio && (!dos || mia)) mas(propio.id, fin(A ? hoja.s1 : hoja.s0), nDentro, 'Frente del cajón', propio.valor, propio.poner, { signo: -1 });
      if (otro && (!dos || !mia)) mas(otro.id, fin(A ? hoja.s0 : hoja.s1), nFuera, 'Frente del cajón del otro', otro.valor, otro.poner, { signo: -1 });
      return;
    }
    const he = hojasEditables(cu.m, g);
    if (he && !he.iguales) mas(`hoja-${l}`, fin(A ? hoja.s0 : hoja.s1), nFuera, 'Puerta lateral', hoja.corte, (x, v) => ed.campo(x, `esq_hoja_${l}`, r1(v)));
    if (g.sol === '3') { const c = cajon(m.id, 'cajon-propio'); mas(c.id, fin(A ? hoja.s1 : hoja.s0), nDentro, 'Frente del cajón', c.valor, c.poner, { signo: -1 }); }
  }
  if (!hoja) {
    mas('lado-1', P(0, H / 2, fa / 2), [s, 0, 0], 'Lado 1', +m.ancho, (x, v) => ed.campo(x, 'ancho', r1(v)));
    mas('lado-2', P(W - g.fb / 2, H / 2, L), [0, 0, 1], 'Lado 2', +m.profundidad, (x, v) => ed.campo(x, 'profundidad', r1(v)));
    mas('alto-sup', P((xb + W) / 2, H, fa / 2), [0, 1, 0], 'Alto', H, (x, v) => ed.campo(x, 'alto', r1(v)));
    const fondo = (k, v, x) => { if (v < 20) return ed.aviso('Fondo mínimo del lado: 20 cm.'); ed.campo(x, k, r1(v)); return undefined; };
    if (m.union?.lado !== 'a') mas('fondo-1', P(xb * .35, H * .3, fa + T), [0, 0, 1], 'Fondo 1', fa, (x, v) => fondo('fondo_a', v, x)); // del lado compartido no: separaría los compartimentos
    if (m.union?.lado !== 'b') mas('fondo-2', P(xb - T, H * .3, fa + (L - fa) * .65), [s, 0, 0], 'Fondo 2', g.fb, (x, v) => fondo('fondo_b', v, x));
  }
}
