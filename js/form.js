// form.js — formulario de solicitud (citas y propuestas laborales).
//
// Flujo al enviar:  validar → guardar en Firestore → (fase 4) correo EmailJS → mensaje.
//
// Importante: la validación del navegador es para AYUDAR a la persona
// (mensajes claros al instante). NO es seguridad: cualquiera puede saltársela
// enviando datos directamente a Firebase. La seguridad real estará en las
// reglas de Firestore (fase 6), que repetirán estos mismos límites.

// ---------- Firebase / Firestore ----------
// Importamos solo las funciones que usamos (el SDK v9+ es "modular": así el
// navegador descarga menos código). La versión debe ser la misma que en firebase-config.js.
import { app } from './firebase-config.js';
import {
  getFirestore, collection, addDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const db = getFirestore(app);

// Versión de la política de privacidad que la persona aceptó (prueba de la
// autorización, Ley 1581). Si cambias privacidad.html, actualiza este valor.
const POLITICA_VERSION = '2026-12';

// Si Firestore no responde en este tiempo (sin internet, por ejemplo),
// mostramos un error en lugar de dejar el botón "Enviando…" para siempre.
const TIMEOUT_MS = 15000;

/**
 * Guarda la solicitud en la colección "solicitudes".
 * addDoc crea un documento con un ID aleatorio y devuelve su referencia.
 * Los campos deben coincidir EXACTAMENTE con los que permite firestore.rules.
 */
async function guardarSolicitud(datos) {
  const documento = {
    tipo: datos.tipo,
    nombre: datos.nombre,
    telefono: datos.telefono,
    correo: datos.correo,
    servicio: datos.servicio,
    modalidad: datos.modalidad,
    fecha: datos.fecha,
    hora: datos.hora,
    mensaje: datos.mensaje,
    aceptaTratamiento: datos.acepta,
    politicaVersion: POLITICA_VERSION,
    estado: 'pendiente',
    // serverTimestamp(): la fecha la pone el SERVIDOR de Google al guardar,
    // no el reloj del visitante (que podría estar mal o ser manipulado).
    creadoEn: serverTimestamp()
  };

  const tiempoAgotado = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS));

  return Promise.race([addDoc(collection(db, 'solicitudes'), documento), tiempoAgotado]);
}

// ---------- Formulario ----------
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
  const textoBoton = submitBtn.textContent;
  submitBtn.textContent = 'Enviando…';
  mostrarEstado('info', 'Enviando tu solicitud…');

  try {
    // 1) Guardar en Firestore (lo más importante: si esto falla, avisamos).
    const ref = await guardarSolicitud(datos);
    console.info('Solicitud guardada con ID:', ref.id);

    // 2) FASE 4: aquí enviaremos el correo con EmailJS. Si el correo falla,
    //    la solicitud YA quedó guardada, así que igual mostraremos éxito.

    const primerNombre = datos.nombre.split(' ')[0];
    mostrarEstado('ok', datos.tipo === 'cita'
      ? `¡Gracias, ${primerNombre}! Recibí tu solicitud de cita. Te contactaré pronto para confirmarla.`
      : `¡Gracias, ${primerNombre}! Recibí tu propuesta. Te responderé lo antes posible.`);
    form.reset();
    actualizarTipo();
    contador.textContent = '0';
  } catch (error) {
    // Errores típicos: 'permission-denied' (las reglas rechazaron los datos),
    // 'unavailable' o nuestro 'timeout' (sin conexión).
    console.error('Error al guardar la solicitud:', error.code || error.message, error);
    mostrarEstado('error',
      'No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo, ' +
      'o escríbeme directamente por WhatsApp.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = textoBoton;
  }
});
