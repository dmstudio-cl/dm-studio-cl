// Compara dos resultados caso a caso y escribe las diferencias en palabras.
const txt = (v) => (v === undefined ? 'nada' : typeof v === 'object' ? JSON.stringify(v).slice(0, 90) : String(v));
const clavePieza = (p) => [p.m, p.k ?? '', String(p.nombre ?? '').replace(/ \(.*$/, ''), p.tipo ?? ''].filter(Boolean).join(' · ');

function diferencias(a, b, ruta, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (Array.isArray(a) && Array.isArray(b) && [...a, ...b].every((x) => x && typeof x === 'object' && x.m != null)) {
    // listas de piezas: se emparejan por mueble y nombre, no por posición, para que una pieza nueva no corra a las demás
    const grupos = (l) => { const g = new Map(); for (const x of l) { const k = clavePieza(x); (g.get(k) || g.set(k, []).get(k)).push(x); } return g; };
    const A = grupos(a), B = grupos(b), antes = out.length;
    for (const k of new Set([...A.keys(), ...B.keys()])) {
      const x = A.get(k) || [], y = B.get(k) || [];
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        if (!y[i]) out.push(`${ruta}: ya no está «${k}»`);
        else if (!x[i]) out.push(`${ruta}: aparece «${k}»${y[i].ancho ? ` de ${y[i].ancho} × ${y[i].alto}` : ''}`);
        else diferencias(x[i], y[i], `${ruta} «${k}»`, out);
      }
    }
    if (out.length === antes) out.push(`${ruta}: mismas piezas en otro orden`); // el orden también puede mover las planchas
    return;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diferencias(a[k], b[k], ruta ? `${ruta} ${k}` : k, out);
    return;
  }
  out.push(`${ruta}: ${txt(a)} → ${txt(b)}`);
}

export function comparar(antes, ahora) {
  const res = [];
  for (const nombre of new Set([...Object.keys(antes), ...Object.keys(ahora)])) {
    const lineas = [];
    if (!ahora[nombre]) lineas.push('ya no se calcula este caso');
    else if (!antes[nombre]) lineas.push('caso nuevo, sin números guardados');
    else diferencias(antes[nombre], ahora[nombre], '', lineas);
    if (lineas.length) res.push({ nombre, lineas: [...new Set(lineas)] }); // 2 piezas iguales que cambian igual se dicen una vez
  }
  return res;
}
