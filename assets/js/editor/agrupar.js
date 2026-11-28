// Agrupar muebles como uno solo (dueño, 2026-11-28): cada parte conserva su forma y giro, pero se mueven y giran juntas.
// Pueden mirar hacia lados distintos (en L, una torre junto a un basal, etc.). Condición: cada mueble queda unido a otro
// del grupo, tocándose (hasta 1 cm) o uno frente al otro con un espacio libre entre medio, sin otro mueble, cocina de piso,
// electrodoméstico ni muro en ese espacio (a la altura de los dos). En diagonal (sin quedar frente a frente) no se unen.
// Reemplaza la regla del 2026-11-26 que no dejaba agrupar 2 basales en L.
import { huella, girar, muros, uid } from './modelo.js';

const TOL = 1; // cm: hasta aquí se consideran pegados

// Caja en planta { x0, x1, z0, z1 } de un mueble o electrodoméstico
const cajaDe = (pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])) });
const cajaObjeto = (o) => {
  const w = +o.ancho || 0, d = +o.fondo || 0, r = +o.rotacion || 0;
  return cajaDe([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => { const [a, b] = girar(x, z, r); return [+o.x + a, +o.z + b]; }));
};
// Altura que ocupa (desde, hasta), en cm desde el piso
const alturaMod = (m) => {
  const y0 = +m.elevacion || 0;
  return [y0, y0 + (+m.alto || 0) + (m.tipo === 'aereo' ? 0 : +m.zocalo || 0) + (m.cubierta ? 4 : 0)];
};
const cruzan = (a0, a1, b0, b1, e = 0) => Math.min(a1, b1) - Math.max(a0, b0) > e;

// ¿El segmento p→q pasa por dentro de la caja? (recorte de Liang-Barsky)
function segmentoEnCaja(p, q, c) {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dz = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - c.x0], [dx, c.x1 - p[0]], [-dz, p[1] - c.z0], [dz, c.z1 - p[1]]]) {
    if (Math.abs(pp) < 1e-9) { if (qq < 0) return false; continue; }
    const t = qq / pp;
    if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t1 - t0 > 1e-6;
}

// Relación entre 2 muebles: { ok: true } si se tocan o tienen un espacio libre entre ellos; si no, { motivo }
function enlace(modelo, A, B) {
  const a = cajaDe(huella(A)), b = cajaDe(huella(B));
  const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1); // > 0 = espacio; < 0 = se cruzan
  if (gx <= TOL && gz <= TOL) return { ok: true, espacio: 0 };
  if ((gx > TOL && gz > -TOL) || (gz > TOL && gx > -TOL)) return { motivo: 'diagonal' }; // con espacio deben quedar frente a frente (compartir más de 1 cm)
  // Espacio entre los dos: lo que comparten en un eje × el hueco en el otro
  const zona = gx > TOL
    ? { x0: Math.min(a.x1, b.x1), x1: Math.max(a.x0, b.x0), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1) }
    : { x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), z0: Math.min(a.z1, b.z1), z1: Math.max(a.z0, b.z0) };
  const ha = alturaMod(A), hb = alturaMod(B), y0 = Math.min(ha[0], hb[0]), y1 = Math.max(ha[1], hb[1]);
  const dentro = (c) => cruzan(c.x0, c.x1, zona.x0, zona.x1, .5) && cruzan(c.z0, c.z1, zona.z0, zona.z1, .5);
  for (const o of modelo.modulos) {
    if (o === A || o === B) continue;
    const [o0, o1] = alturaMod(o);
    if (cruzan(o0, o1, y0, y1) && dentro(cajaDe(huella(o)))) return { motivo: 'entre', que: o.nombre ? `«${o.nombre}»` : o.artefacto ? 'una cocina de piso' : 'un mueble' };
  }
  for (const o of modelo.objetos || []) {
    const e0 = +o.elevacion || 0;
    if (cruzan(e0, e0 + (+o.alto || 0), y0, y1) && dentro(cajaObjeto(o))) return { motivo: 'entre', que: o.nombre ? `«${o.nombre}»` : 'un electrodoméstico' };
  }
  const chica = { x0: zona.x0 + .5, x1: zona.x1 - .5, z0: zona.z0 + .5, z1: zona.z1 - .5 };
  if (chica.x1 > chica.x0 && chica.z1 > chica.z0 && muros(modelo.espacio).some((w) => segmentoEnCaja(w.a, w.b, chica))) return { motivo: 'entre', que: 'un muro' };
  return { ok: true, espacio: Math.max(gx, gz) };
}

