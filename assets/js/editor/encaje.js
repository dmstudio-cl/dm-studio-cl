// Calce al instalar (dueño, 2027-01-02: «mientras más fieles a la realidad, más fiel será al instalar»): con todo cerrado,
// mira si el mueble cabe y se sostiene en el lugar. Solo geometría, con los mismos sólidos del revisor de aperturas (fisica.js):
// piezas encimadas con otro mueble, muro o electrodoméstico; más alto que el techo; torre que no se puede levantar ya armada;
// mueble que no se apoya en nada; aéreo sin muro donde anclarse, y ventana o puerta tapada.
// Solo avisa: no mueve nada ni cambia el despiece ni el precio. Lo que no pudo revisar lo dice en `sin`.
import { escenario, obb, cruce, nombreContra } from './fisica.js';
import { muros, vanosDe, ejeMuro, desfasesDe, desfaseEn, girar, unionesL, VANOS } from './modelo.js';

const TOL = .5; // cm que se toleran entre dos piezas: la misma del revisor de aperturas
const ANCLA = 2; // cm: más lejos que esto, el soporte trasero no alcanza el muro
const cm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const esAereo = (m) => m.tipo === 'aereo' || (m.tipo === 'esquinero' && !!m.aereo);

// Techo = el muro más alto del lugar (un muro bajo no es techo); 0 si no hay muros
export const altoTecho = (modelo) => Math.max(0, ...muros(modelo.espacio).filter((w) => !w.oculto).map((w) => w.alto));
// Lo que queda a 5 cm o menos del techo, o lo pasa (aviso emergente del editor; dueño, 2027-01-02). Solo con sus medidas,
// para poder mirarlo en cada cambio. Lo que cuelga del techo no cuenta; una sección va con su esquinero.
export const CERCA_TECHO = 5;
export function cercaDelTecho(modelo) {
  const techo = altoTecho(modelo); if (!techo) return [];
  return [...(modelo.modulos || []).filter((m) => !m.anexo).map((m) => ({ m: m.id, x: m })), ...(modelo.objetos || []).filter((o) => o.tipo !== 'colgante').map((o) => ({ o: o.id, x: o }))]
    .map(({ x, ...ref }) => ({ ...ref, nombre: x.nombre || 'Mueble', techo, libre: Math.round((techo - (+x.elevacion || 0) - +x.alto) * 10) / 10 })).filter((a) => a.libre <= CERCA_TECHO);
}
export const textoTecho = (a) => (a.libre < 0 ? `«${a.nombre}» pasa el techo por ${cm(-a.libre)} cm (techo a ${cm(a.techo)} cm).` : a.libre ? `«${a.nombre}» queda a ${cm(a.libre)} cm del techo (${cm(a.techo)} cm).` : `«${a.nombre}» queda justo contra el techo (${cm(a.techo)} cm), sin holgura.`);

// caja derecha (en el espacio) que envuelve un sólido: descarta rápido lo que está lejos
function envolver(b) {
  const r = b.M.r, t = b.M.t, h = b.h, e = [0, 1, 2].map((i) => Math.abs(r[i * 3]) * h[0] + Math.abs(r[i * 3 + 1]) * h[1] + Math.abs(r[i * 3 + 2]) * h[2]);
  return { b, O: obb(b.M, h), min: t.map((v, i) => v - e[i]), max: t.map((v, i) => v + e[i]) };
}
const SIN = [0, 0, 0];
const seTocan = (A, B, d = SIN) => [0, 1, 2].every((i) => A.min[i] + d[i] < B.max[i] - .01 && A.max[i] + d[i] > B.min[i] + .01);
const mover = (O, d) => (d === SIN ? O : { ...O, c: [O.c[0] + d[0], O.c[1] + d[1], O.c[2] + d[2]] });
const cubierta = (x) => /^cubierta|^regrueso|^respaldo/.test(x.b.ref.split('|')[1] || '');
const seMeten = (a, b, d = SIN, tol = TOL) => seTocan(a, b, d) && cruce(mover(a.O, d), b.O) > tol;

