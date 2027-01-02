// Ficha de producto: galería, opciones, medidas, plazo y agregar al carrito.
// El precio y las reglas salen de catalogo.js.
import { cart, clp } from './cart.js';
import { opcionesDe, medidasDe, ajustarMedida, eleccionInicial, chocaCon, resolverCombinacion, cotizarProducto } from './catalogo.js';

const data = JSON.parse(document.querySelector('[data-product]').textContent);
const form = document.querySelector('#product-form');
const $ = (s) => document.querySelector(s);
const priceEl = $('[data-price]'), leadEl = $('[data-lead]'), dispEl = $('[data-disp]');
const avisoEl = $('[data-aviso]'), pagoEl = $('[data-pago]');
const stage = $('.detail-media .stage');

// ----- galería (fotos y visor 3D)
$('.thumbs')?.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('.thumbs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  stage.querySelectorAll('[data-slide]').forEach((s) => { s.hidden = s.dataset.slide !== b.dataset.slide; });
  const v = stage.querySelector(`[data-slide="${b.dataset.slide}"][data-viewer-lazy]`);
  if (v && !v.dataset.mounted) {
    v.dataset.mounted = '1';
    import('./css3d/visor.js').then(({ mountVisor }) => mountVisor(v));
  }
});

// ----- opciones y medidas
const opciones = opcionesDe(data), medidas = medidasDe(data);
let eleccion = eleccionInicial(data);
const radios = (o) => [...form.querySelectorAll('input[data-op]')].filter((i) => i.dataset.op === o.nombre);
const campo = (m) => [...form.querySelectorAll('input[data-medida]')].find((i) => i.dataset.medida === m.nombre);

function paint() {
  const q = cotizarProducto(data, eleccion);
  if (priceEl && data.precio) priceEl.textContent = clp(q.precio);
  if (leadEl) {
    leadEl.textContent = q.plazo ? `${q.plazo} días hábiles${q.estandar ? '' : ' (con personalización)'}` : 'A coordinar';
    leadEl.closest('.note')?.classList.toggle('note-red', !q.estandar);
  }
  if (dispEl) dispEl.textContent = q.enStock ? dispEl.dataset.disp : 'Fabricación por encargo';
  opciones.forEach((o) => radios(o).forEach((r) => {
    r.checked = r.value === eleccion[o.nombre];
    const c = chocaCon(data, eleccion, o.nombre, r.value);
    r.parentElement.classList.toggle('no-combina', !!c);
    r.parentElement.title = c ? `No se combina con ${c.valor}` : '';
  }));
  if (pagoEl) pagoEl.hidden = !q.pago;
  form.querySelector('[type="submit"]').disabled = !q.valida;
  return q;
}
const avisar = (t) => { if (avisoEl) { avisoEl.textContent = t; avisoEl.hidden = !t; } };

form?.addEventListener('change', (e) => {
  const { op, medida } = e.target.dataset;
  let aviso = '';
  if (op) {
    const r = resolverCombinacion(data, { ...eleccion, [op]: e.target.value }, op);
    eleccion = r.eleccion;
    aviso = r.cambios.map((c) => `${e.target.value} no se combina con ${c.antes}: ${c.opcion} quedó en ${c.ahora}.`).join(' ');
  } else if (medida) {
    const m = medidas.find((x) => x.nombre === medida);
    const v = ajustarMedida(m, e.target.value);
    if (+e.target.value !== v) aviso = `${m.nombre}: se ajustó a ${String(v).replace('.', ',')} cm, la medida más cercana que fabricamos.`;
    eleccion = { ...eleccion, [medida]: v };
    campo(m).value = v;
  }
  const q = paint();
  avisar(aviso || (q.valida ? '' : q.motivo));
});

if (form) {
  const q = paint();
  avisar(q.valida ? '' : q.motivo);
}

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = cotizarProducto(data, eleccion);
  if (!q.valida) { avisar(q.motivo); return; }
  cart.add({ id: data.id, title: data.titulo, price: q.precio, img: data.imagen, url: location.pathname, mp: q.pago, options: q.textos });
  window.DM.toast?.('Agregado al carrito');
});
