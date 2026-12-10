// Cliente de la API del portal.
// - modo "worker": habla con el Cloudflare Worker (datos reales, precio calculado en el servidor).
// - modo "demo": proyecto de ejemplo público, todo vive en el navegador (sin datos reales ni precios reales).
const base = () => (window.DM.worker || '').replace(/\/$/, '');

export function workerApi(token, { owner = null, proyecto = null } = {}) {
  const headers = () => {
    const h = { 'Content-Type': 'application/json' };
    if (owner) h['X-DM-Owner'] = owner; else h.Authorization = `Bearer ${token}`;
    return h;
  };
  async function call(path, opts = {}, params = {}) {
    const u = new URL(`${base()}/api/portal/${path}`);
    if (proyecto) u.searchParams.set('p', proyecto);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    const res = await fetch(u, { ...opts, headers: headers() });
    if (res.status === 401) { const e = new Error('Sesión expirada'); e.code = 401; throw e; }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Error ${res.status}`);
    return res.json();
  }
  return {
    mode: owner ? 'owner' : 'worker',
    proyecto: () => call('proyecto'),
    cotizar: (sel, extra = {}) => call('cotizar', { method: 'POST', body: JSON.stringify({ seleccion: sel, ...extra }) }), // extra.esquina: precio de cada tipo de esa esquina
    guardar: (sel) => call('seleccion', { method: 'PUT', body: JSON.stringify({ seleccion: sel }) }),
    mensajes: (since = 0) => call('mensajes', {}, { since }),
    listar: () => call('admin/proyectos'),
    enviar: (msg) => call('mensajes', { method: 'POST', body: JSON.stringify(msg) }),
    resolver: (id) => call('mensajes', { method: 'PATCH', body: JSON.stringify({ id, resuelto: 1 }) }),
    editar: (id, texto) => call('mensajes', { method: 'PATCH', body: JSON.stringify({ id, texto }) }),
    borrar: (id) => call('mensajes', { method: 'DELETE' }, { id }),
    aprobar: (sel) => call('aprobar', { method: 'POST', body: JSON.stringify({ seleccion: sel }) }),
    perfil: () => call('perfil'),
    guardarPerfil: (datos) => call('perfil', { method: 'PUT', body: JSON.stringify(datos) }),
  };
}

export async function login(key) {
  const res = await fetch(`${base()}/api/portal/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }),
  });
  if (res.status === 401 || res.status === 404) { const e = new Error('Clave no válida o expirada.'); e.code = 401; throw e; }
  if (res.status === 429) throw new Error('Demasiados intentos. Espera unos minutos.');
  if (!res.ok) throw new Error('No pudimos conectar con el portal.');
  return res.json();
}

