// Pistones a gas de una tapa o cubierta que sube sobre una bisagra (dueño, 2026-12-12). Matemática pura, sin dibujo: la usan
// el modelo 3D, el panel del editor y las láminas de taller, y sirve para cualquier pistón (otros largos) en proyectos futuros.
//
// Plano de corte vertical, medidas en cm, con el origen en el EJE DE LA BISAGRA:
//   z = hacia adelante, y = hacia arriba (los puntos de abajo tienen y negativo).
// Un pistón tiene 2 medidas reales: largo extendido (La) y largo comprimido (Lc), de centro a centro de sus ojales.
// El apoyo de abajo (A) va en el costado del mueble (no se mueve); el de arriba (B) va en el bastidor de la tapa y gira con ella.
//
// Fórmula (teorema del coseno), con el vértice en la bisagra: si a = |A| y b = |B| son las distancias de cada apoyo al eje y θ
// es el ángulo entre esas 2 rectas, el largo del pistón es  L = √(a² + b² − 2·a·b·cos θ).
//   Cerrado: L = Lc con θ = θ0.   Abierto α°: L = La con θ = θ0 + α  (la tapa gira y B se acerca a A por delante).
// Dado A, Lc, La y α se despeja B con la intersección de 2 círculos (resolverArriba), que es esa misma ecuación resuelta.
const RAD = Math.PI / 180;

// Pistón de referencia del dueño (2026-12-12): extendido 250–252 mm y comprimido 156–167 mm entre centros de rótula. Se diseña con el
// extendido MÍNIMO (nunca se pasa de su largo) y el comprimido MÁXIMO (cualquier unidad de la serie alcanza a cerrar).
export const PISTON_25 = { largo: 25, comprimido: 16.7 };
export const FUERZA_PRACTICA = 600, FUERZA_MAXIMA = 1000; // N por pistón: sobre la práctica es caro y raro de conseguir; sobre la máxima, inviable
export const DENSIDADES = { 'Granito': 2700, 'Mármol': 2700, 'Cuarzo': 2400, 'Piedra sinterizada': 2400, 'Solid Surface': 1700, 'HPL compacto': 1400, 'Postformado': 800, 'Madera maciza': 700 }; // kg/m³ de partida, editables
export const APOYO_ABAJO = { dz: 4, dy: -18 };          // costado del mueble: 4 cm adelante y 18 cm bajo la bisagra (medida del dueño)

// punto (z, y) girado α° con la tapa: el frente sube
export function girarPunto(p, grados) {
  const a = grados * RAD, c = Math.cos(a), s = Math.sin(a);
  return { z: p.z * c - p.y * s, y: p.y * c + p.z * s };
}
const dist = (p, q) => Math.hypot(p.z - q.z, p.y - q.y);

// largo del pistón con la tapa a «grados»
export const largoEn = (A, B, grados) => dist(A, girarPunto(B, grados));

// Apoyo de arriba (en la tapa) para que el pistón mida Lc cerrado y La abierto a «grados». null si no hay solución.
export function resolverArriba(A, Lc, La, grados) {
  const Q = girarPunto(A, -grados), dz = Q.z - A.z, dy = Q.y - A.y, d = Math.hypot(dz, dy);
  if (!(d > 1e-6) || d > Lc + La || d < Math.abs(Lc - La)) return null;
  const a = (Lc * Lc - La * La + d * d) / (2 * d), h = Math.sqrt(Math.max(0, Lc * Lc - a * a));
  const mz = A.z + a * dz / d, my = A.y + a * dy / d;
  const sol = [{ z: mz + h * dy / d, y: my - h * dz / d }, { z: mz - h * dy / d, y: my + h * dz / d }];
  // la buena queda adelante del eje y lo más arriba posible (junto al bastidor), no colgando del mueble
  return sol.filter((p) => p.z > 0).sort((p, q) => q.y - p.y)[0] || null;
}

// hasta qué ángulo llega la tapa sin que el pistón pase de su largo extendido
export function alcance(A, B, La, maximo = 110) {
  let g = 0;
  for (let x = 0; x <= maximo + 1e-9; x += .5) { if (largoEn(A, B, x) > La + .05) break; g = x; }
  return g;
}

// Brazo de palanca y fuerza que hace falta, con la tapa a «grados»: el peso (kg) actúa en su centro de gravedad a «cg» cm de la
// bisagra (cerrada, en horizontal) y los «n» pistones empujan a lo largo de su recta. h = distancia del eje a esa recta.
export function esfuerzo(A, B, { peso = 35, cg = 30, grados = 0, n = 2 } = {}) {
  const P = girarPunto(B, grados), v = { z: P.z - A.z, y: P.y - A.y }, l = Math.hypot(v.z, v.y) || 1;
  const h = Math.abs(P.z * v.y - P.y * v.z) / l;
  const momento = peso * 9.81 * cg * Math.cos(grados * RAD) / 100; // N·m del peso respecto a la bisagra
  const fuerza = h > .3 ? momento / (h / 100) / n : Infinity; // N por pistón para equilibrar el peso a este ángulo
  return { h, momento, fuerza, kgf: fuerza / 9.81 };
}