// cuánto hay que correr las piezas A, y hacia qué lado (mirando el mueble de frente), para que dejen de meterse en B sin
// meterse en lo demás (`resto`) ni en el piso. Si no hay lugar hacia ningún lado, lo más corto, con libre = false.
function correr(A, B, rot, resto, max = 60) {
  const base = Math.min(...A.map((a) => a.min[1])); let apretado = null;
  const [fx, fz] = girar(0, 1, rot), [dx, dz] = girar(1, 0, rot);
  const LADOS = [['a la izquierda', [-dx, 0, -dz]], ['a la derecha', [dx, 0, dz]], ['hacia adelante', [fx, 0, fz]], ['hacia atrás', [-fx, 0, -fz]], ['hacia arriba', [0, 1, 0]], ['hacia abajo', [0, -1, 0]]];
  for (let c = .5; c <= max; c += .5) for (const [lado, v] of LADOS) {
    const d = v.map((x) => x * c);
    if (base + d[1] < -TOL || A.some((a) => B.some((b) => !(cubierta(a) && cubierta(b)) && seMeten(a, b, d, .25)))) continue; // .25: la cubierta se dibuja 2 mm más larga por lado
    if (!A.some((a) => resto.some((b) => seMeten(a, b, d)))) return { cm: c, lado, libre: true };
    apretado ||= { cm: c, lado, libre: false };
  }
  return apretado;
}

