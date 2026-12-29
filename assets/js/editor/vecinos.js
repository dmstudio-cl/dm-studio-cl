// Vecinos del esquinero (dueño, 2026-11-24/26): pegar los basales agrupados a los laterales del esquinero y reacomodar
// la cocina al cambiar el tipo de esquina. Lo usan el editor (al elegir el tipo), la publicación (una variante por tipo
// para el portal) y la elección del cliente (el editor la aplica sola). Funciones puras sobre el modelo que reciben.
import { girar, nuevoModulo, uid, cuerpoDe, celdas, apoyaRincon, ladoRincon, divisionesH, tablero, tiradorDef, esAbatible, MAX_HOJA_BRAZO, sinterizada, regruesoDe } from './modelo.js';
import { geoEsquinero, medidasSugeridas, ORDEN_SOLUCIONES, ORDEN_AEREO, solucionesQueCalzan, frentesEsquinero, luzRincon, PUERTA_DESDE } from './esquinero.js';
import { frentesFinales, frenteDe, esSub, reindexar } from './secciones.js';

const r1 = (v) => Math.round(v * 10) / 10;
const cm = (v) => `${r1(v)}`.replace('.', ',');

// Cambia el largo del lado 1 sin mover el rincón
export function anchoEsquinero(m, v) {
  if (m.esquina !== 'izq') { const [ux, uz] = girar(1, 0, +m.rotacion || 0), d = v - +m.ancho; m.x = r1(+m.x - d * ux); m.z = r1(+m.z - d * uz); }
  m.ancho = v;
}
// Al agrupar 1 esquinero con basales (dueño, 2026-11-24): cada basal se pega al lateral del esquinero que le toca, a
// 0 cm, con la espalda en su muro. El que mira hacia el mismo lado que el esquinero va junto al lado 1; el que está
// girado 90°, junto al lado 2. Devuelve cuántos movió.
export function pegarAlEsquinero(mods) {
  const esq = mods.filter((m) => m.tipo === 'esquinero'); if (esq.length !== 1) return 0;
  const e = esq[0], r = +e.rotacion || 0, W = +e.ancho, L = +e.profundidad, izq = e.esquina === 'izq';
  const mundo = (lx, lz) => { const [dx, dz] = girar(lx, lz, r); return [r1(+e.x + dx), r1(+e.z + dz)]; };
  let n = 0;
  delete e.vecino_a; delete e.vecino_b;
  for (const b of mods) {
    if (b.anexo?.esq === e.id) { // anexo (basal absorbido): va dentro del esquinero, en el extremo de su lado
      const wx = +b.ancho; b.zocalo = e.zocalo; b.alto = e.alto; b.anexo.bajo_cubierta = !!e.cubierta && !e.aereo; b.anexo.sin_regrueso = sinterizada(e) && !e.aereo ? regruesoDe(e) : 0;
      const cu = cuerpoDe(e), Wc = +cu.m.ancho, Lc = +cu.m.profundidad, en = (lx, lz) => mundo(lx + cu.dx, lz + cu.dz); // las secciones van en el cuerpo: corridas por las placas
      if (b.anexo.lado === 'a') { b.rotacion = r; [b.x, b.z] = en(izq ? Wc - wx : 0, 0); }
      else { b.rotacion = (r + (izq ? 90 : 270)) % 360; [b.x, b.z] = izq ? en(0, Lc) : en(Wc, Lc - wx); }
      n++; continue;
    }
    if (b === e || b.artefacto || b.tipo === 'esquinero' || (b.tipo === 'aereo') !== !!e.aereo) continue; // esquinero aéreo con aéreos; basal con basales
    if (e.aereo) b.elevacion = +e.elevacion || 0;
    const dr = ((((+b.rotacion || 0) - r) % 360) + 360) % 360, Wb = +b.ancho;
    if (Math.abs(dr) < 1 || Math.abs(dr - 360) < 1) { // lado 1: junto al muro de atrás
      [b.x, b.z] = mundo(izq ? W : -Wb, 0); e.vecino_a = true; n++;
    } else if (Math.abs(dr - 90) < 1 || Math.abs(dr - 270) < 1) { // lado 2: junto al muro del costado, mirando hacia adentro
      b.rotacion = (r + (izq ? 90 : 270)) % 360;
      [b.x, b.z] = izq ? mundo(0, L + Wb) : mundo(W, L); e.vecino_b = true; n++;
    }
  }
  return n;
}
// ----- Vecinos que se adaptan al esquinero (dueño, 2026-11-26) -----
// Al cambiar el tipo de esquina, el largo de cada muro (esquinero + basal agrupado a su lado) no cambia: el esquinero
// toma las medidas sugeridas del tipo nuevo y el basal absorbe la diferencia (sus puertas se vuelven a igualar).
// Mínimos del basal, por columna (dueño, 2026-11-26): cajones 30 cm; una columna de cajones que queda bajo 30 pasa a
// una puerta (1 hoja), que llega hasta 25 cm; las de puertas también hasta 25. Si ni así alcanza: en el space corner el
// esquinero lo absorbe y su lado se alarga hasta completar los dos muebles; en los demás tipos el basal se quita y ese
// espacio queda libre (vuelve a aparecer al cambiar a un tipo más chico). En el space corner, después de los cajones en L va
// siempre la puerta lateral (35 a 60 cm, para llegar al trapecio) y, a continuación, lo que tenía el basal (sus
// columnas, puertas o cajones, como «anexo» dentro del esquinero) si cabe con sus mínimos; si no cabe, la puerta
// lateral ocupa todo y sobre 60 cm se divide en 2 hojas. Al volver a un tipo más chico, el basal reaparece y crece.
const MIN_PUERTA_VECINO = 25, MIN_CAJON_VECINO = 30;
const conPuerta = (c) => frentesFinales(c?.frentes).some((f) => f.tipo === 'puerta' || f.tipo === 'puerta_doble');
const minColumna = (c) => (conPuerta(c) ? MIN_PUERTA_VECINO : MIN_CAJON_VECINO);
function ladoDelEsquinero(e, b) {
  const dr = ((((+b.rotacion || 0) - (+e.rotacion || 0)) % 360) + 360) % 360;
  return dr < 1 || dr > 359 ? 'a' : Math.abs(dr - 90) < 1 || Math.abs(dr - 270) < 1 ? 'b' : null;
}
// Anchos de columna del basal para un ancho nuevo sin bajar del mínimo de cada una: { anchos, puertas } o null si no
// cabe. puertas = columnas de cajones que pasan a una puerta para caber (su mínimo baja de 30 a 25).
function repartir(cs, W, mins) {
  const sm = mins.reduce((s, x) => s + x, 0), sc = cs.reduce((s, c) => s + +c.ancho, 0);
  if (W < sm - .05) return null;
  if (W >= sc || sc - sm < .05) return cs.map((c) => (+c.ancho * W) / sc);
  return cs.map((c, i) => mins[i] + ((W - sm) * (+c.ancho - mins[i])) / (sc - sm));
}
function anchosVecino(b, W) {
  const cs = b.columnas || [], sc = cs.reduce((s, c) => s + +c.ancho, 0);
  if (!cs.length || sc <= 0) return W >= MIN_PUERTA_VECINO ? { anchos: [], puertas: [] } : null;
  const a = repartir(cs, W, cs.map(minColumna)); if (a) return { anchos: a, puertas: [] };
  const b2 = repartir(cs, W, cs.map(() => MIN_PUERTA_VECINO)); if (!b2) return null; // los cajones que no alcanzan pasan a puerta
  return { anchos: b2, puertas: cs.map((c, i) => (!conPuerta(c) && b2[i] < MIN_CAJON_VECINO - .05 ? i : -1)).filter((i) => i >= 0) };
}
function ponerAncho(b, W, r) {
  // si alguna columna de cajones pasa a puerta, se guardan sus cajones para recuperarlos cuando vuelva a crecer
  if (r?.puertas?.length && !b.cajones_originales) b.cajones_originales = { columnas: JSON.parse(JSON.stringify(b.columnas)), tiradores: JSON.parse(JSON.stringify(b.tiradores || [])) };
  b.ancho = r1(W);
  if (r?.anchos?.length) {
    b.columnas.forEach((c, i) => { c.ancho = +r.anchos[i].toFixed(3); });
    const u = b.columnas[b.columnas.length - 1]; u.ancho = +(u.ancho + b.ancho - b.columnas.reduce((s, c) => s + c.ancho, 0)).toFixed(3);
  }
  for (const i of r?.puertas || []) { // columna de cajones que pasa a una sola puerta del alto de todos sus frentes
    const c = b.columnas[i], alto = (c.frentes || []).reduce((s, f) => s + (+f.alto || 0), 0);
    c.frentes = [{ tipo: 'puerta', alto: r1(alto) }];
    b.tiradores = (b.tiradores || []).filter((t) => !(t.col === i && t.fila > 0));
  }
}
// Las puertas del esquinero mandan (dueño, 2026-11-26): al cambiar su hoja, su diámetro de bandeja o el largo de un lado,
// el lateral (la división con el basal de al lado) se corre y el basal absorbe la diferencia con las mismas reglas que
// al cambiar el tipo. medidas = { ancho, profundidad } nuevas del esquinero.
export const ajustarEsquineroConVecinos = (modelo, e, medidas) => cambiarTipoConVecinos(modelo, e, e.solucion, medidas);
export function cambiarTipoConVecinos(modelo, e, sol, medidas = null) {
  // (dueño, 2026-11-28) en el 1, 2a y 2b, al ajustar medidas sin cambiar el tipo, las secciones se quedan dentro del
  // esquinero (no son vecinos); al cambiar de tipo vuelven a ser basales sueltos, como en el space corner
  const conservar = sol === e.solucion && sol !== '3';
  const aMano = !!medidas && sol === e.solucion; // se escribió una medida (no es un cambio de tipo)
  const grupo = e.grupo ? modelo.modulos.filter((x) => x.grupo === e.grupo && x !== e && !x.artefacto && !x.anexo?.brazo && x.tipo !== 'esquinero' && (x.tipo === 'aereo') === !!e.aereo && !(conservar && x.anexo?.esq === e.id)) : [];
  const vec = { a: null, b: null };
  for (const b of grupo) { const l = b.anexo?.esq === e.id ? b.anexo.lado : ladoDelEsquinero(e, b); if (l && !vec[l]) vec[l] = b; }
  const s0 = medidasSugeridas(e), eraSugerida = +e.ancho === s0.ancho && +e.profundidad === s0.profundidad;
  if (!vec.a && !vec.b && !e.absorbido_a && !e.absorbido_b) { // sin vecinos: como antes
    e.solucion = sol;
    if (medidas) { anchoEsquinero(e, r1(medidas.ancho)); e.profundidad = r1(medidas.profundidad); repegar(modelo, e); }
    else if (eraSugerida) { const s1 = medidasSugeridas(e); anchoEsquinero(e, s1.ancho); e.profundidad = s1.profundidad; repegar(modelo, e); }
    return [];
  }
  const largo = (l) => (l === 'a' ? +e.ancho : +e.profundidad), fijar = (l, v) => { if (l === 'a') anchoEsquinero(e, r1(v)); else e.profundidad = r1(v); };
  const total = {}, antes = {}, avisos = [], libreAntes = {};
  for (const l of ['a', 'b']) { // 1) largo del muro, y el vecino vuelve a ser un basal suelto
    const b = vec[l], guardado = e[`absorbido_${l}`];
    libreAntes[l] = guardado?._libre;
    // un basal que se quitó (tipos que no lo absorben) guarda el largo que le quedaba en el muro: espacio libre
    total[l] = largo(l) + (b && !b.anexo ? +b.ancho : 0) + (!b && guardado?._libre != null ? +guardado._libre : 0);
    if (b?.anexo) { Object.assign(b, b.anexo.antes); delete b.anexo; }
    const v0 = b || null; if (v0?.cajones_originales) { v0.columnas = v0.cajones_originales.columnas; v0.tiradores = v0.cajones_originales.tiradores; delete v0.cajones_originales; } // recupera sus cajones
    else if (!b && guardado) { const nb = JSON.parse(JSON.stringify(guardado)); delete nb._libre; modelo.modulos.push(nb); vec[l] = nb; }
    delete e[`absorbido_${l}`]; if (!conservar && !e[`brazo_${l}`]) delete e[`anexo_${l}`];
    if (vec[l]) antes[l] = +vec[l].ancho;
  }
  e.solucion = sol; // 2) el esquinero toma las medidas sugeridas del tipo nuevo (en los lados con vecino)
  const s1 = medidas || medidasSugeridas(e);
  if (vec.a || eraSugerida || medidas) fijar('a', s1.ancho);
  if (vec.b || eraSugerida || medidas) fijar('b', s1.profundidad);
  for (const l of ['a', 'b']) { // 3) cada vecino absorbe la diferencia
    const b = vec[l]; if (!b) continue;
    const w = r1(total[l] - largo(l)), anchos = w > 0 ? anchosVecino(b, w) : null;
    if (anchos) {
      ponerAncho(b, w, anchos);
      if (Math.abs(w - antes[l]) > .05) avisos.push(`«${b.nombre}» queda de ${cm(w)} cm${anchos.puertas.length ? ` (${anchos.puertas.length === 1 ? 'sus cajones pasan' : 'columnas de cajones pasan'} a una puerta)` : ''}`);
      continue;
    }
    if (sol !== '3' || e[`brazo_${l}`]) { // no alcanza ni una puerta de 25 cm: el basal se quita y ese espacio queda libre (dueño, 2026-11-26)
      const c = JSON.parse(JSON.stringify(b)); c._libre = Math.max(0, w); e[`absorbido_${l}`] = c;
      modelo.modulos.splice(modelo.modulos.indexOf(b), 1);
      avisos.push(`«${b.nombre}» se quita: le quedaban ${cm(Math.max(0, w))} cm, menos que una puerta de ${MIN_PUERTA_VECINO} (ese espacio queda libre)`);
      continue;
    }
    // 4) space corner: el esquinero absorbe al basal
    const g = geoEsquinero(e), base0 = (l === 'a' ? g.fb : g.fa) + g.ld + PUERTA_DESDE; // largo del lado hasta donde parte la puerta lateral
    const S = total[l] - base0, sm = (b.columnas || []).reduce((s, c) => s + minColumna(c), 0) || MIN_CAJON_VECINO;
    let d = Math.min(60, Math.max(35, largo(l) - base0 - .3)), wx = S - d - .3; // la puerta lateral se queda como estaba, si cabe
    if (aMano && wx < sm - .05) { // (dueño, 2026-11-29) la medida escrita se respeta: lo que no alcanza para el basal queda libre
      const c = JSON.parse(JSON.stringify(b)); delete c.anexo; c._libre = r1(w); e[`absorbido_${l}`] = c; // negativo = se pasa del muro (se recuerda su largo)
      modelo.modulos.splice(modelo.modulos.indexOf(b), 1);
      if (Math.abs(w) > .05 && Math.abs(w - (libreAntes[l] ?? 1e9)) > .15) avisos.push(w > 0 ? `quedan ${cm(w)} cm libres en el muro junto al lado ${l === 'a' ? 1 : 2}` : `el lado ${l === 'a' ? 1 : 2} se pasa ${cm(-w)} cm del largo que tenía el muro`);
      continue;
    }
    if (wx < sm) { d = S - .3 - sm; wx = sm; }
    fijar(l, total[l]);
    if (d >= 35) { // a continuación de la puerta lateral, lo que tenía el basal (anexo)
      b.anexo = { esq: e.id, lado: l, fuera: l === 'a' ? (e.esquina === 'izq' ? 'der' : 'izq') : (e.esquina === 'izq' ? 'izq' : 'der'), antes: { cubierta: b.cubierta, profundidad: b.profundidad } };
      b.cubierta = false; b.profundidad = l === 'a' ? g.fa : g.fb; ponerAncho(b, wx, anchosVecino(b, wx));
      e[`anexo_${l}`] = r1(wx);
      avisos.push(`el esquinero absorbe a «${b.nombre}»: puerta lateral de ${cm(d)} cm y sus columnas en ${cm(wx)} cm`);
    } else { // no caben: la puerta lateral ocupa todo (sobre 60 cm, 2 hojas)
      const c = JSON.parse(JSON.stringify(b)); delete c.anexo; e[`absorbido_${l}`] = c;
      modelo.modulos.splice(modelo.modulos.indexOf(b), 1);
      avisos.push(`el esquinero reemplaza a «${b.nombre}»: puerta lateral de ${cm(S)} cm${S > 60 ? ` en 2 hojas de ${cm(S / 2)}` : ''}`);
    }
  }
  repegar(modelo, e);
  return avisos;
}
// Esquinero agrupado: al cambiar sus medidas, los basales del grupo lo siguen (quedan pegados a 0 cm)
export function repegar(modelo, m) { if (m.grupo) pegarAlEsquinero(modelo.modulos.filter((x) => x.grupo === m.grupo)); }

