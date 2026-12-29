// Esquina con cajones escondidos (dueño, 2026-12-01). Una placa fija tapa el rincón y al lado va UNA puerta de la misma
// medida, con 2 bisagras de 180° al lado contrario de la esquina: abre completa sobre los cajones o puerta vecinos.
// - Detrás de la puerta, una jaula antivuelco (4 soportes verticales de 10 cm entre su base y su techo) con sus cajones
//   (1 par cada uno, en soportes horizontales de 10 cm). Sale hacia adelante y se corre al lado de la bisagra, pasando
//   a 1 cm de la puerta abierta y los tiradores: el fondo de la jaula se calcula desde la salida de su corredera.
// - Detrás de la placa, una base de melamina con los cajones escondidos: se corre hasta donde estaba la jaula y desde ahí
//   cada cajón sale hacia adelante (1 par cada uno), a la vista y fuera del mueble.
// Correderas: jaula 4 pares (2 abajo y 2 arriba) + n; base del rincón 1 + n. Con 2 cajones, 9; con 3, 11.
// Entre la placa y la puerta no va división ni repisas. Lo marcado «por confirmar» falta que el dueño lo defina.
// Se guarda en el frente de la placa: { tipo: 'panel', rincon: { cajones: 2 | 3, hacia? } }.
//
// Dos carros en L (dueño, 2026-12-10, con video): rincon: { repisas: 1..3, lateral: true, atras? }.
// - Carro de adelante: una L (un costado vertical y la base de la bandeja de abajo) con 1 a 3 bandejas con frente, casi
//   cajones, que comparten ese costado. En su otra cara van 3 rieles que lo unen al carro de atrás: sale al frente.
// - Carro de atrás (escondido tras la placa): una U (costado, base y costado) sobre correderas bajo su base. Se corre
//   hacia la puerta llevándose adelante al otro, y ahí sus cajones salen al frente con correderas a los 2 lados.
// Correderas: 3 rieles se cobran como 2 juegos (como en el especiero) + 1 juego para correr + 1 juego por cajón de atrás.
// Perillas: borde (alto de las bandejas), arriba (libre para cubeta y sifón), aire, corredera (largo; si no, el mayor que quepa).
import { celdas, cuerpoDe, tablero, tiradorDef } from './modelo.js';

export const PLACA_MIN = 20;  // ancho mínimo de la placa fija (cm)
export const HOLGURA = 1.25;  // por lado, para las correderas (la misma de los demás cajones)
export const BISAGRAS_180 = 2;
export const PUERTA_MAX = 60;       // [por confirmar] hasta dónde va la puerta del rincón en 1 hoja (como en el brazo de un esquinero)
const SOPORTE = 10;           // soporte delantero del basal y soportes de la jaula y de la base (cm)
const AIRE = 1;               // entre la jaula que sale y la puerta abierta con sus tiradores (cm)
const TIRADOR_PREVISTO = 3.5; // lo que sobresale una barra: se usa si el mueble aún no tiene tiradores puestos
export const RETIRO = .5;            // la jaula guardada queda este poco detrás de la puerta cerrada
const LUZ = .3;
const CORREDERAS = [25, 30, 35, 40, 45, 50, 55, 60];
const corredera = (largo) => CORREDERAS.filter((l) => l <= largo + .05).pop() || CORREDERAS[0];
const r1 = (v) => Math.round(v * 10) / 10;
const cm = (v) => String(r1(v)).replace('.', ',');
// Cuánto sobresale un tirador del frente
const saliente = (t) => Math.max(0, ...(tiradorDef(t.modelo)?.piezas || []).map((p) => p.z + p.d / 2));

// El panel fijo puede ser una placa de frente (la de siempre) o una DIVISIÓN (dueño, 2026-12-29): la división es la de siempre entre
// 2 columnas (15 mm, tapacanto solo al frente) y la puerta cubre los dos compartimentos: el carro de atrás espera en la mitad pegada
// a la división y se corre hacia la otra. Se guarda en la puerta: { tipo: 'puerta', rincon: { lateral: true, repisas, division: 'izq' | 'der' } }.
export const esRincon = (f) => !!f?.rincon && (f.tipo === 'panel' || (f.tipo === 'puerta' && !!f.rincon.division));
const admitePuerta = (c) => c?.frentes?.length === 1 && ['puerta', 'puerta_doble'].includes(c.frentes[0].tipo) && !c.frentes[0].escondida && !['arriba', 'abajo'].includes(c.frentes[0].bisagra);
// Columnas vecinas de la placa que sirven como su puerta
export const columnasPuerta = (m, col) => [col + 1, col - 1].filter((j) => admitePuerta(m?.columnas?.[j]));
// Columnas que son la puerta de un rincón (van en 1 sola hoja, con bisagras de 180°)
export function puertasRincon(m) {
  const out = new Set();
  if (!m || m.tipo !== 'base' || (m.anexo && !m.anexo.brazo)) return out;
  (m.columnas || []).forEach((c, col) => { const f = c.frentes?.find(esRincon), j = f && puertaDe(m, col, f); if (j != null) out.add(j); });
  return out;
}
export const puertaDe = (m, col, f) => { if (f.rincon?.division) return col; const js = columnasPuerta(m, col); return js.includes(col - 1) && f.rincon?.hacia === 'izq' ? col - 1 : js[0]; };

