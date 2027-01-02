// Página del carrito y cierre del pedido (Mercado Pago por producto, WhatsApp o correo).
import { cart, clp, orderId, orderMessage, orderLines, orderTotal } from './cart.js';
import { actualizarLineas } from './catalogo.js';

const root = document.querySelector('[data-cart-page]');
const list = root.querySelector('[data-items]');
const sum = root.querySelector('[data-summary]');
const empty = root.querySelector('[data-empty]');
const avisos = root.querySelector('[data-avisos]');
const enviado = root.querySelector('[data-enviado]');
const pedido = root.querySelector('[data-pedido]');
const tpl = document.querySelector('#cart-item');
let id = sessionStorage.getItem('dm_order') || orderId();
try { sessionStorage.setItem('dm_order', id); } catch { /* ignore */ }

function paint() {
  const items = cart.items();
  empty.hidden = items.length > 0 || !enviado.hidden;
  sum.hidden = items.length === 0;
  list.replaceChildren(...items.map((it, i) => {
    const n = tpl.content.firstElementChild.cloneNode(true);
    const img = n.querySelector('img');
    if (it.img) { img.src = it.img; img.alt = it.title; } else img.remove();
    const a = n.querySelector('h3 a'); a.textContent = it.title; a.href = it.url || '#';
    n.querySelector('.opts').textContent = Object.entries(it.options || {}).map(([k, v]) => `${k}: ${v}`).join(' · ');
    n.querySelector('[data-q]').textContent = it.qty;
    n.querySelector('[data-line]').textContent = it.price ? clp(it.price * it.qty) : 'A cotizar';
    n.querySelector('[data-dec]').onclick = () => cart.setQty(i, it.qty - 1);
    n.querySelector('[data-inc]').onclick = () => cart.setQty(i, it.qty + 1);
    n.querySelector('[data-rm]').onclick = () => cart.remove(i);
    return n;
  }));

  sum.querySelector('[data-order]').textContent = id;
  const total = cart.total(), quote = cart.hasQuoteItems();
  sum.querySelector('[data-total]').textContent = total === 0 && quote ? 'A cotizar' : clp(total) + (quote ? ' + a cotizar' : '');

  // Mercado Pago directo: solo cuando hay un único producto (1 unidad) con link de pago propio.
  const mp = sum.querySelector('[data-mp]');
  const single = items.length === 1 && items[0].qty === 1 && items[0].mp;
  mp.hidden = !single;
  if (single) mp.href = items[0].mp;

  const wa = sum.querySelector('[data-wa]');
  const msg = encodeURIComponent(orderMessage(id));
  if (window.DM.whatsapp) wa.href = `https://wa.me/${window.DM.whatsapp}?text=${msg}`;
  wa.hidden = !window.DM.whatsapp;
  sum.querySelector('[data-wa-nota]').hidden = !window.DM.whatsapp;

  // El pedido por correo lleva el mismo detalle que el de WhatsApp.
  pedido.elements.subject.value = `Pedido ${id} · dmstudio.cl`;
  pedido.elements.pedido.value = [`Orden ${id}`, ...orderLines(), orderTotal()].join('\n');
}

// El pedido llega por correo al estudio; recién ahí se vacía el carrito.
pedido.addEventListener('dm:enviado', () => {
  enviado.querySelector('[data-orden]').textContent = id;
  enviado.hidden = false;
  avisos.hidden = true;
  id = orderId();
  try { sessionStorage.setItem('dm_order', id); } catch { /* ignore */ }
  cart.clear();
});

// Lo guardado en el navegador puede ser antiguo: precios y opciones se revisan con el catálogo de hoy.
async function revisar() {
  if (!cart.items().length) return;
  try {
    const r = await fetch(`${window.DM.base}/assets/data/catalogo.json`, { cache: 'no-cache' });
    if (!r.ok) return;
    const { items, avisos: textos } = actualizarLineas(cart.items(), await r.json());
    cart.replace(items);
    avisos.replaceChildren(...textos.map((t) => Object.assign(document.createElement('p'), { className: 'note note-red', textContent: t })));
    avisos.hidden = !textos.length;
  } catch { /* sin conexión: queda como estaba; el estudio confirma el total */ }
}
cart.subscribe(paint);
paint();
revisar();
