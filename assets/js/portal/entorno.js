// Accesos del entorno de administrador en la vista del estudio: van en la barra superior, al lado del logo, como en el editor
// (dueño, 2026-12-10). Con un proyecto abierto, «Editor» entra directo a ese proyecto y «Estudio» vuelve a la lista.
// Solo se llama desde la vista del estudio (#estudio…): el cliente nunca los ve.
export function ponerEntorno(id = '') {
  const base = window.DM?.base || '', cab = document.querySelector('.site-header'), marca = cab?.querySelector('.brand');
  if (!marca || cab.querySelector('.dm-entorno')) return;
  cab.classList.add('con-entorno'); // sin el menú público: aquí manda la barra del administrador
  marca.insertAdjacentHTML('afterend', `<nav class="dm-entorno" aria-label="Mi entorno de administrador">
    <a href="${base}/admin/">Sitio</a>
    <a href="${base}/admin/proyectos/">Proyectos</a>
    <a href="${base}/admin/editor/${id ? `?p=${encodeURIComponent(id)}` : ''}">Editor</a>
    <a href="${base}/proyectos/#estudio" aria-current="page" title="Lista de proyectos del estudio">Estudio</a>
    <a href="${base}/admin/dineros/${id ? `#${encodeURIComponent(id)}` : ''}" title="Plata, compras y ganancias">Dineros</a>
  </nav>`);
}
