// Secciones dentro de secciones (dueño, 2026-11-29): «Dividir |» corta solo la sección que se toca. Una fila puede
// estar dividida en partes lado a lado: { tipo: 'sub', alto, columnas: [{ ancho, frentes: [...] }] }, y así sucesivamente.
// Cada sección se nombra con la columna del mueble y un número de fila: las de siempre usan 0, 1, 2…; las de adentro,
// (fila que las contiene + 1) × 1000 + parte × 100 + fila. Así las claves («f|columna|fila») siguen siendo números.
// Este archivo no importa nada.
export const MAX_PARTES = 10;
export const esSub = (f) => f?.tipo === 'sub' && f.columnas?.length > 0;
export const idParte = (padre, parte, fila) => (padre + 1) * 1000 + parte * 100 + fila;
export const rutaDe = (id) => (id < 1000 ? [id] : [...rutaDe(Math.floor(id / 1000) - 1), Math.floor(id / 100) % 10, id % 100]);
// «fila 2» o «fila 1 · parte 2 · fila 1»
export const nombreFila = (id) => rutaDe(id).map((n, i) => `${i % 2 ? 'parte' : 'fila'} ${n + 1}`).join(' · ');

// Dónde está una sección: { frente, frentes (su lista), i, base (número de la primera fila de la lista), columna (la que
// tiene esa lista), padre (la fila dividida que la contiene, o null), idPadre, parte }
export function ubicar(m, col, id) {
  const ruta = rutaDe(+id);
  let columna = m?.columnas?.[col], padre = null, idPadre = null, parte = null, i = ruta[0], base = 0, frente = columna?.frentes?.[i];
  for (let k = 1; k < ruta.length; k += 2) {
    if (!esSub(frente)) return null;
    padre = frente; idPadre = base + i; parte = ruta[k]; columna = padre.columnas[parte]; i = ruta[k + 1];
    base = idParte(idPadre, parte, 0); frente = columna?.frentes?.[i];
  }
  return frente ? { frente, frentes: columna.frentes, i, base, columna, padre, idPadre, parte } : null;
}
export const frenteDe = (m, col, id) => ubicar(m, col, id)?.frente;
// La fila que cambia al darle un alto a una sección: ella misma o, si ocupa todo el alto de su parte, la que la contiene
// (dueño, 2026-11-30: antes no se podía cambiar el alto de un cajón que estaba lado a lado con otros)
export function filaQueCambia(m, col, id) {
  let u = ubicar(m, col, id);
  while (u?.padre && u.frentes.length < 2) { id = u.idPadre; u = ubicar(m, col, id); }
  return u ? { ...u, id } : null;
}
// Alto mínimo de una fila: las de adentro se reparten en proporción y ninguna puede bajar de «min»
export function altoMinimoFila(f, min) {
  if (!esSub(f)) return min;
  return Math.max(min, ...f.columnas.flatMap((c) => {
    const total = (c.frentes || []).reduce((a, r) => a + (+r.alto || 0), 0);
    return (c.frentes || []).map((r) => altoMinimoFila(r, min) * total / (+r.alto || total || 1));
  }));
}
// Los frentes finales de una lista (sin las filas divididas, con lo que llevan adentro)
export const frentesFinales = (frentes) => (frentes || []).flatMap((f) => (esSub(f) ? f.columnas.flatMap((c) => frentesFinales(c.frentes)) : [f]));

// Recorre una lista de filas con su geometría (altos y anchos proporcionales a lo guardado). ver(nodo) por cada fila,
// también las divididas; nodo = { fr, fila, x0, w, y0, h, lista (número de la primera fila de su lista) }
export function recorrer(frentes, x0, w, y1, alto, base, ver) {
  const suma = frentes.reduce((a, f) => a + (+f.alto || 0), 0) || alto, ky = alto / suma;
  let arriba = y1;
  frentes.forEach((fr, i) => {
    const h = (+fr.alto || 0) * ky, fila = base + i;
    ver({ fr, fila, x0, w, y0: arriba - h, h, y1: arriba, lista: base, ultima: i === frentes.length - 1 });
    if (esSub(fr)) {
      const sw = fr.columnas.reduce((a, c) => a + (+c.ancho || 0), 0) || w, kx = w / sw;
      let x = x0;
      fr.columnas.forEach((c, p) => {
        const cw = (+c.ancho || 0) * kx;
        recorrer(c.frentes?.length ? c.frentes : [{ tipo: 'puerta', alto: h }], x, cw, arriba, h, idParte(fila, p, 0), ver);
        x += cw;
      });
    }
    arriba -= h;
  });
}

