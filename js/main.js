// main.js — comportamiento general de la landing (menú móvil y año del pie).
// Es un módulo ES6 (type="module"): se ejecuta después de cargar el HTML,
// así que no necesitamos esperar a DOMContentLoaded.

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('menu-principal');

// Abre / cierra el menú en móvil. aria-expanded le dice al lector de pantalla
// si el menú está abierto, y el CSS lo usa para dibujar la "X".
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('.visually-hidden').textContent = open ? 'Cerrar menú' : 'Abrir menú';
  nav.classList.toggle('is-open', open);
}

toggle.addEventListener('click', () => {
  setMenu(toggle.getAttribute('aria-expanded') !== 'true');
});

// Al elegir una sección, cerramos el menú para que se vea el contenido.
nav.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});

// Tecla Escape cierra el menú.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenu(false);
});

// Año actual en el pie de página (así no hay que editarlo cada enero).
document.getElementById('anio').textContent = new Date().getFullYear();