// ---------------- demo ----------------
const DKEY = 'dm_demo_v1';
const dread = () => { try { return JSON.parse(localStorage.getItem(DKEY)) || {}; } catch { return {}; } };
const dwrite = (v) => { try { localStorage.setItem(DKEY, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

// [prueba local] ?modelo=prueba carga prueba-three/portal-prueba.json (fuera de git) en el ejemplo
const urlDemo = () => `${window.DM.base}/${((q) => location.hostname === 'localhost' && q === 'muestrario' ? 'prueba-three/muestrario.json' : location.hostname === 'localhost' && q === 'cubiertas' ? 'prueba-three/muestrario-cubiertas.json' : location.hostname === 'localhost' && q === 'prueba' ? 'prueba-three/portal-prueba.json' : 'assets/data/proyecto-demo.json')(new URLSearchParams(location.search).get('modelo'))}`;
export function demoApi() {
  let demoP = null, demoD = null; // proyecto de ejemplo (nombres de los muebles) y tabla de despacho
  return {
    mode: 'demo',
    async proyecto() {
      const p = await fetch(urlDemo()).then((r) => r.json());
      // [estudio local] el muestrario de melaminas (67 puertas) va como un módulo más de la muralla de la demo
      if (location.hostname === 'localhost' && !new URLSearchParams(location.search).get('modelo')) { const mu = await fetch(`${window.DM.base}/prueba-three/muestrario.json`).then((r) => r.json()).catch(() => null); const mm = mu?.modulos?.[0]; if (mm) p.modulos = [...(p.modulos || []), { ...mm, x: 360, z: 17, rotacion: '270' }]; }
      const st = dread();
      const { repisasEditables } = await import('../editor/repisas.js');
      const repisas_opciones = Object.fromEntries((p.modulos || []).flatMap((m, i) => repisasEditables({ ...m, id: m.id || `m${i}` })).map((s) => [s.key, { base: s.base, max: s.max }]));
      return { ...p, repisas_opciones, seleccion: st.seleccion || p.seleccion, aprobacion: st.aprobacion || null };
    },
    // Precio ficticio solo para mostrar la interfaz (por mueble, repartido por tamaño; al elegir solo algunos, un
    // recargo simula las planchas enteras). El real lo calcula el Worker con los costos privados.
    async cotizar(sel) {
      let base = 1890000;
      if (sel?.tirador && /acero|laton|latón/.test(sel.tirador)) base += 45000;
      if (sel?.cubierta && /roble|piedra/.test(sel.cubierta)) base += 120000;
      demoP ||= fetch(urlDemo()).then((r) => r.json());
      const crudos = ((await demoP).modulos || []).map((m, i) => ({ ...m, id: m.id || `m${i}` })), area = (m) => (+m.ancho || 60) * (+m.alto || 90);
      // como el Worker: el brazo de un esquinero va con él
      const mods = crudos.filter((m) => !m.anexo?.brazo).map((m) => { const b = crudos.filter((x) => x.anexo?.brazo && x.anexo.esq === m.id); return { id: m.id, nombre: m.nombre, peso: b.reduce((s, x) => s + area(x), area(m)), ...(b.length ? { con: b.map((x) => x.id) } : {}) }; });
      const extras = 90000, pt = mods.reduce((s, m) => s + m.peso, 0) || 1, todos = mods.map((m) => m.id);
      const elegidos = sel?.modulos?.length ? sel.modulos.filter((id) => todos.includes(id)) : todos;
      const parcial = elegidos.length < todos.length;
      // repisas agregadas (ficticio: $9.000 c/u; quitar no descuenta)
      const extra = {};
      for (const [k, n] of Object.entries(sel?.repisas || {})) {
        const id = k.split('|')[0], { repisasEditables } = await import('../editor/repisas.js'), m = crudos.find((x) => x.id === id);
        const s = repisasEditables(m).find((x) => x.key === k); if (s && n > s.base) extra[id] = (extra[id] || 0) + (Math.min(n, s.max) - s.base) * 9000;
      }
      const modulos = mods.map((m) => {
        const incluido = elegidos.includes(m.id);
        return { id: m.id, nombre: m.nombre, incluido, ...(m.con ? { con: m.con } : {}), precio: Math.round((base - extras) * m.peso / pt * (incluido && parcial ? 1.15 : 1) / 10) * 10 + (extra[m.id] || 0) };
      });
      // despacho a la comuna de «Mis datos» con la tabla pública (igual que el Worker)
      demoD ||= fetch(`${window.DM.base}/assets/data/despacho.json`).then((r) => r.json()).catch(() => null);
      const tabla = await demoD, comuna = String(dread().perfil?.comuna || '').trim();
      const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const c = comuna && (tabla?.comunas || []).find((x) => norm(x.nombre) === norm(comuna));
      const despacho = !comuna ? { estado: 'sin_comuna' } : !c ? { estado: 'coordinar', comuna }
        : { estado: 'ok', comuna: c.nombre, km: +c.km, monto: Math.round(+tabla.tarifa_base + +c.km * 2 * +tabla.valor_km + (+c.tag || 0)) };
      const total = modulos.filter((m) => m.incluido).reduce((s, m) => s + m.precio, 0) + extras + (despacho.monto || 0);
      return { total, anticipo: Math.round(total * .5), extras, modulos, parcial, despacho, demo: true };
    },
    async guardar(sel) { dwrite({ ...dread(), seleccion: sel }); return { ok: true }; },
    async mensajes() { return { mensajes: dread().mensajes || [] }; },
    async enviar(msg) {
      const st = dread(); const list = st.mensajes || [];
      const m = { id: Date.now(), autor: 'cliente', creado: Date.now(), resuelto: 0, ...msg };
      list.push(m); dwrite({ ...st, mensajes: list });
      return { mensaje: m };
    },
    async resolver(id) {
      const st = dread(); (st.mensajes || []).forEach((m) => { if (m.id === id) m.resuelto = 1; }); dwrite(st); return { ok: true };
    },
    async editar(id, texto) {
      const st = dread(); (st.mensajes || []).forEach((m) => { if (m.id === id) { m.texto = texto; m.editado = Date.now(); } }); dwrite(st); return { ok: true };
    },
    async borrar(id) {
      const st = dread(); st.mensajes = (st.mensajes || []).filter((m) => m.id !== id); dwrite(st); return { ok: true };
    },
    async aprobar(sel) {
      const q = await this.cotizar(sel);
      const ap = { fecha: Date.now(), total: q.total, anticipo: q.anticipo, version: 1, ...(q.parcial ? { modulos: q.modulos.filter((m) => m.incluido).map((m) => m.id) } : {}) };
      dwrite({ ...dread(), aprobacion: ap });
      return { aprobacion: ap };
    },
    async perfil() { return { perfil: dread().perfil || null }; },
    async guardarPerfil(datos) {
      if (datos.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.email)) throw new Error('Revisa tu correo: parece incompleto.');
      dwrite({ ...dread(), perfil: datos }); return { ok: true, perfil: datos };
    },
    reset() { localStorage.removeItem(DKEY); },
  };
}