// Código de la división vertical corta que está a la derecha de la parte i de una fila dividida
export const codigoDivision = (col, fila, i) => (fila + 1) * 100000 + col * 100 + i;
export const leerDivision = (n) => (n >= 100000 ? { col: Math.floor(n / 100) % 1000, fila: Math.floor(n / 100000) - 1, i: n % 100 } : null);

// Todas las filas de un mueble: Map(objeto → { col, fila })
function indice(m) {
  const out = new Map();
  (m.columnas || []).forEach((c, col) => {
    const ver = (frentes, base) => frentes.forEach((f, i) => { out.set(f, { col, fila: base + i }); if (esSub(f)) f.columnas.forEach((s, p) => ver(s.frentes || [], idParte(base + i, p, 0))); });
    ver(c.frentes || [], 0);
  });
  return out;
}
// Cambia la estructura de un mueble sin que lo guardado por sección (colores, medidas propias, luces, tiradores) se
// pierda ni salte a otra: sigue a su sección aunque cambie de número. cambio(copiar): copiar(fila) devuelve una copia
// que hereda sus colores.
export function reindexar(m, cambio) {
  const antes = indice(m), origen = new Map(), columnas = [...(m.columnas || [])];
  const enlazar = (copia, de) => { origen.set(copia, de); if (esSub(de)) de.columnas.forEach((c, p) => (c.frentes || []).forEach((f, i) => enlazar(copia.columnas[p].frentes[i], f))); };
  const copiar = (f) => { const c = JSON.parse(JSON.stringify(f)); enlazar(c, f); return c; };
  cambio(copiar);
  const nuevas = new Map(); // 'col|fila' de antes → las claves de ahora (la propia primero, después sus copias)
  const ahora = indice(m);
  for (const pasada of [(f) => antes.get(f), (f) => (antes.has(f) ? null : antes.get(origen.get(f)))]) {
    for (const [f, p] of ahora) { const a = pasada(f); if (a) { const k = `${a.col}|${a.fila}`; nuevas.set(k, [...(nuevas.get(k) || []), `${p.col}|${p.fila}`]); } }
  }
  const existia = new Set([...antes.values()].map((p) => `${p.col}|${p.fila}`));
  // devuelve las claves nuevas de una clave guardada (la misma si no es de una sección; ninguna si la sección se fue)
  const mover = (k) => {
    let r = /^f\|(\d+\|\d+)(\|.*)?$/.exec(k);
    if (r) return existia.has(r[1]) ? (nuevas.get(r[1]) || []).map((n) => `f|${n}${r[2] || ''}`) : [k];
    r = /^div\|(\d+)(\|.*)?$/.exec(k);
    const d = r && leerDivision(+r[1]);
    if (r && !d) { // división entre columnas: va con la columna que tiene a su derecha
      const derecha = columnas[+r[1] + 1]; if (!derecha) return [k];
      const i = m.columnas.indexOf(derecha); return i > 0 ? [`div|${i - 1}${r[2] || ''}`] : [];
    }
    if (!d || !existia.has(`${d.col}|${d.fila}`)) return [k];
    return (nuevas.get(`${d.col}|${d.fila}`) || []).map((n) => { const [col, fila] = n.split('|').map(Number); return `div|${codigoDivision(col, fila, d.i)}${r[2] || ''}`; });
  };
  const rehacer = (o) => { const out = {}; for (const [k, v] of Object.entries(o)) for (const n of mover(k)) if (!(n in out)) out[n] = v; return out; };
  if (m.materiales) m.materiales = rehacer(m.materiales);
  if (m.recortes) m.recortes = rehacer(m.recortes);
  if (m.cantos) m.cantos = rehacer(m.cantos);
  if (m.fondos_melamina) m.fondos_melamina = m.fondos_melamina.flatMap(mover);
  const moverLuz = (en) => (en.startsWith('p:') ? mover(en.slice(2)).map((k) => `p:${k}`) : mover(en)); // 'p:' = luz sobre una placa
  if (m.luces) m.luces = m.luces.flatMap((L) => moverLuz(String(L.en)).map((en, i) => (i ? { ...L, en, id: `${L.id}-${i}` } : { ...L, en })));
  if (m.tiradores) m.tiradores = m.tiradores.flatMap((t) => {
    if (t.col == null || !existia.has(`${t.col}|${t.fila}`)) return [t];
    const n = nuevas.get(`${t.col}|${t.fila}`)?.[0]; if (!n) return [];
    const [col, fila] = n.split('|').map(Number); return [Object.assign(t, { col, fila })];
  });
}
