// utils.js — funciones pequeñas que usan tanto el formulario (form.js)
// como el panel (admin.js). Tenerlas en un solo lugar evita duplicar código.

/** Nombres legibles de los valores guardados en Firestore. */
export const ETIQUETAS = {
  tipo: { cita: 'Cita de fisioterapia', propuesta: 'Propuesta laboral' },
  estado: { pendiente: 'Pendiente', confirmada: 'Confirmada', atendida: 'Atendida', cancelada: 'Cancelada' }
};

/** "2026-12-20" → "20/12/2026" */
export const fechaLegible = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

/**
 * Enlace de WhatsApp a un número. Si es un celular colombiano de 10 dígitos
 * (empieza por 3), le agrega el indicativo 57. Opcionalmente, un mensaje ya escrito.
 */
export function enlaceWhatsApp(telefono, mensaje = '') {
  let digitos = String(telefono).replace(/\D/g, '');
  if (digitos.length === 10 && digitos.startsWith('3')) digitos = '57' + digitos;
  return `https://wa.me/${digitos}` + (mensaje ? `?text=${encodeURIComponent(mensaje)}` : '');
}
