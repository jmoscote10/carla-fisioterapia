// form.js — formulario de solicitud (citas y propuestas laborales).
//
// FASE 2 (ahora): validación en el navegador + anti-spam.
// FASE 3: guardar en Firestore.   FASE 4: enviar el correo con EmailJS.
//
// Importante: la validación del navegador es para AYUDAR a la persona
// (mensajes claros al instante). NO es seguridad: cualquiera puede saltársela
// enviando datos directamente a Firebase. La seguridad real estará en las
// reglas de Firestore (fase 6), que repetirán estos mismos límites.

const form = document.getElementById('form-solicitud');
const statusBox = document.getElementById('form-status');
const submitBtn = form.querySelector('[type="submit"]');

// Límites compartidos con firestore.rules (si cambias uno, cambia el otro).
export const LIMITES = {
  nombre:   { min: 3, max: 80 },
  telefono: { min: 7, max: 15 },   // cantidad de dígitos
  correo:   { max: 120 },
  mensaje:  { min: 10, max: 1000 } // el mínimo aplica solo a propuestas
};

// Anti-spam por tiempo: una persona tarda varios segundos en llenar el
// formulario; un bot lo envía casi al instante.
const TIEMPO_MINIMO_MS = 3000;
const cargadoEn = Date.now();

// ---------- Utilidades ----------

const hoyISO = () => {
  // Fecha local en formato AAAA-MM-DD (toISOString usaría la hora UTC)
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

// La fecha mínima del calendario es hoy.
form.fecha.min = hoyISO();

const esCita = () => form.tipo.value === 'cita';

/** Lee el formulario y devuelve un objeto limpio (sin espacios sobrantes). */
function leerDatos() {
  const cita = esCita();
  return {
    tipo: form.tipo.value,
    nombre: form.nombre.value.trim().replace(/\s+/g, ' '),
    telefono: form.telefono.value.trim(),
    correo: form.correo.value.trim().toLowerCase(),
    servicio: cita ? form.servicio.value : '',
    modalidad: cita ? (form.modalidad.value || '') : '',
    fecha: cita ? form.fecha.value : '',
    hora: cita ? form.hora.value : '',
    mensaje: form.mensaje.value.trim(),
    acepta: form.acepta.checked
  };
}

/** Devuelve un objeto { campo: 'mensaje de error' }. Vacío = todo bien. */
export function validar(d) {
  const e = {};
  const soloDigitos = d.telefono.replace(/\D/g, '');

  if (d.nombre.length < LIMITES.nombre.min || d.nombre.length > LIMITES.nombre.max) {
    e.nombre = 'Escribe tu nombre completo.';
  } else if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/.test(d.nombre)) {
    e.nombre = 'Usa solo letras y espacios.';
  }

  if (!/^\+?[\d\s()-]+$/.test(d.telefono) ||
      soloDigitos.length < LIMITES.telefono.min || soloDigitos.length > LIMITES.telefono.max) {
    e.telefono = 'Escribe un número válido, por ejemplo 300 123 4567.';
  }

  if (d.correo.length > LIMITES.correo.max || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) {
    e.correo = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  }

  if (d.tipo === 'cita') {
    if (!d.servicio) e.servicio = 'Elige el servicio que te interesa.';
    if (!d.modalidad) e.modalidad = 'Elige consultorio o domicilio.';
    if (!d.fecha) e.fecha = 'Elige una fecha.';
    else if (d.fecha < hoyISO()) e.fecha = 'La fecha no puede ser anterior a hoy.';
    if (d.hora && (d.hora < '06:00' || d.hora > '20:00')) e.hora = 'Elige una hora entre 6:00 a. m. y 8:00 p. m.';
  } else if (d.mensaje.length < LIMITES.mensaje.min) {
    e.mensaje = 'Cuéntame brevemente tu propuesta (mínimo 10 caracteres).';
  }

  if (d.mensaje.length > LIMITES.mensaje.max) e.mensaje = 'El mensaje es demasiado largo (máximo 1000 caracteres).';

  if (!d.acepta) e.acepta = 'Debes autorizar el tratamiento de datos para enviar la solicitud.';

  return e;
}

/** Pinta los errores debajo de cada campo y enfoca el primero. */
function mostrarErrores(errores) {
  form.querySelectorAll('.field-error').forEach((p) => { p.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));

  let primero = null;
  for (const [campo, msg] of Object.entries(errores)) {
    document.getElementById(`err-${campo}`).textContent = msg;
    // Para radios marcamos todo el grupo; para el resto, el propio input.
    const el = form.elements[campo];
    const objetivo = el instanceof RadioNodeList ? el[0] : el;
    if (el instanceof RadioNodeList) el.forEach((r) => r.setAttribute('aria-invalid', 'true'));
    else el.setAttribute('aria-invalid', 'true');
    primero ??= objetivo;
  }
  primero?.focus();
}

function mostrarEstado(tipo, texto) {
  statusBox.hidden = false;
  statusBox.className = `form-status is-${tipo}`; // is-ok | is-error | is-info
  statusBox.textContent = texto;
}

// ---------- Interacción ----------

// Mostrar/ocultar los campos que solo aplican a citas.
// "disabled" además los excluye del envío y de la navegación con Tab.
function actualizarTipo() {
  const cita = esCita();
  form.querySelectorAll('[data-solo-cita]').forEach((bloque) => {
    bloque.hidden = !cita;
    bloque.querySelectorAll('input, select').forEach((el) => { el.disabled = !cita; });
  });
  document.getElementById('label-mensaje').textContent = cita ? 'Mensaje' : 'Tu propuesta *';
}
form.querySelectorAll('[name="tipo"]').forEach((r) => r.addEventListener('change', actualizarTipo));
actualizarTipo();

// Contador de caracteres del mensaje.
const contador = document.getElementById('contador-mensaje');
form.mensaje.addEventListener('input', () => { contador.textContent = form.mensaje.value.length; });

// Al corregir un campo, borramos su error (sin esperar a reenviar).
form.addEventListener('input', (ev) => {
  const campo = ev.target.name;
  const err = campo && document.getElementById(`err-${campo}`);
  if (err && err.textContent) {
    err.textContent = '';
    form.querySelectorAll(`[name="${campo}"]`).forEach((el) => el.removeAttribute('aria-invalid'));
  }
});

// ---------- Envío ----------

form.addEventListener('submit', async (ev) => {
  ev.preventDefault(); // evitamos que el navegador recargue la página

  // Anti-spam: si el honeypot tiene texto o se envió demasiado rápido,
  // fingimos éxito (para no darle pistas al bot) y no guardamos nada.
  const esBot = form.sitio_web.value !== '' || Date.now() - cargadoEn < TIEMPO_MINIMO_MS;
  if (esBot) {
    mostrarEstado('ok', '¡Gracias! Tu solicitud fue enviada.');
    form.reset();
    return;
  }

  const datos = leerDatos();
  const errores = validar(datos);
  mostrarErrores(errores);
  if (Object.keys(errores).length) {
    mostrarEstado('error', 'Revisa los campos marcados en rojo.');
    return;
  }

  submitBtn.disabled = true;
  try {
    // ── FASE 3: aquí guardaremos `datos` en Firestore ──
    // ── FASE 4: y aquí enviaremos el correo con EmailJS ──
    console.table(datos);
    mostrarEstado('info', 'El formulario es válido ✔. (En la fase 3 se guardará en la base de datos.)');
  } finally {
    submitBtn.disabled = false;
  }
});