// Todo junto, para un mueble. Entrada en cm / kg / grados / N:
//   { largo, comprimido, grados (apertura deseada), abajo: {dz, dy}, peso, cg, n (pistones), fuerza (N del pistón elegido, opcional) }
export function planPiston({ largo = PISTON_25.largo, comprimido = PISTON_25.comprimido, grados = 80, abajo = APOYO_ABAJO, peso = 35, cg = 30, n = 2, fuerza = 0 } = {}) {
  const A = { z: abajo.dz, y: abajo.dy }, La = +largo, Lc = Math.min(+comprimido, La - 1), D = cg * 2;
  let B = resolverArriba(A, Lc, La, grados), ok = !!B;
  if (!B) B = { z: 10, y: -1.5 }; // sin solución exacta: apoyo de partida, y el alcance real queda a la vista
  const llega = Math.min(110, alcance(A, B, La));
  if (ok && llega < grados - .6) ok = false; // el pistón se estira de más antes de llegar al ángulo pedido (pasa con un comprimido muy largo)
  const tope = ok ? grados : Math.min(grados, llega);
  const e = (g, nn = n) => esfuerzo(A, B, { peso, cg, grados: g, n: nn });
  const req = []; for (let g = 0; g <= tope + 1e-9; g += 1) req.push([g, e(g).fuerza]);
  const sostener = Math.max(...req.filter(([g]) => g >= tope / 2).map(([, f]) => f)); // N por pistón para que quede quieta en cualquier punto de la mitad de arriba del recorrido
  const equilibrio = Math.max(...req.map(([, f]) => f));                              // N por pistón para que pese casi nada en todo el recorrido
  const recomendado = Number.isFinite(sostener) ? Math.ceil(sostener * 1.05 / 10) * 10 : Infinity;
  const usada = +fuerza > 0 ? +fuerza : recomendado;
  const eC = e(0), eA = e(tope), tn = (hh, f) => n * f * hh / 100; // torque de los pistones (N·m)
  const abrirN = Number.isFinite(usada) ? Math.max(0, eC.momento - tn(eC.h, usada)) / (D / 100) : Infinity;   // lo que hay que levantar a mano desde cerrada
  const bajarN = Number.isFinite(usada) ? Math.max(0, tn(eA.h, usada) - eA.momento) / (D / 100) : 0;         // lo que hay que empujar para bajarla desde abierta
  const total = Number.isFinite(sostener) ? sostener * n : Infinity, nPist = Number.isFinite(total) ? Math.max(2, Math.ceil(total / FUERZA_PRACTICA / 2) * 2) : null;
  const problemas = [], avisos = [];
  if (!ok) problemas.push(`Geométricamente inviable: con un pistón de ${cmt(La)} cm extendido y ${cmt(Lc)} comprimido y ese apoyo de abajo, la cubierta llega a ${llega}° y no a ${grados}°. Usa un pistón más largo, uno con más carrera o mueve el apoyo de abajo.`);
  if (ok && eA.h < 1.5) problemas.push(`Mecánicamente inviable: a ${Math.round(tope)}° el pistón queda a ${cmt(eA.h)} cm del eje y casi no hace palanca. Mueve los apoyos para que quede más lejos de la bisagra.`);
  else if (Number.isFinite(sostener) && sostener > FUERZA_MAXIMA) problemas.push(`Físicamente inviable: harían falta ${Math.round(sostener)} N por pistón para sostener ${cmt(peso)} kg (sobre ${FUERZA_MAXIMA} N no se consiguen en este largo). ${nPist ? `Con ${nPist} pistones serían ${Math.round(total / nPist)} N cada uno. ` : ''}Aleja el apoyo de arriba de la bisagra o aligera la cubierta.`);
  else if (Number.isFinite(sostener) && sostener > FUERZA_PRACTICA) avisos.push(`Fuerza alta: ${Math.round(sostener)} N por pistón. Con ${nPist} pistones serían ${Math.round(total / nPist)} N cada uno, más fáciles de conseguir.`);
  if (+fuerza > 0 && Number.isFinite(sostener) && +fuerza < sostener * .97) problemas.push(`El pistón elegido (${Math.round(fuerza)} N) no sostiene la cubierta abierta: faltan unos ${Math.round(sostener - fuerza)} N por pistón y se baja sola. Necesitas al menos ${Math.ceil(sostener / 10) * 10} N.`);
  if (+fuerza > 0 && bajarN / 9.81 > 8) avisos.push(`Con ${Math.round(fuerza)} N cuesta bajarla: hay que empujar unos ${Math.round(bajarN / 9.81)} kgf en el frente. Prueba con ${recomendado} N.`);
  if (abrirN / 9.81 > 15) avisos.push(`Para abrirla desde cerrada hay que levantar unos ${Math.round(abrirN / 9.81)} kgf en el frente (con ${Number.isFinite(usada) ? Math.round(usada) : '—'} N por pistón). Es normal en una cubierta pesada: ayúdate con una manilla o súbele fuerza si el brazo lo permite.`);
  return {
    ok, A, B, La, Lc, carrera: La - Lc, grados: tope, alcance: llega, peso, n, D,
    cerrado: largoEn(A, B, 0), abierto: largoEn(A, B, tope),
    arriba: { dz: B.z, dy: B.y }, abajo: { dz: A.z, dy: A.y },
    esf: { cerrada: eC, abierta: eA },
    necesarios: { sostener, equilibrio, recomendado, usada, porPiston: n, nPistones: nPist, kgfAbrir: abrirN / 9.81, kgfBajar: bajarN / 9.81 },
    estado: problemas.length ? 'inviable' : avisos.length ? 'aviso' : 'ok', problemas, avisos,
    aviso: problemas[0] || '',
  };
}
const cmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