// Repisas con correderas (dueño, 2026-12-02): n detrás de la puerta (salen al frente) y n detrás de la placa (se corren
// de lado hasta el nicho de la puerta y salen al frente), intercaladas en alto. Cada una = base sin canto + 4 bordes de 10 cm
// por fuera de la base, unidos a 45° (canto arriba y abajo del largo). Puerta: 1 par; placa: 1 par al frente + 1 de lado.
export const BORDE_REPISA = 10;
// La repisa de la puerta mide de fondo lo mismo que su corredera y va al ras de adelante (dueño, 2026-12-07: «más corta»):
// así, afuera, deja libre el paso a la de la esquina, que queda este poco más corta para que no se rocen.
const AIRE_REPISA = .5;
const LIBRE_OCULTA = .5; // aire entre la repisa de la placa y la corredera oculta sobre la que pasa
const BORDE_VIDEO = 5; // según el video de referencia (2026-12-02): bandejas bajas; las de la placa solo se corren de lado, sobre un riel atrás
function geoRepisas({ n, T, esc, pue, y0, y1, Pk, s, video }) {
  // Cada nivel lleva 2 repisas EN LA MISMA LÍNEA (mismo alto): la principal (puerta) sale al frente y deja libre su lugar; la de la
  // esquina (placa) pasa de lado, sobre la corredera oculta, hasta ese lugar. La de la esquina no sale si la principal no salió.
  video = true; // una sola solución: la repisa escondida solo se corre de lado (1 par normal); las bandejas frontales llevan 1 normal + 1 oculta
  const borde = BORDE_REPISA, niv = n, paso = (y1 - y0) / niv;
  if (paso < borde + 1.4) return { error: `No hay alto para ${n} repisas de borde de ${borde} cm de cada lado (quedan ${cm(paso)} cm por repisa).` };
  const fondo = r1(Pk - 2 * HOLGURA), wP = r1(pue[1] - pue[0] - 2 * HOLGURA), wE = r1(esc[1] - esc[0] - 2 * HOLGURA);
  if (Math.min(wP, wE) < 25) return { error: `Las repisas quedarían de ${cm(Math.min(wP, wE))} cm de ancho: el mínimo es 25.` };
  const corr = corredera(fondo), desde = (esc[0] + esc[1]) / 2, hasta = (pue[0] + pue[1]) / 2, shift = r1(Math.abs(hasta - desde));
  const lado = CORREDERAS.find((l) => l >= shift - .05);
  if (!lado) return { error: `El recorrido de lado (${cm(shift)} cm) pasa de la corredera más larga (60).` };
  const nivel = (i) => y0 + i * paso + (paso - borde) / 2; // la repisa mide «borde» de alto
  // la de la placa va más arriba: lo más bajo de ella (su corredera de costado) queda 5 mm sobre la oculta (dueño, 2026-12-07)
  const oculto = borde / 2 - T / 2 - .9, sube = r1(Math.max(0, oculto + LIBRE_OCULTA - (borde / 2 - 1.8)));
  const puerta = Array.from({ length: n }, (_, i) => nivel(i)), placa = puerta.map((y) => y + sube);
  const fondoP = r1(Math.min(fondo, corr)), fondoE = r1(Math.min(fondo, fondoP + fondo - corr - AIRE_REPISA));
  return { fondo, fondoP, fondoE, wP, wE, corr, oculta: ocultaDe(fondo), lado, shift: s * shift, paso, borde, bordeCorto: Math.floor((borde + T) * 5) / 10, video: !!video, apoyo: r1(fondo - 2 * T), placa, puerta };
}

// Correderas ocultas (Kutz 2D, cierre suave; Imperial 126171–126173): 40, 45 y 50 cm. Las repisas de la puerta llevan UNA
// corredera telescópica normal en el costado hacia donde abre la puerta y UNA oculta, bajo la repisa, en la línea donde
// parte la repisa de la placa: las de la placa se corren de lado pasando por sobre ella (dueño, 2026-12-02).
export const CORREDERAS_OCULTAS = [40, 45, 50];
const ocultaDe = (largo) => CORREDERAS_OCULTAS.filter((l) => l <= largo + .05).pop() || CORREDERAS_OCULTAS[0];

