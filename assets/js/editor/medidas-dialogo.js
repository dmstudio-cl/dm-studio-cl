// Ventana «Medidas de un color» (dueño, 2027-01-02): las planchas y los tapacantos que vende Imperial del color que se
// aplica, con su precio y su stock. La usan el editor y el estudio. Devuelve (Promise) { mat, plancha, canto } o null.
import { planchasDe, cantosDe, cantoDePartida, planchaElegida, mejorPlancha, colorCanto, ESPESOR_ESTANDAR } from './catalogo-imperial.js';
import { cantoGeneral, mmDeColor, textoMm } from './herrajes.js';
import { BLANCA } from './colores.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clp = (v) => `$${Math.round(+v || 0).toLocaleString('es-CL')}`;
const formato = (f) => String(f || '').split('x').map((n) => +n / 10).join(' × ').replace(/\./g, ',') + ' cm';
const stock = (n) => (n > 0 ? `${n > 999 ? '+999' : n} en stock` : 'sin stock');

// mats: colores que se pueden elegir; espesores: los que usa hoy cada color; soloCanto: aplicado sobre un canto
export function elegirMedidas({ modelo, cat, cfg, mats, mat = mats[0], espesores = {}, soloCanto = false, nombre = (x) => x, donde = '', clase = 'ed-dlg', boton = 'ed-primario', nota = '' }) {
  return new Promise((resolver) => {
    const dlg = document.createElement('dialog'); dlg.className = `${clase} dm-medidas`;
    let actual = mat, salida = null, plancha = null, canto = 0;
    const espDe = (m) => [...(espesores[m] || [])][0] || ESPESOR_ESTANDAR;
    const partir = () => {
      const esp = espDe(actual), ps = planchasDe(cat, cfg, actual), sku = planchaElegida(modelo, actual, esp);
      plancha = soloCanto ? null : ps.find((x) => x.sku === sku) || ps.find((x) => x.estandar && +x.espesor === esp) || ps.find((x) => x.sku === mejorPlancha(cat, actual, esp)?.sku && x.sirve) || null;
      const hoy = mmDeColor(cantoGeneral(modelo), actual, actual === BLANCA ? 'blanco' : 'color'), cs = cantosDe(cat, cfg, actual, esp);
      canto = modelo.canto_de?.[actual] || (cs.find((c) => c.hay && c.mm === hoy) ? hoy : cantoDePartida(cat, cfg, actual, esp));
    };
    const fila = (tipo, valor, marcado, puede, a, b, c) => `<label class="dm-med${puede ? '' : ' no'}"><input type="radio" name="${tipo}" value="${esc(valor)}"${marcado ? ' checked' : ''}${puede ? '' : ' disabled'}><span><b>${a}</b><small>${b}</small></span><span class="dm-med-v">${c}</span></label>`;
    const pintar = () => {
      const ps = planchasDe(cat, cfg, actual), esp = plancha?.espesor || espDe(actual), cs = cantosDe(cat, cfg, actual, esp), sinMedida = !ps.some((x) => +x.espesor === espDe(actual));
      const listaP = ps.map((x) => fila('plancha', x.sku, plancha?.sku === x.sku, x.sirve && x.stock > 0, `${x.espesor} mm · ${formato(x.formato)}`,
        [x.marca, x.nota, x.estandar ? 'la estándar' : '', x.sirve ? '' : 'no es para armar muebles'].filter(Boolean).map(esc).join(' · '), `${clp(x.precio)}<small>${stock(x.stock)}</small>`)).join('');
      const listaC = cs.map((c) => fila('canto', c.mm, canto === c.mm, c.hay, `${textoMm(c.mm)} mm`, `${c.ancho} mm de ancho${c.tipo === 'melaminico' ? ' · melamínico' : ''} · rollos de ${c.rollos.map((r) => `${r.largo_m} m (${clp(r.precio)})`).join(', ')}`, c.hay ? 'con stock' : 'sin stock')).join('');
      dlg.innerHTML = `<div class="dm-med-cab"><h2>${soloCanto ? 'Tapacanto' : 'Medidas'} · ${esc(nombre(actual))}</h2><button type="button" data-x aria-label="Cerrar">✕</button></div>
        <div class="dm-med-cuerpo">
          ${mats.length > 1 ? `<label class="dm-med-sel">Color<select>${mats.map((m) => `<option value="${esc(m)}"${m === actual ? ' selected' : ''}>${esc(nombre(m))}</option>`).join('')}</select></label>` : ''}
          ${soloCanto ? '' : `<p class="dm-med-tit">Plancha</p>${listaP || '<p class="dm-med-nota">Imperial no vende hoy este color: se sigue cotizando con la Configuración de precios.</p>'}
          ${ps.length && sinMedida ? `<p class="dm-med-nota dm-med-ojo">Hoy este color va en ${espDe(actual)} mm y Imperial no vende esa medida.</p>` : ''}
          ${plancha && +plancha.espesor !== espDe(actual) ? `<p class="dm-med-nota dm-med-ojo">${esc(donde || 'Los muebles con este color')} ${donde ? 'pasa' : 'pasan'} completo${donde ? '' : 's'} a ${plancha.espesor} mm: cambian todas sus piezas, también las de otros colores.</p>` : ''}`}
          <p class="dm-med-tit">Tapacanto</p>${listaC || `<p class="dm-med-nota">${colorCanto(cat, cfg, actual) ? 'No hay rollos de este color.' : 'Imperial no vende tapacanto de este color: se cobra por metro.'}</p>`}
          <p class="dm-med-nota">El corte descuenta el espesor del tapacanto que elijas.${nota ? ` ${esc(nota)}` : ''}</p>
          <div class="dm-med-pie"><button type="button" class="${boton}" data-ok${plancha || canto ? '' : ' disabled'}>Usar estas medidas</button><button type="button" class="btn" data-x>Dejar como está</button></div>
        </div>`;
    };
    dlg.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'plancha') { plancha = planchasDe(cat, cfg, actual).find((x) => x.sku === t.value) || null; if (!cantosDe(cat, cfg, actual, plancha?.espesor).some((c) => c.hay && c.mm === canto)) canto = cantoDePartida(cat, cfg, actual, plancha?.espesor); }
      else if (t.name === 'canto') canto = +t.value;
      else if (t.tagName === 'SELECT') { actual = t.value; partir(); }
      const arriba = dlg.querySelector('.dm-med-cuerpo')?.scrollTop || 0, foco = t.name ? [t.name, t.value] : null;
      pintar(); dlg.querySelector('.dm-med-cuerpo').scrollTop = arriba;
      if (foco) dlg.querySelector(`input[name="${foco[0]}"][value="${CSS.escape(foco[1])}"]`)?.focus({ preventScroll: true });
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close();
      if (e.target.closest('[data-ok]')) { salida = { mat: actual, plancha, canto }; dlg.close(); }
    });
    dlg.addEventListener('close', () => { dlg.remove(); resolver(salida); });
    partir(); pintar(); document.body.append(dlg); dlg.showModal();
  });
}