// Anexos del space corner al día (dueño, 2026-11-26): si se borró la sección (el basal absorbido), la puerta lateral
// vuelve a ocupar todo; si se cambió su ancho en su panel, el esquinero lo toma, sin dejar la puerta lateral bajo 35 cm.
// Devuelve los avisos.
export function limpiarAnexos(modelo) {
  const avisos = [];
  for (const e of modelo.modulos.filter((m) => m.tipo === 'esquinero')) {
    let mover = false;
    for (const l of ['a', 'b']) {
      const ax = modelo.modulos.find((m) => m.anexo?.esq === e.id && m.anexo.lado === l), k = `anexo_${l}`;
      if (e[`brazo_${l}`]) { // brazo armado como basal: sigue a la puerta que reemplaza
        const sirve = ax && admiteBrazo(e, l);
        if (!sirve) {
          if (ax) { modelo.modulos.splice(modelo.modulos.indexOf(ax), 1); avisos.push(`El brazo del lado ${l === 'a' ? 1 : 2} vuelve a ser la puerta del esquinero: este tipo no admite brazos armados`); }
          delete e[k]; delete e[`brazo_${l}`]; delete e[`brazo_${l}_libre`]; delete e[`brazo_${l}_hasta`]; mover = true; continue;
        }
        const d = r1(+ax.ancho - (+e[k] || 0)); // si se cambió su ancho en su panel, el lado se alarga o se acorta
        if (Math.abs(d) > .05) { if (l === 'a') anchoEsquinero(e, r1(+e.ancho + d)); else e.profundidad = r1(+e.profundidad + d); }
        sincronizarBrazo(modelo, e, ax); mover = true; continue;
      }
      // puerta giratoria (dueño, 2026-12-07): lo que sobra de un lado después de la hoja va en puertas o cajones (una sección)
      if (!ax && e.solucion === '1' && !e.aereo && !e.union) {
        const g = geoEsquinero(cuerpoDe(e).m), resto = l === 'a' ? g.restA : g.restB, w = r1(resto + g.T);
        if (w >= 25) { nuevaSeccion(modelo, e, l, w); mover = true; avisos.push(`Lo que sobra del lado ${l === 'a' ? 1 : 2} queda como sección de ${cm(w)} cm: tócala para ponerle puertas o cajones`); continue; }
      }
      if (e.solucion !== '3') { // 1, 2a, 2b (dueño, 2026-11-28): la hoja queda igual y el lado crece o se acorta con la sección
        const w0 = +e[k] || 0, w1 = ax ? r1(+ax.ancho) : 0; if (Math.abs(w0 - w1) < .05) continue;
        if (w1) e[k] = w1; else delete e[k];
        const d = crece(e, w1) - crece(e, w0), med = { ancho: +e.ancho + (l === 'a' ? d : 0), profundidad: +e.profundidad + (l === 'b' ? d : 0) };
        avisos.push(...ajustarEsquineroConVecinos(modelo, e, med)); continue;
      }
      if (!ax) { if (e[k]) { delete e[k]; mover = true; } continue; }
      const g = geoEsquinero({ ...e, [k]: 0 }), base0 = (l === 'a' ? g.fb : g.fa) + g.ld + PUERTA_DESDE, largo = l === 'a' ? +e.ancho : +e.profundidad;
      const max = Math.floor((largo - base0 - .3 - 35) * 10) / 10; // la puerta lateral no baja de 35 cm
      if (+ax.ancho > max) { ax.ancho = Math.max(10, max); ax.columnas?.forEach((c, i, cs) => { c.ancho = +(ax.ancho / cs.length).toFixed(3); }); avisos.push(`La sección del lado ${l === 'a' ? 1 : 2} queda de ${cm(ax.ancho)} cm: la puerta lateral no baja de 35 cm`); }
      if (+e[k] !== +ax.ancho) { e[k] = r1(+ax.ancho); mover = true; }
    }
    if (mover) repegar(modelo, e);
  }
  return avisos;
}
// Agrega una sección después de la puerta lateral del space corner (dueño, 2026-11-26): un basal dentro del esquinero
// (anexo) que se edita como cualquier mueble (puertas, cajones, divisiones, repisas). Devuelve el aviso o el error.
export function agregarSeccion(modelo, e, l, ancho = 40) {
  if (!e.solucion) return { error: 'Primero elige el tipo de esquina.' };
  if (e.aereo) return { error: 'El esquinero aéreo todavía no lleva secciones en sus lados.' };
  if (e[`brazo_${l}`]) return { error: 'Ese brazo ya está armado como un basal: tócalo para editarlo.' };
  if (modelo.modulos.some((m) => m.anexo?.esq === e.id && m.anexo.lado === l)) return { error: 'Ese lado ya tiene una sección: tócala para editarla.' };
  if (e.union?.lado === l) return { error: 'Ese lado comparte su compartimento con otro space corner: sepáralos para agregar una sección.' };
  if (e.solucion !== '3') return seccionDespuesDeHoja(modelo, e, l, ancho);
  const g = geoEsquinero(e), base0 = (l === 'a' ? g.fb : g.fa) + g.ld + PUERTA_DESDE, largo = l === 'a' ? +e.ancho : +e.profundidad;
  const max = Math.floor((largo - base0 - .3 - 35) * 10) / 10;
  if (max < 25) return { error: `No cabe: con este largo, la puerta lateral quedaría bajo 35 cm. Alarga el lado ${l === 'a' ? 1 : 2}.` };
  const w = Math.min(ancho, max);
  if (!e.grupo) { e.grupo = uid('g'); e.grupo_nombre = e.grupo_nombre || 'Mueble en L'; }
  const gc = geoEsquinero(cuerpoDe(e).m), fondo = l === 'a' ? gc.fa : gc.fb, b = nuevoModulo({ ancho: w, alto: +e.alto, profundidad: fondo, zocalo: +e.zocalo || 0 });
  Object.assign(b, { nombre: `Sección del esquinero (lado ${l === 'a' ? 1 : 2})`, grupo: e.grupo, grupo_nombre: e.grupo_nombre, cubierta: false,
    anexo: { esq: e.id, lado: l, fuera: l === 'a' ? (e.esquina === 'izq' ? 'der' : 'izq') : (e.esquina === 'izq' ? 'izq' : 'der'), antes: { cubierta: !!e.cubierta, profundidad: fondo } } });
  modelo.modulos.push(b); e[`anexo_${l}`] = r1(w); repegar(modelo, e);
  return { aviso: `Sección de ${cm(w)} cm en el lado ${l === 'a' ? 1 : 2}, después de la puerta lateral: tócala para ponerle puertas, cajones, divisiones o repisas.`, id: b.id };
}
// Tipos 1, 2a y 2b (dueño, 2026-11-28): la sección va después de la hoja del esquinero, dentro de él (comparte su base,
// trasera, soportes, zócalo y cubierta). La hoja queda igual: el lado se alarga lo que mide la sección y el basal de al
// lado (si lo hay) se achica con las reglas de siempre.
// Cuánto crece el lado con una sección de ancho w: en la puerta giratoria la hoja va entre los costados y el lateral del
// esquinero pasa a ser el costado de afuera de la sección (crece w − tablero); en 2a y 2b la hoja va sobre el costado (w)
const crece = (e, w) => (w ? (e.solucion === '1' ? w - geoEsquinero(e).T : w) : 0);
// El basal que va dentro del esquinero, después de la hoja
function nuevaSeccion(modelo, e, l, w) {
  const g = geoEsquinero(cuerpoDe(e).m), fondo = l === 'a' ? g.fa : g.fb;
  if (!e.grupo) { e.grupo = uid('g'); e.grupo_nombre = e.grupo_nombre || 'Mueble en L'; }
  const b = nuevoModulo({ ancho: w, alto: +e.alto, profundidad: fondo, zocalo: +e.zocalo || 0 });
  Object.assign(b, { nombre: `Sección del esquinero (lado ${l === 'a' ? 1 : 2})`, grupo: e.grupo, grupo_nombre: e.grupo_nombre, cubierta: false,
    anexo: { esq: e.id, lado: l, fuera: l === 'a' ? (e.esquina === 'izq' ? 'der' : 'izq') : (e.esquina === 'izq' ? 'izq' : 'der'), antes: { cubierta: !!e.cubierta, profundidad: fondo } } });
  modelo.modulos.push(b); e[`anexo_${l}`] = w;
  return b;
}
function seccionDespuesDeHoja(modelo, e, l, ancho) {
  const w = Math.max(25, r1(ancho)), b = nuevaSeccion(modelo, e, l, w);
  const d = crece(e, w), med = { ancho: +e.ancho + (l === 'a' ? d : 0), profundidad: +e.profundidad + (l === 'b' ? d : 0) };
  const av = ajustarEsquineroConVecinos(modelo, e, med);
  return { aviso: `Sección de ${cm(w)} cm en el lado ${l === 'a' ? 1 : 2}, después de la hoja: el lado crece ${cm(d)} cm${av.length ? ` (${av.join('; ')})` : ''}. Tócala para ponerle puertas, cajones, divisiones o repisas.`, id: b.id };
}
// ----- brazos armados como basal (dueño, 2026-11-29): 2a, 2b y las puertas laterales del space corner, de piso -----
export const admiteBrazo = (e, l) => !e.aereo && ['2a', '2b', '3'].includes(e.solucion) && e.union?.lado !== l;
// Medidas del brazo: lo que cubre la puerta de ese lado, su fondo, el espacio del rincón y lo que queda abierto
export function sincronizarBrazo(modelo, e, ax) {
  const l = ax.anexo.lado, cu = cuerpoDe(e).m, base = { ...cu, [`anexo_${l}`]: 0, [`brazo_${l}`]: false }, g = geoEsquinero(base);
  const fr = frentesEsquinero(base, g).filter((f) => f.lado === l.toUpperCase() && f.clase === 'puerta' && !f.central); if (!fr.length) return false;
  const w = r1(l === 'a' ? Math.max(...fr.map((f) => f.s1)) : g.L - Math.min(...fr.map((f) => f.s0)));
  if (Math.abs(+ax.ancho - w) > .001) { const k = w / (+ax.ancho || w); ax.columnas?.forEach((c) => { c.ancho = +(c.ancho * k).toFixed(3); }); ax.ancho = w; }
  ax.profundidad = l === 'a' ? g.fa : g.fb; e[`anexo_${l}`] = w;
  // espacio del rincón: lo que sale el tirador de la otra puerta + 1 cm (en el space corner el vecino va en el mismo plano)
  const tir = tiradorDef((e.tiradores || []).find((t) => t?.esq)?.modelo), sale = tir ? Math.max(...tir.piezas.map((p) => (+p.z || 0) + (+p.d || 0) / 2)) : 0;
  ax.anexo.franja = e.solucion === '3' ? 0 : r1(sale + 1); ax.anexo.rincon = e.solucion === '3' ? .3 : r1(luzRincon(g));
  ax.anexo.bajo_cubierta = !!e.cubierta; ax.anexo.sin_regrueso = sinterizada(e) && !e.aereo ? regruesoDe(e) : 0;
  // lo que queda abierto al rincón (ahí pueden ir las repisas del esquinero): el tramo abierto más alto
  const b = cuerpoDe(ax).m, Z = +b.zocalo || 0, H = +b.alto, T = tablero(b), der = ladoRincon(b) === 'der', hs = divisionesH(ax);
  const filas = celdas(ax).filter((c) => (der ? c.x1 > +b.ancho - .05 : c.x0 < .05) && !apoyaRincon(b, frenteDe(b, c.col, c.fila))).sort((p, q) => p.y0 - q.y0), tramos = [];
  for (const c of filas) { const u = tramos[tramos.length - 1]; if (u && Math.abs(u[1] - c.y0) < .05) u[1] = c.y1; else tramos.push([c.y0, c.y1]); }
  const util = tramos.map(([y0, y1]) => [y0 <= Z + .05 ? Z + T : y0 + (hs.some((d) => Math.abs(d.y - y0) < .05) ? T / 2 : 0), y1 >= H - .05 ? H - 10 : y1 - (hs.some((d) => Math.abs(d.y - y1) < .05) ? T / 2 : 0)])
    .sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  e[`brazo_${l}_libre`] = util ? [r1(util[0]), r1(util[1])] : [];
  // con el brazo partido en columnas, lo abierto al rincón termina en la división de la primera columna de ese lado
  const rincon = b.columnas?.length > 1 ? b.columnas[der ? b.columnas.length - 1 : 0] : null;
  if (rincon) e[`brazo_${l}_hasta`] = r1(+rincon.ancho); else delete e[`brazo_${l}_hasta`];
  return true;
}
// Space corner (dueño, 2026-11-30): la parte del brazo junto al rincón es UNA puerta de todo el alto, sin divisiones, para
// llegar a todo el trapecio; pasa de 45 cm (hasta MAX_HOJA_BRAZO). Si ahí hay cajones o huecos no se tocan (necesitan
// dónde afirmarse). Cambia el módulo y devuelve la columna de esa puerta si hubo un cambio a la vista, o null.
const soloPuertas = (frentes) => (frentes || []).every((f) => (esSub(f) ? f.columnas.every((c) => soloPuertas(c.frentes)) : (f.tipo === 'puerta' || f.tipo === 'puerta_doble') && !f.escondida));
const ultima = (f) => (esSub(f) ? ultima(f.columnas[0].frentes[f.columnas[0].frentes.length - 1]) : f);
const suma = (frentes) => frentes.reduce((a, f) => a + (+f.alto || 0), 0);
export function puertaDelRincon(modelo, m) {
  const e = modelo.modulos.find((x) => x.id === m.anexo?.esq);
  if (!m.anexo?.brazo || e?.solucion !== '3' || !m.columnas?.length) return null;
  const izq = ladoRincon(m) === 'izq', bisagra = izq ? 'derecha' : 'izquierda'; // las bisagras, al lado contrario del rincón
  const k = izq ? 0 : m.columnas.length - 1, col = m.columnas[k], max = MAX_HOJA_BRAZO + .35;
  const unaPuerta = (f, alto) => {
    if (+f.repisas > 0) e.repisas_trap = Math.min(4, Math.round(+f.repisas)); // ahí las repisas son las del trapecio
    Object.assign(f, { tipo: 'puerta', una: true, alto }); if (!esAbatible(f)) f.bisagra = bisagra;
    delete f.hojas; delete f.repisas; delete f.repisas_tipo; delete f.bisagras; delete f.division; return f;
  };
  if (col.frentes.length === 1 && !esSub(col.frentes[0])) { // ya es una sola sección
    const f = col.frentes[0];
    if ((f.tipo !== 'puerta' && f.tipo !== 'puerta_doble') || f.escondida || +col.ancho > max) return null;
    const cambia = f.tipo === 'puerta_doble' || +f.repisas > 0 || (!esAbatible(f) && f.bisagra !== bisagra);
    unaPuerta(f, +f.alto);
    return cambia ? k : null;
  }
  // filas partidas cuya parte del rincón son solo puertas del mismo ancho: esa franja pasa a ser una columna con 1 puerta
  const franja = (fila) => fila.columnas[izq ? 0 : fila.columnas.length - 1];
  if (col.frentes.every(esSub)) {
    const anchos = col.frentes.map((f) => +franja(f).ancho), w = Math.max(...anchos);
    if (w - Math.min(...anchos) > 1 || w > max || w >= +col.ancho - 5 || !col.frentes.every((f) => soloPuertas(franja(f).frentes))) return null;
    reindexar(m, (copiar) => {
      const f = franja(col.frentes[col.frentes.length - 1]).frentes, puerta = unaPuerta(copiar(ultima(f[f.length - 1])), suma(col.frentes));
      col.frentes = col.frentes.flatMap((fila) => {
        fila.columnas.splice(izq ? 0 : fila.columnas.length - 1, 1);
        if (fila.columnas.length > 1) return [fila];
        const adentro = fila.columnas[0].frentes, total = suma(adentro) || 1; // quedó una sola parte: sus filas suben un nivel
        for (const x of adentro) x.alto = +x.alto * fila.alto / total;
        if (fila.division != null) adentro[adentro.length - 1].division = fila.division;
        return adentro;
      });
      col.ancho = +col.ancho - w;
      m.columnas.splice(izq ? k : k + 1, 0, { ancho: w, frentes: [puerta] });
    });
    m.puertas_manual = true; // los anchos se quedan como estaban
    return izq ? k : k + 1;
  }
  // varias puertas una sobre otra: se juntan en una
  if (col.frentes.length > 1 && col.frentes.every((f) => !esSub(f)) && soloPuertas(col.frentes) && +col.ancho <= max) {
    reindexar(m, (copiar) => { col.frentes = [unaPuerta(copiar(col.frentes[col.frentes.length - 1]), suma(col.frentes))]; });
    return k;
  }
  return null;
}