export function revisarEncaje(modelo, mats = {}) {
  const avisos = [], sin = [], mods = modelo.modulos || [], porId = new Map(mods.map((m) => [m.id, m]));
  const unidad = (id) => porId.get(id)?.anexo?.esq || id;
  const nombre = (m) => `«${m.nombre || 'Mueble'}»`;
  const poner = (m, nivel, tipo, que, arreglo, o) => avisos.push({ id: m ? unidad(m.id) : '', o: o || '', nivel, tipo, mueble: m ? porId.get(unidad(m.id))?.nombre || m.nombre || 'Mueble' : '', que, arreglo });

  const obra = escenario(modelo, '', mats, true);
  const W = muros(modelo.espacio).filter((w) => !w.oculto), piezas = new Map(), objetos = new Map(), paredes = [];
  for (const b of obra.cuerpos) {
    const p = b.ref.split('|');
    if (p[0] === 'muro') { paredes.push(envolver(b)); continue; }
    if (p[0] === 'obj') { const o = (modelo.objetos || []).find((x) => x.id === p[1]); if (o && o.tipo !== 'colgante') (objetos.get(o.id) || objetos.set(o.id, []).get(o.id)).push(envolver(b)); continue; }
    if (!b.mod || p[1] === 'a' || p[1] === 'junta' || (p[1] === 'esq' && p[2] === 'div')) continue; // la cuba pasa por el calado de la cubierta; la diagonal del space corner se corta a 45° en el taller
    const u = unidad(b.mod); (piezas.get(u) || piezas.set(u, []).get(u)).push(envolver(b));
  }
  const enL = new Set(unionesL(modelo).flatMap((u) => [`${u.A.id}|${u.B.id}`, `${u.B.id}|${u.A.id}`]));

  // ---------- 1) piezas encimadas
  const grupos = [...[...piezas].map(([id, c]) => ({ m: porId.get(id), c })), ...[...objetos].map(([id, c]) => ({ o: modelo.objetos.find((x) => x.id === id), c }))];
  const choque = (A, B) => { const a = [], b = new Set(); for (const x of A) for (const y of B) if (!(cubierta(x) && cubierta(y)) && seMeten(x, y)) { a.push(x); b.add(y); } return a.length ? { x: a[0], y: [...b][0] } : null; };
  const quien = (g) => (g.m ? nombre(g.m) : `«${g.o.nombre || g.o.tipo}»`);
  // lo que hay alrededor y hoy no estorba: el arreglo propuesto no puede chocar con eso
  const alrededor = (g, salvo) => [...grupos.filter((q) => q !== g && q !== salvo).map((q) => q.c), ...(salvo ? [paredes] : [])].filter((c) => !choque(g.c, c)).flat();
  for (let i = 0; i < grupos.length; i++) {
    const g = grupos[i];
    for (let j = i + 1; j < grupos.length; j++) {
      const h = grupos[j];
      if (g.m && h.m && (enL.has(`${g.m.id}|${h.m.id}`) || g.m.union?.con === h.m.id)) continue; // comparten piezas a propósito
      const r = choque(g.c, h.c); if (!r) continue;
      const mueve = h.o ? h : g, otro = mueve === h ? g : h;
      const prueba = (a, b) => correr(a.c, b.c, +(a.m || a.o).rotacion || 0, alrededor(a, b));
      const s = prueba(mueve, otro);
      const s2 = !s?.libre && g.m && h.m ? prueba(otro, mueve) : null; // quizás el que se puede correr es el otro
      const con = nombreContra(modelo, { ref: r.y.b.ref, mod: r.y.b.mod, an: null });
      poner(g.m, 'rojo', 'encimado', g.m && h.m ? `${quien(g)} y ${quien(h)} ocupan el mismo lugar (topa con ${con}).` : `${quien(mueve)} no cabe: se mete en ${otro.m ? nombreContra(modelo, { ref: r.x.b.ref, mod: r.x.b.mod, an: null }) : quien(otro)}.`,
        s2?.libre ? `Calza al correr ${quien(otro)} ${cm(s2.cm)} cm ${s2.lado}.` : s?.libre ? `Calza al correr ${quien(mueve)} ${cm(s.cm)} cm ${s.lado}.` : 'No hay lugar para correrlos. Hay que cambiar de lugar o de medida uno de los dos.', h.o?.id || g.o?.id);
    }
    const r = choque(g.c, paredes); if (!r) continue;
    const s = correr(g.c, paredes, +(g.m || g.o).rotacion || 0, alrededor(g, null));
    poner(g.m, 'rojo', 'muro', `${quien(g)} se mete en ${nombreContra(modelo, { ref: r.y.b.ref, mod: '' })}.`, s ? (s.libre ? `Calza al correrlo ${cm(s.cm)} cm ${s.lado}, o con esa medida menos.` : `Le sobran ${cm(s.cm)} cm, y no hay lugar para correrlo: hay que achicarlo.`) : 'Revisa su posición y sus medidas contra el muro.', g.o?.id);
  }

  // ---------- 2) techo
  const techo = altoTecho(modelo);
  const alto = (c) => Math.max(...c.map((x) => x.max[1])), bajo = (c) => Math.min(...c.map((x) => x.min[1]));
  if (!techo) sin.push('Techo y muros: el lugar no tiene muros dibujados.');
  else for (const g of grupos) {
    const sobra = alto(g.c) - techo;
    if (sobra > .05) poner(g.m, 'rojo', 'techo', `${quien(g)} llega a ${cm(alto(g.c))} cm y el techo está a ${cm(techo)} cm.`, `Le sobran ${cm(sobra)} cm de alto.`, g.o?.id);
    else if (sobra >= -CERCA_TECHO - .05) poner(g.m, 'amarillo', 'cerca', `${quien(g)} queda a ${cm(Math.max(0, -sobra))} cm del techo (${cm(techo)} cm).`, 'Mide el alto del lugar en varios puntos: un techo desnivelado puede comerse esa holgura.', g.o?.id);
  }

  for (const { m, c } of grupos) {
    if (!m || m.artefacto) continue;
    const otros = grupos.filter((g) => g.m && g.m !== m), piso = +m.elevacion || 0;
    // ---------- 3) levantar armado un mueble alto: acostado y girando sobre un canto, lo que manda es su diagonal
    const H = +m.alto, menor = Math.min(+m.ancho, +m.profundidad), Z = +m.zocalo || 0;
    if (techo && !esAereo(m) && m.tipo !== 'esquinero' && piso < TOL && H <= techo) {
      const diag = Math.hypot(H, menor), libre = Math.hypot(H - Z, menor);
      if (diag > techo) poner(m, 'amarillo', 'levantar', `${nombre(m)} no se puede levantar armado: al pararlo ocupa ${cm(diag)} cm y el techo está a ${cm(techo)} cm.`,
        Z && libre <= techo ? `Sí se levanta sin el zócalo puesto (${cm(libre)} cm): hay que montarlo sobre el zócalo en el lugar.` : 'Hay que armarlo de pie en el lugar o hacerlo en dos cuerpos.');
    }
    // ---------- 4) en qué se sostiene
    const base = bajo(c), debajo = (d) => otros.some((g) => g.c.some((y) => c.some((x) => x.min[1] < base + 2 && Math.abs(y.max[1] - base) <= d && Math.min(x.max[0], y.max[0]) - Math.max(x.min[0], y.min[0]) > 1 && Math.min(x.max[2], y.max[2]) - Math.max(x.min[2], y.min[2]) > 1)));
    if (base <= TOL || debajo(TOL)) continue;
    if (!W.length) { if (esAereo(m)) sin.push(`Anclaje de ${nombre(m)}: no hay muros dibujados.`); continue; }
    // el soporte de arriba va atornillado al muro: se mira en 20 puntos del ancho si hay muro (y no ventana) detrás
    const yS = (+m.elevacion || 0) + H - 5, N = 20; let hay = 0;
    for (let i = 0; i < N; i++) {
      const [dx, dz] = girar((i + .5) * +m.ancho / N, -ANCLA / 2, +m.rotacion || 0), q = [+m.x + dx, yS, +m.z + dz];
      const P = obb({ r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: q }, [ANCLA / 2, 1, ANCLA / 2]);
      if (paredes.some((w) => cruce(P, w.O) > .01)) hay++;
    }
    const parte = Math.round(hay / N * 100);
    if (!hay) {
      const deLado = otros.some((g) => !esAereo(g.m) && g.c.some((y) => c.some((x) => [0, 1, 2].every((i) => x.min[i] < y.max[i] + .3 && x.max[i] > y.min[i] - .3)))); // ej. sobre el refrigerador, entre 2 torres
      poner(m, deLado ? 'amarillo' : 'rojo', 'sosten', `${nombre(m)} está a ${cm(base)} cm del piso y no tiene muro detrás de su soporte de arriba.`, deLado ? 'Solo se puede fijar al mueble que toca: confirma que lo sostiene.' : 'Acércalo a un muro, o apóyalo en el piso o en otro mueble.');
    } else if (hay < N) poner(m, 'amarillo', 'sosten', `${nombre(m)} solo tiene muro detrás en el ${parte}% de su soporte de arriba.`, 'En el resto no hay dónde poner anclajes (ventana, puerta o fin del muro).');
    else if (!esAereo(m)) poner(m, 'amarillo', 'sosten', `${nombre(m)} queda en el aire, a ${cm(base)} cm del piso.`, 'Va colgado del muro, y los anclajes solo se cuentan en los muebles aéreos: agrégalos, o bájalo al piso.');
  }

  // ---------- 5) ventanas y puertas tapadas: lo que queda a menos de 5 cm delante del hueco
  for (const w of W) {
    const { u, O, rot } = ejeMuro(w), F = desfasesDe(w);
    for (const v of vanosDe(w)) {
      const d = v.desde + v.ancho / 2, atras = desfaseEn(F, d), t = [O[0] + u[0] * d + w.n[0] * (2.5 - atras), v.antepecho + v.alto / 2, O[1] + u[1] * d + w.n[1] * (2.5 - atras)];
      const g = (rot * Math.PI) / 180, M = { r: [Math.cos(g), 0, Math.sin(g), 0, 1, 0, -Math.sin(g), 0, Math.cos(g)], t }, P = envolver({ M, h: [v.ancho / 2, v.alto / 2, 2.5] });
      for (const { m, c } of grupos) {
        if (!m) continue;
        const X = c.filter((x) => seTocan(x, P) && cruce(x.O, P.O) > .1); if (!X.length) continue;
        const a = X.map((x) => [0, 1, 2].reduce((s, i) => s + Math.abs(x.O.a[i][0] * u[0] + x.O.a[i][2] * u[1]) * x.O.h[i], 0)), ce = X.map((x) => (x.O.c[0] - O[0]) * u[0] + (x.O.c[2] - O[1]) * u[1]);
        const ancho = Math.min(v.desde + v.ancho, Math.max(...ce.map((q, i) => q + a[i]))) - Math.max(v.desde, Math.min(...ce.map((q, i) => q - a[i])));
        const altoT = Math.min(v.antepecho + v.alto, alto(X)) - Math.max(v.antepecho, bajo(X));
        if (ancho > 1 && altoT > 1) poner(m, 'amarillo', 'vano', `${nombre(m)} tapa ${cm(ancho)} × ${cm(altoT)} cm de ${VANOS[v.tipo].puerta ? 'la puerta' : v.tipo === 'vano' ? 'el vano' : 'la ventana'} del muro${w.etiqueta ? ` «${w.etiqueta}»` : ''}.`, 'Córrelo o cambia su medida si ese hueco debe quedar libre.');
      }
    }
  }
  return { avisos, sin };
}

// Lo que el revisor de aperturas no mira en un mueble, para decirlo en vez de darlo por bueno
export function sinRevisar(modelo) {
  const out = [];
  for (const m of modelo.modulos || []) {
    if (m.tipo === 'esquinero' && !m.solucion) out.push(`Aperturas de «${m.nombre || 'Esquinero'}»: falta elegir el tipo de esquina.`);
    const filas = (F) => (F || []).flatMap((f) => (f?.tipo === 'sub' ? (f.columnas || []).flatMap((c) => filas(c.frentes)) : [f]));
    const n = (m.columnas || []).flatMap((c) => filas(c.frentes)).filter((f) => /^puerta/.test(f?.tipo || '') && !f.escondida && f.bisagra === 'arriba' && f.pistones !== 0).length;
    if (n && !m.artefacto) out.push(`Pistones de «${m.nombre || 'Mueble'}»: falta la ficha del pistón para saber el espacio y la fuerza que necesita${n > 1 ? ` (${n} secciones)` : ''}.`);
  }
  return out;
}
