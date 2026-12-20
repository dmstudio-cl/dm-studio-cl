// Plomo, nivel y rectitud de los muros, medidos en terreno con un esquinero de láser horizontal (dueño, 2026-12-20).
// Las lecturas viven en el muro: espacio.muros[i].lec = { tol, n: [{p, v}], r: [...], pl: [...] }
//   n  = nivel: dónde choca el láser horizontal en el otro extremo del muro (mm; + sube, − baja). 1.er punto = referencia.
//   r  = rectitud: distancia (mm) del muro a una línea de referencia, a lo largo (+ hacia afuera, − hacia adentro).
//   pl = plomo: desvío (mm) respecto de la vertical a cada altura (+ hacia afuera, − hacia adentro).
// p = posición en cm (a lo largo del muro; en «pl», altura desde el piso). v = null mientras no se mide.
// Este módulo solo dibuja el bloque del panel, aplica los cambios al muro y arma la lámina para imprimir:
// los cambios del historial (deshacer) y el guardado los hace editor.js con cambiar().

export const TOLERANCIAS = [2, 3, 5];
export const SERIES = [
  { k: 'n', nombre: 'Nivel · láser horizontal', unidad: 'cm desde la esquina de partida',
    ayuda: 'Pon el láser en una esquina y mide dónde choca en la esquina contraria (mm sobre la línea del láser: + sube, − baja). El primer punto es la referencia.',
    def: (w) => [0, w.largo] },
  { k: 'r', nombre: 'Rectitud · a lo largo', unidad: 'cm desde la esquina de partida',
    ayuda: 'Distancia (mm) del muro a la línea de referencia en cada punto: + hacia afuera, − hacia adentro.',
    def: (w) => [0, w.largo / 2, w.largo] },
  { k: 'pl', nombre: 'Plomo · en altura', unidad: 'cm de altura desde el piso',
    ayuda: 'Desvío (mm) del muro respecto de la vertical a cada altura: + hacia afuera, − hacia adentro.',
    def: (w) => [0, w.alto] },
];

const r1 = (v) => Math.round(v * 10) / 10;
const f = (v) => String(r1(v)).replace('.', ',');
const sg = (v) => (v > 0 ? '+' : '') + f(v);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Lecturas de un muro (sin tocar el modelo): las guardadas o los puntos por defecto, sin medir.
export function lecturasDe(meta, w) {
  const l = meta?.lec || {};
  const out = { tol: TOLERANCIAS.includes(+l.tol) ? +l.tol : 3 };
  for (const s of SERIES) out[s.k] = Array.isArray(l[s.k]) && l[s.k].length ? l[s.k].map((x) => ({ p: +x.p || 0, v: x.v == null || x.v === '' ? null : +x.v })) : s.def(w).map((p) => ({ p: r1(p), v: null }));
  return out;
}

// Desvío de cada punto respecto del primero medido, máximo y mm por metro.
export function estadistica(arr, tol) {
  const m = arr.filter((x) => x.v !== null && isFinite(x.v));
  if (m.length < 2) return null;
  const base = m[0].v, d = m.map((x) => r1(x.v - base)), mx = Math.max(...d.map(Math.abs)), tramo = Math.abs(m[m.length - 1].p - m[0].p) / 100;
  return { base, d, mx, ultimo: d[d.length - 1], porM: tramo > 0 ? r1(mx / tramo) : null, fuera: mx > tol };
}
export function estadoMuro(L) {
  let hay = false, fuera = false, max = 0;
  for (const s of SERIES) { const e = estadistica(L[s.k], L.tol); if (e) { hay = true; max = Math.max(max, e.mx); if (e.fuera) fuera = true; } }
  return { hay, fuera, max, clase: !hay ? '' : fuera ? 'fuera' : 'ok' };
}