// ¿Esta sección es la puerta del rincón de un space corner? Devuelve su esquinero: ahí las repisas son las del trapecio
// (no llevan repisas propias, que pedirían una división donde afirmarse; dueño, 2026-11-30)
export function esquineroDelRincon(modelo, m, col, fila) {
  const e = m?.anexo?.brazo && modelo.modulos.find((x) => x.id === m.anexo.esq);
  if (!e || e.solucion !== '3' || col !== (ladoRincon(m) === 'izq' ? 0 : m.columnas.length - 1)) return null;
  const frentes = m.columnas[col]?.frentes;
  return fila === 0 && frentes?.length === 1 && (frentes[0].tipo === 'puerta' || frentes[0].tipo === 'puerta_doble') ? e : null;
}

// Convierte la puerta de un lado en un basal (con la misma puerta de partida, que abre desde el extremo de afuera)
export function armarBrazo(modelo, e, l) {
  if (!admiteBrazo(e, l)) return { error: e.aereo || !['2a', '2b', '3'].includes(e.solucion) ? 'Los brazos se arman en los esquineros de piso 2a, 2b y space corner.' : 'Ese lado comparte su compartimento con otro space corner: sepáralos para armar el brazo.' };
  const ya = modelo.modulos.find((m) => m.anexo?.esq === e.id && m.anexo.lado === l);
  if (ya) return e[`brazo_${l}`] ? { id: ya.id, ya: true } : { error: 'Ese lado ya tiene una sección: quítala para armar el brazo (o edita la sección).' };
  if (!e.grupo) { e.grupo = uid('g'); e.grupo_nombre = e.grupo_nombre || 'Mueble en L'; }
  const fuera = l === 'a' ? (e.esquina === 'izq' ? 'der' : 'izq') : (e.esquina === 'izq' ? 'izq' : 'der');
  const b = nuevoModulo({ ancho: 40, alto: +e.alto, profundidad: 58, zocalo: +e.zocalo || 0 });
  Object.assign(b, { nombre: `Brazo del esquinero (lado ${l === 'a' ? 1 : 2})`, grupo: e.grupo, grupo_nombre: e.grupo_nombre, cubierta: false,
    columnas: [{ ancho: 40, frentes: [{ tipo: 'puerta', alto: +e.alto - (+e.zocalo || 0), bisagra: fuera === 'izq' ? 'izquierda' : 'derecha' }] }], tiradores: [],
    anexo: { esq: e.id, lado: l, fuera, brazo: true, antes: { cubierta: !!e.cubierta, profundidad: 58 } } });
  if (!sincronizarBrazo(modelo, e, b)) return { error: 'Ese lado no tiene una puerta que armar.' };
  modelo.modulos.push(b); e[`brazo_${l}`] = true; repegar(modelo, e);
  return { id: b.id, aviso: `Brazo del lado ${l === 'a' ? 1 : 2} armado como un basal de ${cm(b.ancho)} cm: divídelo y ponle puertas o cajones.` };
}
// Basales agrupados con el esquinero (o absorbidos por él)
export const tieneVecinos = (modelo, e) => !!(e.absorbido_a || e.absorbido_b || (e.grupo && modelo.modulos.some((x) => x !== e && x.grupo === e.grupo && !x.artefacto && x.tipo !== 'esquinero' && (x.tipo === 'aereo') === !!e.aereo)));
// Tipos que se ofrecen (dueño, 2026-11-26): agrupado con basales, todos los que se pueden armar reacomodando a los
// vecinos (que se achican, pasan a puerta o se quitan); sin vecinos, los que calzan con sus medidas.
export function tiposPosibles(modelo, e) {
  if (e.union || e.brazo_a || e.brazo_b) return [e.solucion]; // compartimento compartido o brazos armados: el tipo lo cambia el estudio
  if (!tieneVecinos(modelo, e)) return solucionesQueCalzan(e);
  return (e.aereo ? ORDEN_AEREO : ORDEN_SOLUCIONES).filter((sol) => {
    if (sol === e.solucion) return true;
    const c = JSON.parse(JSON.stringify(modelo)), ce = c.modulos.find((x) => x.id === e.id);
    return !cambiarTipoConVecinos(c, ce, sol).some((t) => /bajo sus mínimos/.test(t));
  });
}
// Tipos de esquina que eligió el cliente en su portal (dueño, 2026-11-26: desde «Propuesta enviada» decide el cliente y
// el editor lo aplica solo, reacomodando a los vecinos). Devuelve los avisos de lo que cambió.
export function aplicarEsquinerosCliente(modelo, s) {
  const out = [];
  for (const [id, sol] of Object.entries(s?.esquineros || {})) {
    const e = modelo.modulos.find((x) => x.id === id && x.tipo === 'esquinero');
    if (!e || !sol || e.solucion === sol || !tiposPosibles(modelo, e).includes(sol)) continue;
    const av = cambiarTipoConVecinos(modelo, e, sol);
    out.push(`«${e.nombre}» pasa a tipo ${sol}${av.length ? ` (${av.join('; ')})` : ''}`);
  }
  return out;
}
