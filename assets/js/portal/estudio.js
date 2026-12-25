// Vista del estudio: lista de proyectos con etapa y mensajes sin responder (como la lista de proyectos de Google Earth).
// Requiere sesión de Decap (GitHub).
import { workerApi } from './api.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// La etapa que ve el cliente (mismas palabras que su stepper); borrador y archivado son internas del estudio
const ETAPAS = { borrador: ['Borrador', 0], propuesta: ['Propuesta', 1], cambios: ['Cambios pedidos', 1], aprobado: ['Aprobado', 2], fabricacion: ['En fabricación', 3], entregado: ['Entregado', 4], archivado: ['Archivado', -1] };
const etapaDe = (p) => (p.aprobado && (p.estado === 'propuesta' || p.estado === 'cambios') ? ETAPAS.aprobado : ETAPAS[p.estado] || [p.estado || '—', 0]);

export async function listar(api, token = null) {
  const gate = document.querySelector('.gate-card');
  const cab = '<p class="eyebrow">Vista del estudio</p><h1 style="font-size:2rem">Proyectos de clientes</h1>';
  gate.classList.add('gate-lista');
  gate.innerHTML = `${cab}<p class="muted">Cargando…</p>`;
  try {
    const { proyectos } = await api.listar();
    gate.innerHTML = `${cab}
      <table class="est-tabla"><thead><tr><th>Proyecto</th><th>Cliente</th><th>Etapa</th><th>Versión</th><th><span class="sr-only">Mensajes sin responder</span><span aria-hidden="true">Msj.</span></th><th>Planos</th></tr></thead>
      <tbody>${proyectos.map((p) => { const [et, n] = etapaDe(p); return `<tr>
        <td><a href="#estudio/${encodeURIComponent(p.id)}">${esc(p.titulo)}</a></td>
        <td>${esc(p.cliente)}</td>
        <td><span class="est-etapa" data-n="${n}">${esc(et)}</span></td>
        <td class="mono">v${esc(p.version)}</td>
        <td class="mono">${p.pendientes ? `<b class="est-pend" title="Mensajes del cliente sin responder">${p.pendientes}</b>` : '·'}</td>
        <td><button type="button" class="est-plano" data-plano="${esc(p.id)}" title="Abre las láminas de taller completas de este proyecto, con su modelo actual (el borrador si lo hay)">Láminas</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">No hay proyectos.</td></tr>'}</tbody></table>
      <p class="small muted" style="margin-top:16px">«Msj.» cuenta los mensajes del cliente sin responder. «Láminas» abre el plano de taller completo con el modelo actual de cada proyecto.</p>
      <p class="small est-plano-estado" role="status" aria-live="polite"></p>`;
    if (token) activarPlanos(gate, token);
  } catch (e) {
    gate.innerHTML = `<p class="eyebrow">Vista del estudio</p><p class="form-status" data-state="error">${esc(e.message)}</p>`;
  }
}

// Botón «Láminas» de cada fila (dueño, 2026-12-25): abre las láminas de taller completas del proyecto, siempre con su modelo
// actual (el borrador del editor si lo hay, si no lo publicado). Es la misma función «Plano» del estudio de cada proyecto.
function activarPlanos(gate, token) {
  const estado = gate.querySelector('.est-plano-estado');
  const decir = (t) => { if (estado) estado.textContent = t; };
  import('./estudio-herramientas.js').catch(() => {}); // se descarga de antemano: el clic abre la ventana sin esperar
  gate.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-plano]'); if (!b || b.disabled) return;
    b.disabled = true; const texto = b.textContent; b.textContent = 'Abriendo…'; decir('');
    try {
      const proyecto = await workerApi(null, { owner: token, proyecto: b.dataset.plano }).proyecto();
      const { herramientasEstudio } = await import('./estudio-herramientas.js');
      await herramientasEstudio({ proyecto, mensaje: decir }).plano();
    } catch (err) { decir(`No se pudieron abrir las láminas: ${err.message}`); }
    finally { b.disabled = false; b.textContent = texto; }
  });
}