// La geometría de cada rincón de un mueble. zT = espesor de la trasera de melamina (0 = cholguán).
export function rincones(m, zT = 0) {
  if (!m || m.tipo !== 'base' || (m.anexo && !m.anexo.brazo) || !m.columnas?.some((c) => c.frentes?.some(esRincon))) return [];
  const b = cuerpoDe(m).m, cs = celdas(b), T = tablero(b), W = +b.ancho, H = +b.alto, Z = +b.zocalo || 0, D = +b.profundidad, out = [];
  b.columnas.forEach((c, col) => {
    const f = c.frentes?.find(esRincon); if (!f) return;
    const mal = (error, arreglar = false) => out.push({ col, error, arreglar });
    if (f.rincon.division) { // la puerta con carros en L junto a una división: la mitad pegada a la división es donde espera el carro de atrás
      if (c.frentes.length !== 1 || f.tipo !== 'puerta') return mal('La puerta con carros en L debe ocupar todo el alto de su columna.');
      const Q = cs.find((k) => k.col === col && k.fila === 0); if (!Q) return;
      const s = f.rincon.division === 'der' ? -1 : 1, lado = s > 0 ? 'derecha' : 'izquierda'; // el carro se corre al lado contrario de la división; la bisagra, también
      const dentro = (x, hacia) => (x < .05 ? T : x > W - .05 ? W - T : x + hacia * T / 2), i0 = dentro(Q.x0, 1), i1 = dentro(Q.x1, -1), mid = (i0 + i1) / 2;
      const esc = s > 0 ? [i0, mid] : [mid, i1], pue = s > 0 ? [mid, i1] : [i0, mid], y0 = Z + T, Pk = D - (zT || .3);
      if ((f.bisagra || 'izquierda') !== lado) return mal(`La puerta es de 1 hoja y abre desde el lado contrario a la división (bisagra ${lado}).`, true);
      const avisosD = Q.w > PUERTA_MAX + .35 ? ['ancha'] : []; // más de 60 cm: se deja pero se advierte (dueño, 2026-12-29)
      const puestos = (b.tiradores || []).map(saliente), tir = puestos.length ? Math.max(...puestos) : TIRADOR_PREVISTO;
      if (!f.rincon.repisas || !f.rincon.lateral) return mal('Con división solo van los carros en L.');
      const g = geoLateral(f.rincon, { T, esc, pue, y0, y1: H - SOPORTE, Pk, tir, minCajon: 15 }); // con división, cada mitad de una puerta de 60 da cajones de ~18 cm
      if (g.error) return mal(g.error);
      out.push({ col, puerta: col, s, T, esc, pue, y0, z0: zT, z1: D, placa: 0, anchoPuerta: Q.w, tirador: r1(tir), modo: 'lateral', division: true, ...g, avisos: avisosD, pares: 3 + g.atras.n });
      return;
    }
    if (c.frentes.length !== 1) return mal('La placa fija debe ocupar todo el alto de su columna.');
    const j = puertaDe(b, col, f);
    if (j == null) return mal('Al lado de la placa debe ir una puerta de todo el alto (sin cajones ni filas).');
    const s = j > col ? 1 : -1, P = cs.find((k) => k.col === col && k.fila === 0), Q = cs.find((k) => k.col === j && k.fila === 0);
    if (!P || !Q) return;
    const interior = (x, hacia) => (x < .05 ? T : x > W - .05 ? W - T : x + hacia * T / 2);
    const borde = s > 0 ? P.x1 : P.x0, fuera = interior(s > 0 ? P.x0 : P.x1, s), lejos = interior(s > 0 ? Q.x1 : Q.x0, -s);
    const esc = [Math.min(fuera, borde), Math.max(fuera, borde)], pue = [Math.min(borde, lejos), Math.max(borde, lejos)];
    const n = +(f.rincon.repisas || f.rincon.cajones) === 3 ? 3 : 2, y0 = Z + T, y1 = H - SOPORTE, Pk = D - (zT || .3);
    const fp = b.columnas[j].frentes[0], lado = s > 0 ? 'derecha' : 'izquierda'; // la bisagra, al lado contrario de la esquina
    if (fp.tipo !== 'puerta' || (fp.bisagra || 'izquierda') !== lado) return mal(`La puerta del rincón es de 1 hoja y abre desde el lado contrario de la esquina (bisagra ${lado}).`, true);
    const ancha = Q.w > PUERTA_MAX + .35; // más de 60 cm: se deja pero se advierte (dueño, 2026-12-29)
    const puestos = (b.tiradores || []).filter((t) => t.col !== col).map(saliente), tir = puestos.length ? Math.max(...puestos) : TIRADOR_PREVISTO;
    if (f.rincon.repisas && f.rincon.lateral) {
      const g = geoLateral(f.rincon, { T, esc, pue, y0, y1, Pk, tir });
      if (P.w < PLACA_MIN - .05) return mal(`La placa mide ${cm(P.w)} cm: el mínimo es ${PLACA_MIN}.`);
      if (g.error) return mal(g.error);
      const resta3 = (i) => (i > 0 ? LUZ / 2 : 0) + (i < b.columnas.length - 1 ? LUZ / 2 : 0), avisos = [];
      // los carros los define la puerta de donde salen, no la placa: la placa puede medir lo que sea mientras detrás quepa el carro de atrás
      if (ancha) avisos.push('ancha');
      if (g.hueco - .5 < g.atras.ancho) avisos.push('placaCorta');
      out.push({ col, puerta: j, s, T, esc, pue, y0, z0: zT, z1: D, placa: P.w, anchoPuerta: Q.w, tirador: r1(tir), modo: 'lateral', ...g, avisos, pares: 3 + g.atras.n });
      return;
    }
    if (f.rincon.repisas) { // repisas con correderas (dueño, 2026-12-02): sin jaula ni base
      if (P.w < PLACA_MIN - .05) return mal(`La placa mide ${cm(P.w)} cm: el mínimo es ${PLACA_MIN}.`);
      const rep = geoRepisas({ n, T, esc, pue, y0, y1, Pk, s, video: !!f.rincon.video });
      if (rep.error) return mal(rep.error);
      const resta2 = (i) => (i > 0 ? LUZ / 2 : 0) + (i < b.columnas.length - 1 ? LUZ / 2 : 0), avisos = [];
      if (Math.abs((P.w - resta2(col)) - (Q.w - resta2(j))) > .45) avisos.push('desigual');
      out.push({ col, puerta: j, s, n, T, esc, pue, y0, y1, z0: zT, z1: D, placa: P.w, anchoPuerta: Q.w, tirador: r1(tir), modo: 'repisas', rep, avisos, pares: 2 * n });
      return;
    }
    // jaula: sale lo que mide su corredera y su fondo es lo que permite pasar a 1 cm de la puerta abierta y los tiradores
    const apilado = 2 * (HOLGURA + T), huecoJ = (y1 - y0 - 2 * apilado) / n, jw = pue[1] - pue[0] - 2 * HOLGURA;
    const salida = corredera(Pk - 2), jd = Math.floor((salida - RETIRO - 2 * T - tir - AIRE) * 2 + 1e-6) / 2;
    const jaula = { ancho: r1(jw), fondo: jd, apilado, hueco: huecoJ, soporte: r1(Math.min(SOPORTE, huecoJ)), salida, lado: corredera(jw),
      alto: r1(y1 - y0 - 2 * apilado), apoyo: r1(jd - 2 * SOPORTE),
      cajon: { ancho: r1(jw - 2 * T - 2 * HOLGURA), largo: jd, alto: r1(huecoJ - 2), corr: corredera(jd) } };
    // base de los cajones escondidos: va sobre las correderas de la jaula y bajo las de arriba
    const bw = esc[1] - esc[0] - 2 * HOLGURA, bd = Pk - 2 * HOLGURA, piso = y0 + HOLGURA + .5, techo = y1 - HOLGURA - .5;
    const huecoE = (techo - piso - T) / n;
    const base = { ancho: r1(bw), fondo: r1(bd), piso, alto: r1(techo - piso - T), hueco: huecoE, soporte: r1(Math.min(SOPORTE, huecoE)), apoyo: r1(bd - 2 * SOPORTE), corr: corredera(bw),
      cajon: { ancho: r1(bw - 2 * T - 2 * HOLGURA), largo: r1(bd), alto: r1(huecoE - 2), corr: corredera(bd) } };
    const avisos = [];
    if (P.w < PLACA_MIN - .05) return mal(`La placa mide ${cm(P.w)} cm: el mínimo es ${PLACA_MIN}.`);
    if (bw < CORREDERAS[0] || base.cajon.ancho < 15) return mal(`Detrás de la placa quedan ${cm(bw)} cm: no caben la base y sus cajones.`);
    if (jaula.cajon.ancho < 15 || jw < CORREDERAS[0]) return mal(`La puerta es muy angosta para la jaula (quedaría de ${cm(jw)} cm).`);
    if (jd < CORREDERAS[0]) return mal(`La jaula quedaría de ${cm(jd)} cm de fondo: el mueble es poco profundo para que pase.`);
    if (base.cajon.alto < 8 || jaula.cajon.alto < 8) return mal(`No hay alto para ${n} cajones.`);
    const resta = (i) => (i > 0 ? LUZ / 2 : 0) + (i < b.columnas.length - 1 ? LUZ / 2 : 0); // luz que pierde cada frente
    if (Math.abs((P.w - resta(col)) - (Q.w - resta(j))) > .45) avisos.push('desigual');
    if (jaula.cajon.alto < jaula.soporte - .05) avisos.push('bajo');
    out.push({ col, puerta: j, s, n, T, esc, pue, y0, y1, z0: zT, z1: D, placa: P.w, anchoPuerta: Q.w, tirador: r1(tir), jaula, base, avisos, pares: 2 * n + 5 });
  });
  return out;
}