// Bloque del panel «Propiedades» de un muro.
export function bloqueLecturas(w, meta) {
  const L = lecturasDe(meta, w), est = estadoMuro(L);
  const resumen = est.hay ? `<span class="ed-lec-est ${est.clase}">${est.fuera ? 'fuera' : 'dentro'} de tolerancia · máx ${f(est.max)} mm</span>` : '<span class="ed-lec-est">sin lecturas</span>';
  return `<section class="ed-lec"><h2 class="ed-lec-tit">Plomo y rectitud ${resumen}</h2>
    <div class="ed-lec-tol" role="group" aria-label="Tolerancia en mm"><span>Tolerancia ±</span>${TOLERANCIAS.map((t) => `<button type="button" data-lec="tol:${t}" aria-pressed="${L.tol === t}">${t}</button>`).join('')}<span>mm</span></div>
    ${SERIES.map((s) => {
      const e = estadistica(L[s.k], L.tol), base = L[s.k].find((x) => x.v !== null);
      return `<div class="ed-lec-serie"><p class="ed-lec-st">${esc(s.nombre)}</p><p class="ed-ayuda">${esc(s.ayuda)}</p>
        ${L[s.k].map((x, i) => {
          const d = x.v !== null && base ? r1(x.v - base.v) : null;
          return `<div class="ed-lec-fila"><div class="ed-lec-cab"><label class="ed-lec-pos">Pos.<input type="number" inputmode="decimal" step=".5" min="0" data-lec-p="${s.k}:${i}" value="${r1(x.p)}"><small>cm</small></label>
            <span class="ed-lec-d${d !== null && Math.abs(d) > L.tol ? ' fuera' : ''}">${d === null ? '' : x === base ? 'ref.' : `Δ ${sg(d)}`}</span>
            <button type="button" class="ed-lec-x" data-lec="${s.k}:${i}:x" aria-label="Quitar punto">×</button></div>
            <div class="ed-lec-val"><button type="button" data-lec="${s.k}:${i}:-" aria-label="Bajar 1 mm">−</button><button type="button" data-lec="${s.k}:${i}:s" aria-label="Cambiar signo">±</button><input type="text" inputmode="decimal" placeholder="mm" data-lec-v="${s.k}:${i}" value="${x.v === null ? '' : f(x.v)}" aria-label="Lectura en mm"><button type="button" data-lec="${s.k}:${i}:+" aria-label="Subir 1 mm">+</button></div></div>`;
        }).join('')}
        <button type="button" class="ed-lec-add" data-lec="${s.k}:add">+ Agregar punto</button>
        <p class="ed-lec-res ${e ? (e.fuera ? 'fuera' : 'ok') : ''}">${e ? `Desvío máx. ${f(e.mx)} mm · extremo ${sg(e.ultimo)} mm${e.porM !== null ? ` · ${f(e.porM)} mm/m` : ''}` : 'Ingresa al menos 2 lecturas.'}</p></div>`;
    }).join('')}
    <div class="ed-botones"><button type="button" data-lec="borrar">Borrar las lecturas de este muro</button><button type="button" data-lec="lamina" class="ed-primario">Lámina de terreno · PDF</button></div>
  </section>`;
}

// Aplica un cambio a espacio.muros[i] (meta = metaMuro(...), w = el muro de muros()). acc:
//   { clic: 'n:0:+' | 'n:add' | 'tol:5' | 'borrar' }  o  { campo: 'p' | 'v', clave: 'n:0', valor: '12,5' }
export function aplicarLectura(meta, w, acc) {
  const L = lecturasDe(meta, w);
  const guardar = () => { meta.lec = L; };
  if (acc.clic) {
    if (acc.clic === 'borrar') { delete meta.lec; return true; }
    const [a, b, c] = acc.clic.split(':');
    if (a === 'tol') { L.tol = +b; guardar(); return true; }
    const arr = L[a]; if (!arr) return false;
    if (b === 'add') { arr.push({ p: arr.length ? arr[arr.length - 1].p : 0, v: null }); guardar(); return true; }
    const i = +b, x = arr[i]; if (!x) return false;
    if (c === 'x') { if (arr.length > 1) arr.splice(i, 1); }
    else if (c === 's') { if (x.v !== null) x.v = -x.v; }
    else if (c === '+' || c === '-') x.v = r1((x.v || 0) + (c === '+' ? 1 : -1));
    guardar(); return true;
  }
  if (acc.campo) {
    const [a, b] = acc.clave.split(':'), x = L[a]?.[+b]; if (!x) return false;
    const t = String(acc.valor).trim().replace(',', '.');
    if (acc.campo === 'p') { const n = parseFloat(t); if (!(n >= 0)) return false; x.p = n; }
    else if (t === '' || t === '-') x.v = null;
    else { const n = parseFloat(t); if (!isFinite(n) || Math.abs(n) > 500) return false; x.v = n; }
    guardar(); return true;
  }
  return false;
}