// Revisa la selección: { ok: true } o { error } en palabras simples
export function revisarAgrupar(modelo, mods) {
  if (mods.length < 2) return { error: 'Selecciona al menos dos muebles.' };
  // Cada mueble debe quedar unido a otro del grupo (una cadena: A-B-C vale aunque A y C no se toquen)
  const unido = new Set([mods[0]]), fallas = [];
  let creció = true;
  while (creció) {
    creció = false;
    for (const m of mods) {
      if (unido.has(m)) continue;
      for (const u of unido) {
        const r = enlace(modelo, u, m);
        if (r.ok) { unido.add(m); creció = true; break; }
        fallas.push({ a: u, b: m, ...r });
      }
    }
  }
  if (unido.size === mods.length) return { ok: true };
  const suelto = mods.find((m) => !unido.has(m)), f = fallas.find((x) => x.b === suelto && x.motivo === 'entre') || fallas.find((x) => x.b === suelto);
  if (f?.motivo === 'entre') return { error: `No se pueden agrupar «${f.a.nombre}» y «${f.b.nombre}»: entre los dos hay ${f.que}${f.que === 'un muro' ? '' : '. Muévelo o sácalo de en medio'}.` };
  return { error: `«${suelto.nombre}» no queda junto a ningún otro mueble de la selección: tiene que tocarlos o estar frente a uno de ellos (no en diagonal), sin nada entre medio.` };
}

// ----- Desagrupar (dueño, 2026-11-28) -----
// Un esquinero y las secciones de sus lados (anexos) son una sola pieza: siempre quedan juntos en su propio grupo.
const unidadDe = (modelo, m) => {
  const e = m.anexo ? modelo.modulos.find((x) => x.id === m.anexo.esq) || m : m;
  return e.tipo === 'esquinero' ? [e, ...modelo.modulos.filter((x) => x.anexo?.esq === e.id)] : [m];
};
const quitarMarca = (ms) => ms.forEach((x) => { delete x.grupo; delete x.grupo_nombre; });
const marcar = (ms, nombre) => { if (ms.length < 2) return quitarMarca(ms); const g = uid('g'); ms.forEach((x) => { x.grupo = g; x.grupo_nombre = nombre; }); };
// El esquinero deja de marcar como vecino el lado del basal que se fue (vuelve su luz normal)
function soltarVecino(e, b) {
  const dr = ((((+b.rotacion || 0) - (+e.rotacion || 0)) % 360) + 360) % 360;
  if (dr < 1 || dr > 359) delete e.vecino_a; else if (Math.abs(dr - 90) < 1 || Math.abs(dr - 270) < 1) delete e.vecino_b;
}

// Saca del grupo solo ese mueble (con sus secciones si es un esquinero); los demás siguen agrupados
export function sacarDelGrupo(modelo, m) {
  const gid = m.grupo; if (!gid) return;
  const nombre = m.grupo_nombre || 'Mueble en L', unidad = unidadDe(modelo, m);
  const resto = modelo.modulos.filter((x) => x.grupo === gid && !unidad.includes(x));
  for (const e of resto.filter((x) => x.tipo === 'esquinero')) unidad.forEach((b) => soltarVecino(e, b));
  for (const e of unidad.filter((x) => x.tipo === 'esquinero')) { delete e.vecino_a; delete e.vecino_b; }
  marcar(unidad, nombre);
  // si lo que queda es solo un esquinero con sus secciones (o un mueble), queda como su propia pieza
  const e = resto.find((x) => x.tipo === 'esquinero');
  if (resto.length < 2 || (e && resto.every((x) => x === e || x.anexo?.esq === e.id))) marcar(resto, nombre);
}
// Separa todo el grupo: cada mueble queda libre (el esquinero con sus secciones)
export function separarGrupo(modelo, gid) {
  const ms = modelo.modulos.filter((x) => x.grupo === gid), hechos = new Set();
  for (const m of ms) {
    if (hechos.has(m)) continue;
    const u = unidadDe(modelo, m); u.forEach((x) => hechos.add(x));
    u.filter((x) => x.tipo === 'esquinero').forEach((e) => { delete e.vecino_a; delete e.vecino_b; });
    marcar(u, m.grupo_nombre || 'Mueble en L');
  }
}