// Los 2 carros en L. El de atrás se corre hasta toparse (o hasta donde da su corredera), sin que el costado del de adelante
// salga del hueco de la puerta; la U no puede ser más ancha que ese recorrido: si no, sus
// cajones quedarían tapados por la placa. Las bandejas de adelante van menos profundas que la corredera para que, afuera,
// pasen por delante de la puerta abierta y de los tiradores de al lado.
export const BORDE_LATERAL = { min: 5, max: 20, def: BORDE_REPISA };
export const CORREDERAS_LATERAL = [30, 35, 40, 45, 50, 55, 60, 65]; // Kutz H45 telescópica de 40 kg, Imperial 125033 a 125040 (dueño, 2026-12-10)
// Las 2 correderas de abajo van DE CANTO (dueño, 2026-12-11): cada una entre un listón que cuelga de la base del carro y
// otro parado sobre la base del mueble, de lado a lado, una cerca del fondo y otra cerca del frente.
export const LISTON = 4.6, CANTO_CORREDERA = 1.3; // alto del listón y grueso de la H45
export const BAJO_CARRO = 5; // de la base del mueble a la cara de abajo de la base del carro
function geoLateral(o, { T, esc, pue, y0, y1: tope, Pk, tir, minCajon = 20 }) {
  const n = (v, d) => Math.min(3, Math.max(1, Math.round(+v || d)));
  const nF = n(o.repisas, 2), nA = n(o.atras, nF), borde = Math.min(BORDE_LATERAL.max, Math.max(BORDE_LATERAL.min, +o.borde || BORDE_LATERAL.def));
  const arriba = Math.max(0, +o.arriba || 0), aire = o.aire != null ? Math.max(0, +o.aire) : AIRE, y1 = tope - arriba;
  const largos = CORREDERAS_LATERAL.filter((l) => l <= Pk - 2 + .05), L = largos.includes(+o.corredera) ? +o.corredera : largos.pop();
  if (!L) return { error: 'El mueble es poco profundo para las correderas de 30 cm.' };
  const yb = y0 + BAJO_CARRO, alto = y1 - yb - T; // desde la cara de arriba de las bases
  if (alto / Math.max(nF, nA) < borde + 2) return { error: `No hay alto para ${Math.max(nF, nA)} niveles con bandejas de ${cm(borde)} cm: quedan ${cm(alto / Math.max(nF, nA))} cm por nivel. Baja las bandejas, el espacio de arriba o la cantidad.` };
  const hueco = esc[1] - esc[0], abertura = pue[1] - pue[0];
  const viaje = Math.floor(Math.min(L, abertura - HOLGURA - T - 1) * 10) / 10; // el costado de la L termina 1 cm antes de la división
  const w = Math.floor(viaje * 10) / 10; // ancho de la U: lo define la puerta de donde salen los carros, no la placa (dueño, 2026-12-29)
  const frente = { n: nF, ancho: r1(abertura - 2 * HOLGURA - T), fondo: Math.floor((L - RETIRO - 2 * T - tir - aire) * 2 + 1e-6) / 2, alto: r1(alto) };
  const atras = { n: nA, ancho: w, fondo: r1(Pk - 2 * HOLGURA), alto: r1(alto), cajon: { ancho: r1(w - 2 * T - 2 * HOLGURA), fondo: L } };
  if (frente.fondo < 20) return { error: `Las bandejas de adelante quedarían de ${cm(frente.fondo)} cm de fondo: usa correderas más largas.` };
  if (frente.ancho < 20 || atras.cajon.ancho < minCajon) return { error: `Quedarían de ${cm(Math.min(frente.ancho, atras.cajon.ancho))} cm de ancho: el mínimo es ${frente.ancho < 20 ? 20 : minCajon}.` };
  const abajo = CORREDERAS_LATERAL.find((l) => l >= viaje - .5) || L; // la más corta que da el recorrido
  return { n: nA, y1, yb, borde, arriba, aire, corr: L, abajo, viaje, libre: Math.max(0, r1(hueco - w)), hueco: r1(hueco), frente, atras };
}

