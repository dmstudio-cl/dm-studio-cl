// Envío de formularios con fetch (sin recargar la página). Primero por el Worker, que frena robots, repetidos y envíos en
// masa; si no responde, por Web3Forms como respaldo.
const ENDPOINT = 'https://api.web3forms.com/submit';

async function porWorker(data) {
  if (!window.DM.worker) return null;
  try {
    const res = await fetch(`${window.DM.worker.replace(/\/$/, '')}/api/solicitud`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(data)), signal: AbortSignal.timeout(15000),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok) return { ok: true, json: { success: true } };
    return [400, 413, 429].includes(res.status) ? { ok: false, json: { message: json.error } } : null; // rechazada: no se reintenta por el respaldo
  } catch { return null; }
}
async function porWeb3forms(data) {
  if (!window.DM.web3forms) return { ok: false, json: {} };
  data.set('access_key', window.DM.web3forms);
  const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
  return { ok: res.ok, json: await res.json().catch(() => ({})) };
}

export function initForms(root = document) {
  root.querySelectorAll('form[data-web3forms]').forEach((form) => {
    const status = form.querySelector('.form-status');
    const btn = form.querySelector('[type="submit"]');
    const set = (state, msg) => { if (status) { status.dataset.state = state; status.textContent = msg; } };

    if (!window.DM.worker && !window.DM.web3forms) {
      set('error', 'Formulario aún sin configurar. Mientras tanto, escríbenos por WhatsApp o correo.');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (!window.DM.worker && !window.DM.web3forms) return;
      const data = new FormData(form);
      if (data.get('botcheck')) return; // honeypot
      btn.disabled = true;
      set('', 'Enviando…');
      try {
        const res = (await porWorker(data)) || (await porWeb3forms(data)), json = res.json;
        if (res.ok && json.success) {
          form.reset();
          set('ok', form.dataset.success || '¡Gracias! Te responderemos a la brevedad.');
        } else {
          set('error', json.message || 'No pudimos enviar el formulario. Inténtalo de nuevo.');
        }
      } catch {
        set('error', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.');
      } finally {
        btn.disabled = false;
      }
    });
  });
}