// Texto HTML que comparten el editor y el estudio: cotas reales, N necesarios y advertencias (clases del panel: ed-ayuda)
export function resumenPiston(pl, f = cmt) {
  const N = pl.necesarios, nn = (v) => (Number.isFinite(v) ? `${Math.round(v)} N` : '—'), kg = (v) => (Number.isFinite(v) ? `${Math.round(v / 9.81)} kgf` : '');
  const col = pl.estado === 'inviable' ? '#b4322e' : pl.estado === 'aviso' ? '#a97d4d' : '#4a7c59';
  const d = pl.dim || {};
  return `<p class="ed-ayuda"><b>Cotas reales de los apoyos</b> (desde el eje de la bisagra): <b>A</b> en el costado del mueble, ${f(pl.A.z)} cm adelante y ${f(-pl.A.y)} cm bajo la bisagra; <b>B</b> en el bastidor, ${f(pl.B.z)} cm adelante y ${f(-pl.B.y)} cm ${pl.B.y > 0 ? 'sobre' : 'bajo'} la bisagra. El pistón mide ${f(pl.cerrado)} cm cerrado y ${f(pl.abierto)} cm a ${Math.round(pl.grados)}°.</p>
    <p class="ed-ayuda"><b>Peso a sostener: ${f(pl.peso)} kg</b>${d.ancho ? ` (${f(d.ancho)} × ${f(d.fondo)} cm × ${f(d.espesor)} cm × ${Math.round(d.dens)} kg/m³${d.extra ? ` + ${f(d.extra)} kg extra` : ''})` : ''}. Hacen falta <b>${nn(N.sostener)} (${kg(N.sostener)}) por pistón</b>, ${pl.n} pistones, para que quede abierta; con unos <b>${nn(N.recomendado)}</b> queda firme sin que cueste bajarla. Para que casi no pese en todo el recorrido serían ${nn(N.equilibrio)}.${N.nPistones && N.nPistones > pl.n ? ` Con ${N.nPistones} pistones serían ${nn(N.sostener * pl.n / N.nPistones)} cada uno.` : ''}</p>
    <p class="ed-ayuda">Con ${nn(N.usada)} por pistón: abrirla desde cerrada pide levantar unos ${Math.round(N.kgfAbrir)} kgf en el frente y bajarla, empujar ${Math.round(N.kgfBajar)} kgf.</p>
    ${[...pl.problemas.map((t) => ['⛔ ', t]), ...pl.avisos.map((t) => ['⚠ ', t])].map(([i, t]) => `<p class="ed-ayuda" style="color:${col}"><b>${i}${t}</b></p>`).join('')}
    ${pl.estado === 'ok' ? `<p class="ed-ayuda" style="color:${col}"><b>✓ Viable: el pistón y sus apoyos calzan.</b></p>` : ''}`;
}

// Medidas del mueble que el editor y el estudio dejan elegir: [mínimo, máximo, de partida]. tapa_abajo_dy se escribe como «bajo la
// bisagra» (positivo) y se guarda negativo. Una medida igual a la de partida (o vacía) se borra del mueble.
export const CAMPOS_TAPA = { tapa_grados: [5, 110, 80], tapa_piston: [15, 60, 25], tapa_comprimido: [8, 55, 16.7], tapa_abajo_dz: [-10, 30, 4], tapa_abajo_dy: [3, 50, 18], tapa_espesor: [1, 10, 3], tapa_densidad: [300, 3500, 2700], tapa_extra: [0, 60, 0], tapa_fuerza: [20, 2000, 0] };
export function ponerCampoTapa(m, k, v) {
  const c = CAMPOS_TAPA[k]; if (!c) return false;
  const [lo, hi, def] = c, vacio = (k === 'tapa_fuerza' || k === 'tapa_extra') && !(+v > 0), x = Math.max(lo, Math.min(hi, +v));
  if (vacio || !Number.isFinite(x) || Math.abs(x - def) < 1e-9) delete m[k]; else m[k] = k === 'tapa_abajo_dy' ? -x : x;
  return true;
}