// Deja la placa y su puerta con la misma medida. Con «ancho», cada una pasa a medir eso y otra columna absorbe.
export function igualarRincon(m, col, ancho = null) {
  const f = m.columnas?.[col]?.frentes?.find(esRincon); if (!f) return 'No hay placa de rincón ahí.';
  if (f.rincon.division) { // sin placa: solo la bisagra queda al lado contrario de la división
    f.bisagra = f.rincon.division === 'izq' ? 'derecha' : 'izquierda'; delete f.hojas; m.puertas_manual = true;
    return ancho != null ? 'Con la división, el ancho de la puerta se cambia con su cota.' : '';
  }
  const j = puertaDe(m, col, f); if (j == null) return 'Al lado de la placa debe ir una puerta.';
  const cols = m.columnas, ult = cols.length - 1, resta = (i) => (i > 0 ? LUZ / 2 : 0) + (i < ult ? LUZ / 2 : 0); // luz que pierde cada frente
  const rp = resta(col), rq = resta(j);
  let suma = +cols[col].ancho + +cols[j].ancho;
  if (ancho != null) {
    if (ancho < PLACA_MIN) return `La placa mide al menos ${PLACA_MIN} cm.`;
    const nueva = 2 * ancho + rp + rq, otra = [j + (j - col), col - (j - col)].find((i) => cols[i]);
    if (otra == null) return 'El mueble solo tiene la placa y su puerta: cambia el ancho del mueble.';
    const queda = +cols[otra].ancho - (nueva - suma);
    if (queda < 15) return `No cabe: la columna ${otra + 1} quedaría de ${cm(queda)} cm.`;
    cols[otra].ancho = Math.round(queda * 1000) / 1000; suma = nueva;
  }
  const wp = (suma + rp - rq) / 2;
  cols[col].ancho = Math.round(wp * 1000) / 1000; cols[j].ancho = Math.round((suma - wp) * 1000) / 1000;
  const p = cols[j].frentes[0]; p.tipo = 'puerta'; delete p.hojas; p.bisagra = j > col ? 'derecha' : 'izquierda';
  m.puertas_manual = true;
  return '';
}

// Las piezas que van a corte. Cada cajón se marca para la mano de obra mínima; las correderas de la jaula y de la base van aparte.
export function piezasRincon(r, { id, add, mat, BLANCA, cajones, herrajes, colorCholguan }) {
  const T = r.T, ke = `f|${r.col}|0`, kq = `f|${r.puerta}|0`, ME = mat(`${ke}|caja`, BLANCA), MQ = mat(`${kq}|caja`, BLANCA);
  const corr = (largo, n = 1) => { herrajes.correderas[largo] = (herrajes.correderas[largo] || 0) + n; };
  const chol = `cholguan:${colorCholguan('')}`, ranura = ' (ranura 3 × 5 mm a 5 mm del borde inferior)', uno = { ancho: 1, alto: 0 }, parado = { ancho: 0, alto: 2 };
  if (r.modo === 'lateral') {
    const { frente: fr, atras: a } = r, largo = { ancho: 2, alto: 0 };
    const bandeja = (k, M, w, d, N, compartida) => { // base + frente, trasera y costado(s) parados sobre ella [por confirmar: unión y fondo]
      add(`${k}|caja`, `${N} base`, M, r1(w), r1(d), largo, 'tablero', { acostada: true });
      add(`${k}|caja`, `${N} frente`, M, r1(w), r.borde, largo, 'tablero', { eje_z: true });
      add(`${k}|caja`, `${N} trasera`, M, r1(w), r.borde, largo, 'tablero', { eje_z: true });
      for (let l = 0; l < (compartida ? 1 : 2); l++) add(`${k}|caja`, `${N} costado${compartida ? ' (el otro es el costado vertical del carro)' : ''}`, M, r1(d - 2 * T), r.borde, largo, 'tablero', { eje_z: true });
    };
    add(`${kq}|caja`, 'Rincón, carro de adelante: costado vertical de la L (lleva los 3 rieles)', MQ, r.corr, fr.alto + T, uno, 'tablero', { eje_z: true });
    for (let i = 0; i < fr.n; i++) bandeja(kq, MQ, fr.ancho, fr.fondo, i ? `Rincón, bandeja de adelante ${i + 1}:` : 'Rincón, bandeja de adelante 1 (su base es la base de la L):', true);
    add(`${ke}|caja`, 'Rincón, carro de atrás: base de la U (le cuelgan 2 listones)', ME, a.ancho, a.fondo, uno, 'tablero', { acostada: true });
    for (const lado of ['del lado de la puerta (recibe los 3 rieles)', 'del fondo del rincón'])
      add(`${ke}|caja`, `Rincón, carro de atrás: costado ${lado}`, ME, a.fondo, a.alto, uno, 'tablero', { eje_z: true });
    for (let i = 0; i < a.n; i++) { bandeja(ke, ME, a.cajon.ancho, a.cajon.fondo, `Rincón, cajón de atrás ${i + 1}:`, false); corr(`k${r.corr}`); }
    for (const N of ['Rincón, listón que cuelga de la base del carro (corredera de canto)', 'Rincón, listón parado sobre la base del mueble (corredera de canto)'])
      for (let i = 0; i < 2; i++) add(`${ke}|caja`, N, ME, r.abajo, LISTON, { ancho: 0, alto: 0 }, 'tablero', { eje_z: true });
    corr(`k${r.corr}`, 2); corr(`k${r.abajo}`); // «k» = Kutz H45 de 40 kg, que se cobran aparte de las de cierre suave // 3 rieles = 2 juegos; 1 juego bajo la U
    return;
  }
  if (r.modo === 'repisas') { // base sin canto + 4 bordes de 10 cm (canto arriba y abajo del largo) + 2 soportes para las correderas
    const q = r.rep, sin = { ancho: 0, alto: 0 }, largo = { ancho: 2, alto: 0 };
    // en la repisa de la placa, el borde delantero y los 2 costados pasan sobre la corredera oculta: van más cortos (dueño, 2026-12-07)
    const repisa = (k, M, w, d, N, pasa = false) => {
      add(`${k}|caja`, `${N} base (sin tapacanto)`, M, r1(w - 2 * T), r1(d - 2 * T), sin, 'tablero', { acostada: true });
      for (const [n, l] of [['borde delantero', w], ['borde de atrás', w], ['borde izquierdo', d], ['borde derecho', d]]) {
        const corto = pasa && n !== 'borde de atrás', alto = corto ? q.bordeCorto : q.borde;
        add(`${k}|caja`, `${N} ${n} de ${alto} cm, enchapado en sus 2 cantos largos, ${corto ? 'desde el canto de abajo de la base hacia arriba (pasa sobre la corredera oculta)' : 'centrado en el espesor de la base (5 cm arriba y 5 cm abajo)'}, a 45° en las esquinas`, M, r1(l), alto, largo, 'tablero', { eje_z: true });
      }
      if (!q.video) for (let l = 0; l < 2; l++) add(`${k}|caja`, `${N} soporte horizontal ${l + 1}, lleva la corredera (por confirmar)`, M, q.apoyo, q.borde, largo, 'tablero', { eje_z: true });
    };
    // repisa de la puerta: media corredera normal (la de su costado) + media oculta (la de la línea de la placa); las correderas se compran de a juego
    for (let i = 0; i < r.n; i++) { repisa(kq, MQ, q.wP, q.fondoP, `Rincón, repisa de la puerta ${i + 1}:`); corr(q.corr, .5); corr(`o${q.oculta}`, .5); }
    for (let i = 0; i < r.n; i++) { repisa(ke, ME, q.wE, q.fondoE, `Rincón, repisa de la placa ${i + 1}:`, true); if (!q.video) corr(q.corr); corr(q.lado); }
    return;
  }
  const { base: b, jaula: j } = r;
  const cajon =(k, M, c, i, N) => { // caja de 4 lados sin frente a la vista, con fondo de cholguán
    const cj = { cajon: `${k}#${k === ke ? 'e' : 'm'}${i}` };
    for (let l = 0; l < 2; l++) add(`${k}|caja`, `${N} lateral, lleva la corredera${ranura}`, M, c.largo, c.alto, uno, 'tablero', cj);
    add(`${k}|caja`, `${N} frente de caja, entre los laterales (sin frente a la vista)`, M, r1(c.ancho - 2 * T), c.alto, uno, 'tablero', cj);
    add(`${k}|caja`, `${N} trasera (8 mm más baja: el fondo pasa por debajo)`, M, r1(c.ancho - 2 * T), r1(c.alto - .8), uno, 'tablero', cj);
    add(`${k}|fondo`, `${N} fondo (cholguán, entra en la ranura)`, chol, r1(c.ancho - 2 * T + 1), r1(c.largo - T), undefined, 'cholguan', cj);
    corr(c.corr); cajones.push({ m: id, k: cj.cajon, corredera: c.corr });
  };
  // base del rincón: la base, sus 4 soportes verticales y los horizontales de cada cajón
  add(`${ke}|caja`, 'Rincón, base de los cajones escondidos (se corre hasta donde estaba la jaula)', ME, b.ancho, b.fondo, uno, 'tablero', { acostada: true });
  for (let l = 0; l < 4; l++) add(`${ke}|caja`, 'Rincón, base: soporte vertical de la esquina (por confirmar)', ME, SOPORTE, b.alto, parado, 'tablero', { eje_z: true });
  for (let i = 0; i < r.n; i++) {
    for (let l = 0; l < 2; l++) add(`${ke}|caja`, `Rincón, base: soporte horizontal del cajón ${i + 1}, lleva la corredera (por confirmar)`, ME, b.apoyo, b.soporte, { ancho: 2, alto: 0 }, 'tablero', { eje_z: true });
    cajon(ke, ME, b.cajon, i, `Rincón, cajón escondido ${i + 1}:`);
  }
  corr(b.corr); // [por confirmar] 1 par para correr la base
  // jaula: bases de sus correderas, piso, techo, 4 soportes verticales y los horizontales de cada cajón
  for (const [n, largo] of [['base de las correderas, abajo', j.salida], ['piso', j.fondo], ['techo', j.fondo], ['base de las correderas, arriba', j.salida]])
    add(`${kq}|caja`, `Rincón, jaula: ${n}`, MQ, j.ancho, largo, uno, 'tablero', { acostada: true });
  for (let l = 0; l < 4; l++) add(`${kq}|caja`, 'Rincón, jaula: soporte vertical de la esquina, entre el piso y el techo', MQ, SOPORTE, j.alto, parado, 'tablero', { eje_z: true });
  for (let i = 0; i < r.n; i++) {
    for (let l = 0; l < 2; l++) add(`${kq}|caja`, `Rincón, jaula: soporte horizontal del cajón ${i + 1}, lleva la corredera`, MQ, j.apoyo, j.soporte, { ancho: 2, alto: 0 }, 'tablero', { eje_z: true });
    cajon(kq, MQ, j.cajon, i, `Rincón, cajón de la jaula ${i + 1}:`);
  }
  corr(j.salida, 2); corr(j.lado, 2); // la jaula: 2 pares para salir y 2 para correrse (uno de cada uno abajo y arriba)
}

