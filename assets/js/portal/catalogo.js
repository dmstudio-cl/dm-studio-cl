// Melaminas que ve el cliente en el portal (dueño, 2026-11-30):
// - una sola por nombre: la que tiene link de tienda. Las otras con el mismo nombre se quitan;
// - la que no tiene link o no tiene stock se muestra apagada y no se puede elegir (van al final de la lista);
// - la que el proyecto ya usa se sigue viendo, aunque esté repetida.
// `conLink` son los códigos que el Worker informa con link (se cargan en «Precios»; los links no llegan al navegador).

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function melaminasDelPortal(candidatas, { conLink, sinStock = new Set(), usadas = new Set() }) {
  const porNombre = new Map();
  for (const m of candidatas) {
    const n = norm(m.nombre);
    porNombre.set(n, [...(porNombre.get(n) || []), m]);
  }
  const visibles = candidatas.filter((m) => {
    if (usadas.has(m.id)) return true;
    const grupo = porNombre.get(norm(m.nombre));
    // con link en el grupo: quedan las que tienen link; sin ninguno: queda una (la que ya se usa o la primera)
    return grupo.some((x) => conLink.has(x.id)) ? conLink.has(m.id) : !grupo.some((x) => usadas.has(x.id)) && grupo[0] === m;
  });
  const bloqueadas = new Set(visibles.filter((m) => !conLink.has(m.id) || sinStock.has(m.id)).map((m) => m.id));
  // si quedan dos con el mismo nombre (una que el proyecto usa y otra disponible), se distinguen por la textura
  const veces = new Map();
  for (const m of visibles) veces.set(norm(m.nombre), (veces.get(norm(m.nombre)) || 0) + 1);
  const lista = visibles.map((m) => (veces.get(norm(m.nombre)) > 1 && m.textura ? { ...m, nombre: `${m.nombre} · ${m.textura}` } : m));
  lista.sort((a, b) => bloqueadas.has(a.id) - bloqueadas.has(b.id));
  return { melaminas: lista, bloqueadas };
}
