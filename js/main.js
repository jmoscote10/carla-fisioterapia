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

// ---------- Galería: ampliar fotos en un <dialog> ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');
const lightboxCaption = lightbox.querySelector('.lightbox-caption');

document.querySelectorAll('.gallery-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const img = btn.querySelector('img');
    lightboxImg.src = img.dataset.full || img.src; // la foto grande solo se descarga al ampliar
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = btn.closest('figure').querySelector('figcaption').textContent;
    lightbox.showModal(); // modal: bloquea el fondo y Esc lo cierra
  });
});

// Clic fuera de la foto (en el fondo oscuro) también cierra.
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) lightbox.close();
});

// Año actual en el pie de página (así no hay que editarlo cada enero).
document.getElementById('anio').textContent = new Date().getFullYear();
