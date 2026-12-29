// Escena del portal: misma interfaz que tenía scene.js, así app.js no cambia. La dibuja Three.js o, en equipos sin
// aceleración gráfica, el CSS 3D (css3d/motor.js). Dibuja con el mismo código que el editor de modelos (editor/modelo.js),
// por lo que el cliente ve exactamente lo que el estudio diseñó: muros, muebles y tiradores.
import { crearEscenario } from '../css3d/motor.js';
import { dibujar, limites, tiradoresCliente, espacioPortal, huella, muros } from '../editor/modelo.js';
import { geoEsquinero, animarGiro, vueltaGiro, partesInterior } from '../editor/esquinero.js';
import { aplicarRepisas } from '../editor/repisas.js';
import { matsColores, fondoCub } from '../editor/colores.js';
import { fisicaDe, nombreContra, nombreParte } from '../editor/fisica.js';
import { SOL, solDeMuro, MATS_LAMINA, usarLamina } from '../css3d/lamina.js';

// axonométrica (vista «Lámina», sin perspectiva) y el frente como una elevación recta
const VISTAS = { 'tres-cuartos': [-30, -34], frente: [-2, 0], planta: [-88, 0] };

export function createScene(el) {
  // Contenedor propio para el escenario (el visor tiene otros hijos: pines, avisos)
  const host = document.createElement('div');
  host.className = 'pcss';
  host.style.cssText = 'position:absolute;inset:0;';
  el.prepend(host);
  const st = crearEscenario(host, { rx: VISTAS['tres-cuartos'][0], ry: VISTAS['tres-cuartos'][1], minRx: -89, maxRx: -2 });
  st.ortho(true); // vista «Lámina»: sin perspectiva
  st.panLimit(300); // moverse por el entorno hasta 3 m del centro (clic derecho, 2 dedos o las flechas en pantalla)

  let soloMuebles = (() => { try { return localStorage.getItem('dm-portal-solo') === '1'; } catch { return false; } })();
  let deNoche = false; try { deNoche = localStorage.getItem('dm-portal-noche') === '1'; } catch {}
  let proyecto = null, sel = {}, roomVisible = true, zoom = 1, modeloActual = null, catalogo = [], piezaSel = null;
  let foco = null; // mueble enfocado (dueño, 2026-11-25): { id, abiertos: [claves de puertas y cajones abiertos] }
  let sol = SOL; // por dónde entra la luz: el muro marcado en el editor; sin marca, el de partida
  const sombras = () => st.sombras(limites(modeloActual, { conMuros: roomVisible }));
  // Fondo CSS de un material por pieza: melamina del catálogo (id) o color ('color:#rrggbb')
  const fondoMaterial = (mid) => {
    if (!mid) return null;
    if (mid.startsWith('liston:')) { const b = fondoMaterial(mid.slice(7)); return b ? `repeating-linear-gradient(90deg, rgba(0, 0, 0, .32) 0 .4em, rgba(0, 0, 0, .06) .4em .9em, transparent .9em 4.2em), ${b}` : null; }
    if (mid.startsWith('color:')) return mid.slice(6);
    const x = catalogo.find((k) => k.id === mid);
    return x ? (x.imagen && x.tipo !== 'unicolor' ? `url('${x.imagen}') center / 60em 60em, ${x.hex}` : x.hex) : null;
  };
  const leerJSON = (v) => { if (!v) return {}; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return {}; } };
  const listeners = [];
  st.onApply(() => listeners.forEach((fn) => fn()));

  // Materiales según la elección del cliente
  function mats(s) {
    const m = s.melamina;
    const frente = m ? (m.imagen && m.tipo !== 'unicolor' ? `url('${m.imagen}') center / 60em 60em, ${m.hex}` : m.hex) : '#cfc6b8';
    // cubierta de cada mueble: la que fijó el editor (cubierta_mat) salvo que el cliente haya elegido una (dueño, 2026-12-03)
    const cubiertaDe = (m) => { const id = s.cubiertas_mueble?.[m?.id] || (!s.cubierta_propia && m?.cubierta_mat); return (id && fondoCub(s.cubiertas?.find((c) => c.id === id))) || null; };
    return { ...matsColores(proyecto?.colores, frente), cubierta: fondoCub(s.cubierta) || '#cfc9bc', cubiertaDe, borde: s.borde?.perfil || 'recto', material: fondoMaterial, ...MATS_LAMINA };
  }
  // Tipo de esquina elegido por el cliente, si es uno de los que ofrece el proyecto (dueño, 2026-11-25)
  function esquinaElegida(m, i, s) {
    const id = m.id || `m${i}`, sol = s.esquineros?.[id];
    return m.tipo === 'esquinero' && sol && (proyecto.esquineros_opciones?.[id] || []).includes(sol) ? sol : null;
  }
  // La cocina con el tipo de esquina que eligió el cliente (dueño, 2026-11-26): los muebles de esa esquina como quedan
  // (esquinero y basales reacomodados) y sin los que absorbió el esquinero. Lo mismo que cotiza el Worker.
  function conVariantes(mods, s) {
    for (const [id, sol] of Object.entries(s.esquineros || {})) {
      const v = proyecto.esquineros_variantes?.[id]?.[sol]; if (!v) continue;
      const nuevos = Object.fromEntries(v.modulos.map((m) => [m.id, m]));
      mods = mods.filter((m) => !v.quitados.includes(m.id)).map((m) => nuevos[m.id] || m);
      for (const m of v.modulos) if (!mods.some((x) => x.id === m.id)) mods.push(m); // un basal que reaparece
    }
    return mods;
  }
  function modelo(s, solo = soloMuebles) {
    // muebles que el cliente desmarcó en «Muebles a cotizar»: desaparecen (las cocinas de piso no se cotizan y quedan)
    const elegidos = Array.isArray(s.modulos) && s.modulos.length ? new Set(s.modulos) : null;
    const duenio = (m, i) => (m.anexo?.brazo ? m.anexo.esq : m.id || `m${i}`); // el brazo de un esquinero va con él
    const visible = (m, i) => !elegidos || m.artefacto || elegidos.has(duenio(m, i)) || !(proyecto.modulos || []).some((x) => x.id === m.id); // uno que reaparece con el tipo de esquina se ve
    return {
      espacio: espacioPortal(proyecto.espacio),
      objetos: solo ? [] : proyecto.objetos || [], // «Solo muebles»: sin electrodomésticos ni referencias
      cubierta_cortes: proyecto.cubierta_cortes, // líneas de unión de las cubiertas (las deja el estudio en la lámina)
      modulos: aplicarRepisas(conVariantes(proyecto.modulos || [], s).map((m, i) => (m.id ? m : { ...m, id: `m${i}` })), s.repisas).map((m, i) => ({ m, i })).filter(({ m, i }) => !(solo && m.artefacto) && visible(m, i)).map(({ m, i }) => ({
        ...m, id: m.id || `m${i}`,
        ...(solo ? { artefactos: [] } : {}), // sin encimeras ni lavaplatos de referencia
        // materiales por pieza: los del estudio y encima los que eligió el cliente ("idMódulo|pieza")
        materiales: { ...leerJSON(m.materiales), ...Object.fromEntries(Object.entries(s.materiales || {}).filter(([k]) => k.startsWith(`${m.id || `m${i}`}|`)).map(([k, v]) => [k.slice(k.indexOf('|') + 1), v])) },
        x: +m.x || 0, z: +m.z || 0, elevacion: +m.elevacion || 0, rotacion: +m.rotacion || 0,
        tiradores: tiradoresCliente(m, s.tirador),
        ...(esquinaElegida(m, i, s) ? { solucion: esquinaElegida(m, i, s) } : {}), // tipo de esquina que eligió el cliente
      })),
    };
  }
  // ----- física de las aperturas (dueño, 2026-12-07): cada puerta, cajón o repisa se detiene antes de tocar otra pieza,
  // del mismo mueble o de otro; lo que queda detrás de una puerta no sale mientras esté cerrada (fisica.js)
  let fis = null; // las piezas del mueble enfocado como sólidos; se arma al primer toque
  const PASO = 700; // ms entre un movimiento y el que depende de él
  // la cocina real: «Solo muebles» y «Muros» ocultan cosas, pero no dejan de estorbar
  const solidos = () => (fis ||= fisicaDe(modelo(sel, false), foco.id, mats(sel)));
  const sinPaso = (k) => k.replace(/#2$/, '');
  const abertura = (k) => (foco.abiertos.includes(k) ? foco.t[k] ?? 1 : 0);
  const estado = () => new Map(solidos().claves.map((k) => [k, abertura(k)]));
  function anotar(key, t) { // recuerda cuánto quedó abierta
    foco.abiertos = foco.abiertos.filter((k) => k !== key);
    if (t > 0) { foco.abiertos.push(key); foco.t[key] = t; } else delete foco.t[key];
  }
  // transform a una fracción del recorrido (los números de «cerrado» y «abierto» van en el mismo orden)
  const entre = (a, b, f) => { const n = b.match(/-?[\d.]+(?:e-?\d+)?(?=em|deg)/g); let i = 0; return a.replace(/-?[\d.]+(?:e-?\d+)?(?=em|deg)/g, (v) => String(+(+v + (n[i++] - v) * f).toFixed(3))); };
  function mover(key, t) {
    for (const g of st.rig.querySelectorAll('[data-esq-anim]')) {
      const k = g.dataset.esqAnim; // los pistones de la cubierta que sube («<id>|tapa|c») siguen a la cubierta
      if (k !== key && !(g.dataset.esqSigue && k.startsWith(`${key}|`))) continue;
      // 2 grupos con la misma clave = un movimiento en 2 pasos (se corre de lado y después sale)
      const segundo = g.parentElement.closest('[data-esq-anim]')?.dataset.esqAnim === k, primero = !segundo && [...g.querySelectorAll('[data-esq-anim]')].some((h) => h.dataset.esqAnim === k);
      const f = primero ? Math.min(1, t * 2) : segundo ? Math.max(0, t * 2 - 1) : t;
      g.style.transitionDelay = `${+(t > 0 ? g.dataset.esperaAbre : g.dataset.esperaCierra) || 0}s`;
      g.style.transform = f <= 0 ? g.dataset.cerrado : f >= 1 ? g.dataset.abierto : entre(g.dataset.cerrado, g.dataset.abierto, f);
    }
  }
  const despues = (ms, fn) => { const f = foco; setTimeout(() => { if (foco === f) fn(); }, ms); };
  function quien(con) {
    if (!con) return 'otra pieza';
    const que = nombreContra(modeloActual, con, solidos().propios);
    if (con.an) return `${que}${foco.abiertos.includes(sinPaso(con.an)) ? ' (está abierta: ciérrala primero)' : ' (está cerrada y la tapa: ábrela primero)'}`;
    return que;
  }
  // Como lo prueba el editor (dueño, 2026-12-12): cada toque parte con todo el mueble cerrado. Se guarda lo demás que esté abierto,
  // se abren en orden solo lo que esta pieza necesita (lo que la tapa) y por último ella. Así no quedan bandejas ni carros a medio camino.
  function abrirDesdeCerrado(key) {
    const F = solidos(), cerrado = new Map(F.claves.map((k) => [k, 0])), cadena = [];
    const necesita = (k, prof = 0) => { // lo que hay que abrir antes de k, en orden
      if (prof > 6) return;
      const r = F.limite(k, 0, 1, cerrado), b = r.t < .97 && r.con?.an && sinPaso(r.con.an);
      if (b && b !== k && !cadena.includes(b)) { necesita(b, prof + 1); cadena.push(b); for (const c of cadena) cerrado.set(c, 1); return; }
      if (r.t >= .97 || prof) return;
      // lo que la frena no se mueve (una división): se busca el orden más corto de partes que, abiertas antes, le despejan el paso
      // (ej. puerta → bandeja → carro). Cada una debe poder abrirse completa en su turno.
      const busca = (est, hechos, hondo) => {
        if (F.limite(k, 0, 1, est).t >= .97) return hechos;
        if (hondo === 0) return null;
        for (const o of F.claves) {
          if (o === k || hechos.includes(o) || F.limite(o, 0, 1, est).t < .97) continue;
          const sig = new Map(est); sig.set(o, 1);
          const res = busca(sig, [...hechos, o], hondo - 1); if (res) return res;
        }
        return null;
      };
      let res = null; for (let h = 1; h <= 3 && !res; h++) res = busca(cerrado, [], h);
      if (res) for (const o of res) { cadena.push(o); cerrado.set(o, 1); }
    };
    necesita(key);
    const r0 = F.limite(key, 0, 1, cerrado);
    if (r0.t < .03) return `No se abre: tocaría ${quien(r0.con)}.`;
    const util = new Set([...cadena, key]), guardar = foco.abiertos.filter((k) => !util.has(k));
    for (const k of guardar) { anotar(k, 0); mover(k, 0); }
    let ronda = guardar.length ? 1 : 0;
    const orden = [...cadena, key];
    for (const k of orden) {
      const t = k === key ? r0.t : 1;
      if (foco.abiertos.includes(k) && k !== key) { cerrado.set(k, abertura(k)); continue; }
      anotar(k, t); cerrado.set(k, t);
      if (ronda) despues(ronda * PASO, () => mover(k, t)); else mover(k, t);
      ronda++;
    }
    return r0.t < .97 ? `Se detiene antes de tocar ${quien(r0.con)}.` : '';
  }
  // abre o cierra una parte; devuelve el aviso si no llega al final
  function alternarFisico(key, prof = 0) {
    if (!foco.abiertos.includes(key)) return abrirDesdeCerrado(key);
    // lo del rincón que se abrió después (carro, bandejas) vuelve primero, en orden inverso: no queda nada afuera con la puerta cerrada
    const despuesDe = foco.abiertos.slice(foco.abiertos.indexOf(key) + 1).filter((k) => k.includes('|rinc|') && k !== key).reverse();
    if (despuesDe.length && prof === 0) {
      despuesDe.forEach((k, i) => { anotar(k, 0); despues(i * PASO, () => mover(k, 0)); });
      anotar(key, 0); despues(despuesDe.length * PASO, () => mover(key, 0));
      return '';
    }
    const r = solidos().limite(key, abertura(key), 0, estado()), otra = r.con?.an && sinPaso(r.con.an);
    if (r.t > .03 && otra && foco.abiertos.includes(otra) && prof < 6) { // primero se guarda lo que estorba
      alternarFisico(otra, prof + 1);
      anotar(key, 0); despues(PASO, () => mover(key, 0));
      return '';
    }
    anotar(key, 0); mover(key, 0);
    return '';
  }
  // «Abrir todo» / «Cerrar todo»: por turnos, primero lo que está libre y después lo que esperaba
  function todosFisico(abrir) {
    const F = solidos(), est = estado(), fin = abrir ? 1 : 0;
    let pend = F.claves.filter((k) => (abrir ? !foco.abiertos.includes(k) : foco.abiertos.includes(k))), ronda = 0;
    const plan = (k, t) => { anotar(k, t); est.set(k, t); if (ronda) despues(ronda * PASO, () => mover(k, t)); else mover(k, t); };
    while (pend.length && ronda < 8) {
      const sigue = [];
      for (const k of pend) { const r = F.limite(k, est.get(k), fin, est); if (Math.abs(r.t - fin) < .03) plan(k, fin); else sigue.push(k); }
      if (sigue.length === pend.length) break;
      pend = sigue; ronda++;
    }
    const quedan = [];
    for (const k of pend) { // lo que no llega al final: hasta donde alcance
      if (!abrir) { plan(k, 0); continue; }
      const r = F.limite(k, 0, 1, est); if (r.t > .1) plan(k, r.t); else quedan.push(`${nombreParte(modeloActual, { deClave: F.propios.values().next().value }, sinPaso(k))} → ${quien(r.con)}`);
    }
    return quedan.length ? `No se abre${quedan.length === 1 ? '' : 'n'}: ${quedan.slice(0, 3).join('; ')}${quedan.length > 3 ? `; y ${quedan.length - 3} más` : ''}.` : '';
  }
  function build() {
    modeloActual = modelo(sel);
    fis = null;
    dibujar(st, modeloActual, { capas: { muros: roomVisible }, mats: mats(sel), sel: piezaSel, interior: foco, abrir: foco }); // los muros muestran su grosor y, si tapan la vista, quedan transparentes
    if (foco) { // con un mueble enfocado, lo demás queda tenue y no toma los toques (no lo tapa ni se lleva el clic)
      animarGiro(st.rig, foco.abiertos.includes('auto')); // la puerta giratoria enfocada gira sola
      // un esquinero y sus brazos son una sola pieza: ninguno atenúa al otro y se pasa de uno a otro con un toque
      const raiz = (x) => (x?.anexo?.brazo ? x.anexo.esq : x?.id), de = raiz(modeloActual.modulos.find((x) => x.id === foco.id));
      const juntos = [foco.id, ...modeloActual.modulos.filter((x) => raiz(x) === de).map((x) => x.id)];
      for (const f of st.rig.querySelectorAll('.c3-f[data-ref]')) { const r = f.dataset.ref; if (!juntos.some((i) => r.startsWith(`${i}|`)) && !r.startsWith('muro|') && !r.startsWith('vano|')) f.classList.add('c3-tenue'); }
    }
    if (foco) for (const [k, t] of Object.entries(foco.t)) if (t < 1) mover(k, t); // lo que quedó a medio abrir
    sombras();
    listeners.forEach((fn) => fn());
  }
  // Encuadre de un mueble (centro y tamaño, cm)
  function marcoDe(m) {
    const h = huella(m), xs = h.map((q) => q[0]), zs = h.map((q) => q[1]);
    return { c: [(Math.min(...xs) + Math.max(...xs)) / 2, +m.elevacion + +m.alto / 2, (Math.min(...zs) + Math.max(...zs)) / 2], size: Math.hypot(+m.ancho, +m.profundidad, +m.alto) * 2 };
  }
  // Acercamiento suave (0,6 s): solo se mueve la cámara, no se vuelve a dibujar nada
  let vuelo = 0, encuadreAct = null;
  function volarA(c, size) {
    const de = encuadreAct || { c: st.center, size }, t0 = performance.now(), ease = (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    cancelAnimationFrame(vuelo);
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / 600), k = ease(t);
      const cc = de.c.map((v, i) => v + (c[i] - v) * k), ss = de.size + (size - de.size) * k;
      st.frame(cc, ss, 1); encuadreAct = { c: cc, size: ss };
      if (t < 1) vuelo = requestAnimationFrame(paso);
    };
    vuelo = requestAnimationFrame(paso);
  }
  function marcoGeneral() {
    const L = limites(modeloActual, { conMuros: roomVisible }), diag = Math.hypot(L.w, L.h, L.d), Wp = host.clientWidth || 800, Hp = host.clientHeight || 600;
    const px = (Math.min(Wp, Hp) / (diag * (Wp < Hp ? 1.05 : 1.2))) * zoom;
    return { c: [(L.x0 + L.x1) / 2, L.h / 2, (L.z0 + L.z1) / 2], size: Math.min(Wp, Hp) / px / 1.15 };
  }
  function encuadrar() {
    if (foco) { const m = modeloActual.modulos.find((x) => x.id === foco.id); if (m) { const f = marcoDe(m); st.frame(f.c, f.size / zoom, 1); encuadreAct = { c: f.c, size: f.size / zoom }; return; } }
    const g0 = marcoGeneral(); encuadreAct = g0;
    const L = limites(modeloActual, { conMuros: roomVisible });
    const diag = Math.hypot(L.w, L.h, L.d);
    const Wp = host.clientWidth || 800, Hp = host.clientHeight || 600;
    const px = (Math.min(Wp, Hp) / (diag * (Wp < Hp ? 1.05 : 1.2))) * zoom * 1.15; // px por cm (sin perspectiva se acerca un poco)
    st.frame([(L.x0 + L.x1) / 2, L.h / 2, (L.z0 + L.z1) / 2], Math.min(Wp, Hp) / px, 1);
  }
  new ResizeObserver(() => { if (modeloActual) encuadrar(); }).observe(host);

  // Zoom: rueda del mouse y pellizco con dos dedos
  host.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(.5, Math.min(4, zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    encuadrar();
  }, { passive: false });
  const toques = new Map();
  let pellizco = null;
  host.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') toques.set(e.pointerId, [e.clientX, e.clientY]); });
  host.addEventListener('pointermove', (e) => {
    if (!toques.has(e.pointerId)) return;
    toques.set(e.pointerId, [e.clientX, e.clientY]);
    if (toques.size === 2) {
      const [a, b] = [...toques.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pellizco) { zoom = Math.max(.5, Math.min(4, pellizco.z * d / pellizco.d)); encuadrar(); } else pellizco = { d, z: zoom };
    }
  });
  const soltar = (e) => { toques.delete(e.pointerId); if (toques.size < 2) pellizco = null; };
  host.addEventListener('pointerup', soltar); host.addEventListener('pointercancel', soltar);

  // ----- selección de un punto del modelo (pines de comentarios): el punto exacto de la cara tocada, en cm
  function pick(clientX, clientY) {
    const h = st.pick(clientX, clientY); if (!h) return null;
    const mod = modeloActual.modulos.find((m) => m.id === h.ref.split('|')[0]);
    return { x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), modulo: mod?.nombre || '' };
  }
  // Proyecta un punto 3D (cm) a la pantalla, relativo al visor
  function toScreen(p) {
    const s = st.scale, T = st.proyeccion();
    const q = T.transformPoint(new DOMPoint(p.x * s, -p.y * s, p.z * s, 1));
    const W = host.clientWidth, Hh = host.clientHeight;
    const x = W / 2 + q.x / q.w, y = Hh / 2 + q.y / q.w;
    return { x, y, visible: q.w > 0 && x > -10 && x < W + 10 && y > -10 && y < Hh + 10 };
  }

  return {
    setProject(p, s, cat = []) {
      proyecto = p; sel = s || {}; catalogo = cat;
      const ventana = muros(espacioPortal(p?.espacio)).find((w) => w.sol); sol = ventana ? solDeMuro(ventana.n) : SOL;
      usarLamina(p?.espacio?.lamina); // luz y sombra que el estudio ajustó para este proyecto
      st.sol(sol);
      build(); encuadrar(); st.set(...VISTAS['tres-cuartos']);
    },
    // Pieza seleccionada para cambiarle el color (ref "idMódulo|pieza"; se resalta)
    seleccionar(ref) { piezaSel = ref || null; build(); },
    update(s) { sel = s || {}; build(); },
    view(nombre = 'tres-cuartos') { zoom = 1; encuadrar(); st.view(...(VISTAS[nombre] || VISTAS['tres-cuartos'])); },
    toggleRoom() { roomVisible = !roomVisible; build(); encuadrar(); return roomVisible; },
    toggleSolo() { soloMuebles = !soloMuebles; try { localStorage.setItem('dm-portal-solo', soloMuebles ? '1' : '0'); } catch {} build(); return soloMuebles; },
    get soloMuebles() { return soloMuebles; },
    // vista de noche: oscurece las caras y deja encendidas las luces del mueble
    noche(on) { deNoche = !!on; try { localStorage.setItem('dm-portal-noche', deNoche ? '1' : '0'); } catch {} st.noche(deNoche ? .62 : 0); },
    get deNoche() { return deNoche; },
    pick, toScreen,
    // pieza y parte móvil bajo el cursor
    bajo(x, y) { const e = st.bajo(x, y); return { ref: e?.closest('#pcanvas [data-ref]')?.dataset.ref, mueve: e?.closest('#pcanvas [data-esq-anim]')?.dataset.esqAnim }; },
    // ----- mueble enfocado (portal, dueño 2026-11-25): acercamiento a una vista 3/4 del mueble (la cámara se puede
    // mover) y sus puertas y cajones se abren y cierran con un toque
    get foco() { return foco?.id || null; },
    esMueble(id) { return !!modeloActual?.modulos.find((m) => m.id === id && !m.artefacto); },
    modulos() { return modeloActual?.modulos || []; }, // como se ven (con el tipo de esquina elegido)
    enfocar(id) {
      const m = modeloActual?.modulos.find((x) => x.id === id); if (!m) return;
      const esq = m.tipo === 'esquinero' ? geoEsquinero(m) : null;
      foco = { id, abiertos: esq?.sol === '1' ? ['auto'] : [], t: {} }; zoom = 1;
      build();
      const f = marcoDe(m), r = +m.rotacion || 0;
      st.resetPan(); volarA(f.c, f.size);
      const y0 = (esq ? (m.esquina === 'izq' ? -45 : 45) : -10) - r; // casi de frente al mueble, así los vecinos no lo tapan (el esquinero, hacia el rincón)
      const [, ya] = st.angles, y1 = ya + ((((y0 - ya) % 360) + 540) % 360) - 180; // por el camino corto
      st.yawLimits(y1 - 40, y1 + 40); // se gira un poco alrededor del mueble (dueño, 2026-11-28); lo demás queda tenue
      st.view(esq?.sol ? -30 : -26, y1);
    },
    desenfocar() {
      if (!foco) return; foco = null; zoom = 1; st.yawLimits(); build();
      const f = marcoGeneral(); st.resetPan(); volarA(f.c, f.size); st.view(...VISTAS['tres-cuartos']);
    },
    // abre o cierra una puerta o cajón del mueble enfocado (clave = data-esq-anim del grupo)
    alternar(key, hoja) {
      if (!foco) return;
      const m = modeloActual.modulos.find((x) => x.id === foco.id);
      if (hoja) { foco.abiertos = foco.abiertos.filter((k) => k !== 'auto'); vueltaGiro(st.rig, hoja, m?.esquina === 'izq'); return; } // puerta giratoria: una vuelta
      if (key === 'auto' || key === 'giro') { // la puerta giratoria todavía no se revisa
        const abierto = !foco.abiertos.includes(key);
        anotar(key, abierto ? 1 : 0);
        if (key === 'auto') animarGiro(st.rig, abierto); else mover(key, abierto ? 1 : 0);
        return;
      }
      return alternarFisico(key);
    },
    // abrir o cerrar todo lo del mueble enfocado
    todos(abrir) {
      if (!foco) return;
      animarGiro(st.rig, false);
      foco.abiertos = foco.abiertos.filter((k) => k !== 'auto');
      if (foco.abiertos.includes('giro')) { anotar('giro', 0); mover('giro', 0); }
      return todosFisico(abrir);
    },
    nombreFoco() { return foco && modeloActual.modulos.find((x) => x.id === foco.id)?.nombre || ''; },
    partesEsquinero() { const m = foco && modeloActual.modulos.find((x) => x.id === foco.id); return m?.tipo === 'esquinero' ? partesInterior(m).filter((p) => p.key !== 'giro') : []; },
    abiertos() { return foco?.abiertos || []; },
    onRender(fn) { listeners.push(fn); },
    request() { listeners.forEach((fn) => fn()); },
    canvas: host,
  };
}