// El interior en 3D (con el mueble abierto): la jaula sale y se corre; la base se corre a su lugar y sus cajones salen.
export function dibujarRincon(G, r, { id, abiertos, grupoMovil, MCe, MCq, MFo }) {
  const T = r.T, H = HOLGURA, { base: b, jaula: j, s } = r, ref = (col) => `${id}|f|${col}|0|caja`, k = `${id}|rinc|${r.col}|`;
  const METAL = { bg: '#8d9296' }, NEG = { bg: '#141210' };
  const caja = (g, x0, x1, y0, y1, z0, z1, tex, rf, extra = {}) => g.box({ w: x1 - x0, h: y1 - y0, d: z1 - z0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, tex, ref: rf, ...extra });
  const cero = { x: 0, y: 0, z: 0 };
  if (r.modo === 'repisas') { // las de la puerta salen al frente; las de la placa se corren de lado y salen al frente
    const q = r.rep, z0 = r.z0 + H, z1 = z0 + q.fondo, BH = q.borde;
    // lados: dónde se ve la corredera normal pegada al borde ('ambos' en las de la placa; en las de la puerta solo el costado de afuera,
    // porque del lado de la placa va la oculta, bajo la base)
    const repisa = (g, x0, x1, y, za, zb, tex, rf, lados = 'ambos') => { // za..zb = fondo total, con su marco
      const ya = lados === 'ambos' ? y + BH - q.bordeCorto : y; // la de la placa: delantero y costados cortos, para pasar sobre la oculta
      const yb = y + BH / 2 - T / 2; // la base va en el medio del borde: 5 cm arriba y 5 cm abajo desde el centro de la melamina
      caja(g, x0, x1, yb, yb + T, za + T, zb - T, tex, rf);
      if (lados !== 'ambos') caja(g, s > 0 ? x0 : x1 - 1.2, s > 0 ? x0 + 1.2 : x1, yb - .9, yb, za + T, zb - T, METAL, rf); // oculta: bajo la base, en el borde del lado de la placa
      caja(g, x0 - T, x0, ya, y + BH, za, zb, tex, rf); caja(g, x1, x1 + T, ya, y + BH, za, zb, tex, rf);
      caja(g, x0, x1, y, y + BH, za, za + T, tex, rf); caja(g, x0, x1, ya, y + BH, zb - T, zb, tex, rf); // atrás, adelante
      // contorno negro solo sobre el canto de arriba de los 4 bordes (antes era una placa entera que tapaba la base y su material)
      for (const [a, b, c, d] of [[x0 - T, x0, za, zb], [x1, x1 + T, za, zb], [x0, x1, za, za + T], [x0, x1, zb - T, zb]])
        caja(g, a, b, y + BH + .02, y + BH + .1, c, d, NEG, rf, { caras: ['top'] });
      const lados2 = [[x0 - T - H, x0 - T], [x1 + T, x1 + T + H]].filter((_, i) => lados === 'ambos' || (s > 0 ? i === 1 : i === 0));
      for (const [p, w] of lados2) caja(g, p, w, y + BH / 2 - 1.8, y + BH / 2 + 1.8, za, zb, METAL, rf);
    };
    const zP = z1 - q.fondoP, zE = z0 + q.fondoE; // la de la puerta, al ras de adelante; la de la esquina, desde atrás
    const cp = (r.pue[0] + r.pue[1]) / 2, ce = (r.esc[0] + r.esc[1]) / 2;
    // corredera oculta fija (la parte del mueble): corre por la línea entre las dos repisas de cada nivel, bajo sus bases, y no se mueve;
    // la repisa de la esquina pasa por sobre ella
    const bx = s > 0 ? cp - (q.wP - 2 * T) / 2 : cp + (q.wP - 2 * T) / 2;
    q.puerta.forEach((y) => caja(G, bx - .6, bx + .6, y + BH / 2 - T / 2 - 1.7, y + BH / 2 - T / 2 - .9, zP, z1, METAL, ref(r.puerta)));
    q.puerta.forEach((y, i) => {
      const g = grupoMovil(G, `${k}m${i}`, cero, { x: 0, y: 0, z: q.corr }, .9, abiertos);
      repisa(g, cp - (q.wP - 2 * T) / 2, cp + (q.wP - 2 * T) / 2, y, zP, z1, MCq, ref(r.puerta), 'puerta');
    });
    q.placa.forEach((y, i) => {
      const lado = grupoMovil(G, `${k}e${i}`, cero, { x: q.shift, y: 0, z: 0 }, .9, abiertos);
      let sale = lado;
      if (!q.video) { sale = grupoMovil(lado, `${k}e${i}`, cero, { x: 0, y: 0, z: q.corr }, .9, abiertos); lado.el.dataset.esperaCierra = '.9'; sale.el.dataset.esperaAbre = '.9'; } // primero se corre de lado y después sale; al guardar, al revés
      repisa(sale, ce - (q.wE - 2 * T) / 2, ce + (q.wE - 2 * T) / 2, y, z0, zE, MCe, ref(r.col));
    });
    return;
  }
  if (r.modo === 'lateral') { // la U de atrás se corre y arrastra la L de adelante, que además sale al frente
    const { frente: fr, atras: a, borde: BH, corr: L, yb } = r, E = ref(r.col), P = ref(r.puerta);
    // x local: «u» se mide desde el borde de la placa hacia la puerta (negativo = dentro del rincón)
    const borde = s > 0 ? r.esc[1] : r.esc[0], X = (u0, u1) => (s > 0 ? [borde + u0, borde + u1] : [borde - u1, borde - u0]);
    const tabla = (g, u0, u1, ya, y2, za, zb, tex, rf, extra) => caja(g, ...X(u0, u1), ya, y2, za, zb, tex, rf, extra);
    const bandeja = (g, u0, u1, y, za, zb, tex, rf, compartida) => {
      tabla(g, u0, u1, y, y + T, za, zb, tex, rf);
      const paredes = [[u0, u1, za, za + T], [u0, u1, zb - T, zb], [u1 - T, u1, za + T, zb - T], ...(compartida ? [] : [[u0, u0 + T, za + T, zb - T]])];
      for (const [p, q, c, d] of paredes) { tabla(g, p, q, y + T, y + BH, c, d, tex, rf); tabla(g, p, q, y + BH + .02, y + BH + .1, c, d, NEG, rf, { caras: ['top'] }); }
    };
    const nivel = (n, i) => yb + (i * fr.alto) / n;
    const az0 = r.z0 + H, az1 = az0 + a.fondo, fz1 = r.z1 - RETIRO; // la U va de atrás hacia adelante; la L, al frente
    const carro = grupoMovil(G, `${k}carro`, cero, { x: s * r.viaje, y: 0, z: 0 }, 1, abiertos);
    tabla(carro, -a.ancho, 0, yb, yb + T, az0, az1, MCe, E);
    for (const [u0, u1] of [[-a.ancho, -a.ancho + T], [-T, 0]]) tabla(carro, u0, u1, yb + T, yb + T + a.alto, az0, az1, MCe, E);
    const u0 = -a.ancho, u1 = u0 + r.abajo;
    for (const z of [az0 + 3, az1 - 3 - 2 * T - CANTO_CORREDERA]) { // listón que cuelga, corredera de canto y listón parado
      tabla(carro, u0, u1, yb - LISTON, yb, z, z + T, MCe, E);
      caja(carro, ...X(u0, u1), yb - LISTON, r.y0 + LISTON, z + T, z + T + CANTO_CORREDERA, METAL, E);
      tabla(G, u0, u1, r.y0, r.y0 + LISTON, z + T + CANTO_CORREDERA, z + 2 * T + CANTO_CORREDERA, MCe, E);
    }
    for (let i = 0; i < a.n; i++) { // cajones de atrás: salen al frente, con corredera a cada lado
      const y = nivel(a.n, i) + T + .5, u0 = -a.ancho + T + H, u1 = -T - H;
      const g = grupoMovil(carro, `${k}e${i}`, cero, { x: 0, y: 0, z: L }, .8, abiertos);
      bandeja(g, u0, u1, y, az1 - a.cajon.fondo, az1, MCe, E, false);
      for (const [p, q] of [[u0 - H, u0], [u1, u1 + H]]) tabla(g, p, q, y + BH / 2 - 1.8, y + BH / 2 + 1.8, az1 - a.cajon.fondo, az1, METAL, E);
    }
    const sale = grupoMovil(carro, `${k}jaula`, cero, { x: 0, y: 0, z: L }, 1, abiertos);
    tabla(sale, H, H + T, yb, yb + T + fr.alto, fz1 - L, fz1, MCq, P); // el costado vertical de la L
    for (const y of [yb + 5, yb + T + fr.alto / 2, yb + T + fr.alto - 5]) tabla(sale, 0, H, y - 2.2, y + 2.2, fz1 - L, fz1, METAL, P); // 3 rieles
    for (let i = 0; i < fr.n; i++) bandeja(sale, H + T, H + T + fr.ancho, nivel(fr.n, i), fz1 - fr.fondo, fz1, MCq, P, true);
    return;
  }
  // Un armazón con sus cajones: 4 soportes verticales en las esquinas y, a cada cajón, 2 horizontales entre ellos
  const armazon = (g, x0, x1, ya, yb, z0, z1, paso, c, soporte, tex, rf, letra) => {
    for (const x of [x0, x1 - T]) for (const z of [z0, z1 - SOPORTE]) caja(g, x, x + T, ya, yb, z, z + SOPORTE, tex, rf);
    for (let i = 0; i < r.n; i++) {
      const y0 = ya + i * paso + .5, y1 = y0 + c.alto, ys = y0 + c.alto / 2, a = x0 + T + H, z = x1 - T - H;
      for (const x of [x0, x1 - T]) caja(g, x, x + T, ys - soporte / 2, ys + soporte / 2, z0 + SOPORTE, z1 - SOPORTE, tex, rf);
      const q = grupoMovil(g, `${k}${letra}${i}`, cero, { x: 0, y: 0, z: c.corr }, .8, abiertos);
      caja(q, a, a + T, y0, y1, z0, z1, tex, rf); caja(q, z - T, z, y0, y1, z0, z1, tex, rf);
      caja(q, a + T, z - T, y0, y1, z1 - T, z1, tex, rf); caja(q, a + T, z - T, y0, y1 - .8, z0, z0 + T, tex, rf);
      caja(q, a + T, z - T, y0 + .3, y0 + .4, z0 + T, z1 - T, MFo, rf, { caras: ['top'] });
      for (const [p, w] of [[a, a + T], [z - T, z]]) caja(q, p, w, y1 + .02, y1 + .1, z0, z1, NEG, rf, { caras: ['top'] });
      for (const [p, w] of [[a - H, a], [z, z + H]]) caja(q, p, w, ys - 1.8, ys + 1.8, z0, z1, METAL, rf);
    }
  };
  // base de los cajones escondidos: se corre hacia la puerta sobre 1 par (a la trasera y a la placa)
  const ex0 = r.esc[0] + H, ex1 = r.esc[1] - H, ez0 = r.z0 + H, ez1 = ez0 + b.fondo;
  const carro = grupoMovil(G, `${k}carro`, cero, { x: s * b.corr, y: 0, z: 0 }, .9, abiertos);
  caja(carro, ex0, ex1, b.piso, b.piso + T, ez0, ez1, MCe, ref(r.col));
  for (const [p, q] of [[ez0 - H, ez0], [ez1, ez1 + H]]) caja(carro, ex0, ex1, b.piso - .5, b.piso + 3, p, q, METAL, ref(r.col));
  armazon(carro, ex0, ex1, b.piso + T, b.piso + T + b.alto, ez0, ez1, b.hueco, b.cajon, b.soporte, MCe, ref(r.col), 'e');
  // jaula: sale hacia adelante (bases) y después se corre hacia la bisagra (piso, techo, soportes y cajones)
  const jx0 = r.pue[0] + H, jx1 = r.pue[1] - H, jz1 = r.z1 - RETIRO, jz0 = jz1 - j.fondo, bz0 = jz1 - j.salida, R = ref(r.puerta);
  const sale = grupoMovil(G, `${k}jaula`, cero, { x: 0, y: 0, z: j.salida }, 1.1, abiertos);
  const corre = grupoMovil(sale, `${k}jaula`, cero, { x: s * j.lado, y: 0, z: 0 }, 1.1, abiertos);
  sale.el.dataset.esperaCierra = '1.1'; corre.el.dataset.esperaAbre = '1.1'; // primero sale y después se corre; al guardar, al revés
  const b0 = r.y0 + H, p0 = b0 + T + H, t1 = r.y1 - H - T - H, a1 = r.y1 - H; // base abajo, piso, techo y base arriba
  caja(sale, jx0, jx1, b0, b0 + T, bz0, jz1, MCq, R); caja(sale, jx0, jx1, a1 - T, a1, bz0, jz1, MCq, R);
  caja(corre, jx0, jx1, p0, p0 + T, jz0, jz1, MCq, R); caja(corre, jx0, jx1, t1 - T, t1, jz0, jz1, MCq, R);
  for (const x of [jx0 + 3, jx1 - 5]) { caja(sale, x, x + 2, r.y0, b0, bz0, jz1, METAL, R); caja(sale, x, x + 2, a1, r.y1, bz0, jz1, METAL, R); }
  for (const z of [jz0 + 3, jz1 - 5]) { caja(corre, jx0, jx1, b0 + T, p0, z, z + 2, METAL, R); caja(corre, jx0, jx1, t1, a1 - T, z, z + 2, METAL, R); }
  armazon(corre, jx0, jx1, p0 + T, t1 - T, jz0, jz1, j.hueco, j.cajon, j.soporte, MCq, R, 'm');
}