// Lámina para imprimir o guardar como PDF: medidas de muebles y muros, y las lecturas de cada muro.
export function laminaTerrenoHTML(modelo, muros, leerMeta, { titulo = 'Lámina de terreno' } = {}) {
  const fecha = new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
  const mods = (modelo.modulos || []).filter((m) => !m.artefacto);
  let h = `<div class="terr-doc"><div class="terr-cab"><b>DM STUDIO</b><span>${esc(titulo)} · ${esc(fecha)}</span></div>`;
  h += '<h3>Medidas de los muebles (cm)</h3>';
  h += mods.length
    ? `<table><tr><th>Mueble</th><th class="n">Ancho</th><th class="n">Alto</th><th class="n">Fondo</th><th class="n">Zócalo</th></tr>${mods.map((m) => `<tr><td>${esc(m.nombre || m.id)}</td><td class="n">${f(+m.ancho)}</td><td class="n">${f(+m.alto)}</td><td class="n">${f(+m.profundidad)}</td><td class="n">${m.tipo === 'aereo' ? '—' : f(+m.zocalo || 0)}</td></tr>`).join('')}</table>`
    : '<p>Sin muebles en el modelo.</p>';
  h += '<h3>Muros: medidas y lecturas</h3>';
  const vis = muros.filter((w) => !w.oculto);
  if (!vis.length) h += '<p>Sin muros en el modelo.</p>';
  h += vis.map((w) => {
    const L = lecturasDe(leerMeta(w.i), w), est = estadoMuro(L);
    return `<div class="terr-muro"><h4>${esc(w.etiqueta || `Muro ${w.i + 1}`)} <small>muro ${w.i + 1} · largo ${f(w.largo)} · alto ${f(w.alto)} · espesor ${f(w.espesor)} cm · tolerancia ±${L.tol} mm</small>
      <span class="${est.clase}">${est.hay ? `${est.fuera ? 'FUERA' : 'OK'} · máx ${f(est.max)} mm` : 'sin lecturas'}</span></h4>
      <div class="terr-series">${SERIES.map((s) => {
        const e = estadistica(L[s.k], L.tol), base = L[s.k].find((x) => x.v !== null);
        return `<div><b>${esc(s.nombre.split(' · ')[0])}</b><table><tr><th class="n">Pos. cm</th><th class="n">Lect. mm</th><th class="n">Δ mm</th></tr>${L[s.k].map((x) => {
          const d = x.v !== null && base ? r1(x.v - base.v) : null;
          return `<tr><td class="n">${f(x.p)}</td><td class="n">${x.v === null ? '—' : sg(x.v)}</td><td class="n${d !== null && Math.abs(d) > L.tol ? ' fuera' : ''}">${d === null ? '' : x === base ? 'ref.' : sg(d)}</td></tr>`;
        }).join('')}</table>${e ? `<p class="${e.fuera ? 'fuera' : 'ok'}">máx ${f(e.mx)} mm${e.porM !== null ? ` · ${f(e.porM)} mm/m` : ''}</p>` : ''}</div>`;
      }).join('')}</div></div>`;
  }).join('');
  return h + '<p class="terr-pie">DM Studio · respaldo de medidas en terreno. Los precios del portal no se recalculan con esta lámina.</p></div>';
}
