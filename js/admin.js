// admin.js — panel privado de Carla.
//
// 1) Firebase Authentication: login con correo/contraseña, sesión recordada,
//    recuperación de contraseña y cierre de sesión.
// 2) Firestore: escucha en TIEMPO REAL la colección "solicitudes", permite
//    filtrar, cambiar el estado y eliminar.
//
// Recordatorio de seguridad: ocultar o mostrar secciones aquí es solo
// comodidad visual. Quien realmente impide que otra persona lea los datos
// son las reglas de Firestore (firestore.rules), que exigen el UID de Carla.

import { app } from './firebase-config.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore, collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { ETIQUETAS, fechaLegible, enlaceWhatsApp } from './utils.js';

// El mismo UID que usan las reglas de Firestore.
const CARLA_UID = 'kTO8E7njtJMFoqruT8aJMGisXp52';

const auth = getAuth(app);
auth.languageCode = 'es'; // correos de Firebase (recuperar contraseña) en español
const db = getFirestore(app);

// ---------- Referencias al HTML ----------
const $ = (id) => document.getElementById(id);
const vistas = { cargando: $('vista-cargando'), login: $('vista-login'), panel: $('vista-panel') };
const formLogin = $('form-login');
const loginStatus = $('login-status');
const panelStatus = $('panel-status');
const lista = $('lista');
const plantilla = $('tpl-solicitud');
const filtros = { tipo: $('filtro-tipo'), estado: $('filtro-estado'), buscar: $('filtro-buscar') };

let solicitudes = [];      // copia local de los documentos de Firestore
let dejarDeEscuchar = null; // función que cancela onSnapshot al cerrar sesión

function mostrarVista(nombre) {
  for (const [clave, el] of Object.entries(vistas)) el.hidden = clave !== nombre;
  $('admin-user').hidden = nombre !== 'panel';
}

function mostrarMensaje(caja, tipo, texto) {
  caja.hidden = !texto;
  caja.className = `form-status is-${tipo}`;
  caja.textContent = texto;
}

// ---------- Autenticación ----------

// onAuthStateChanged se ejecuta al cargar la página (Firebase recuerda la
// sesión en el navegador) y cada vez que alguien entra o sale.
onAuthStateChanged(auth, async (usuario) => {
  if (!usuario) {
    detenerEscucha();
    mostrarVista('login');
    return;
  }
  if (usuario.uid !== CARLA_UID) {
    // Una cuenta que no es la de Carla: la sacamos de inmediato.
    await signOut(auth);
    mostrarMensaje(loginStatus, 'error', 'Esta cuenta no tiene acceso al panel.');
    return;
  }
  $('admin-email').textContent = usuario.email;
  mostrarVista('panel');
  escucharSolicitudes();
});

// Traduce los códigos de error de Firebase Auth a mensajes amables.
function mensajeErrorAuth(codigo) {
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/invalid-email':
      return 'Escribe un correo válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos o recupera tu contraseña.';
    case 'auth/network-request-failed':
      return 'Sin conexión a internet. Revisa tu red e inténtalo de nuevo.';
    default:
      return 'No se pudo iniciar sesión. Inténtalo de nuevo.';
  }
}

formLogin.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const correo = formLogin.correo.value.trim();
  const clave = formLogin.clave.value;
  if (!correo || !clave) {
    mostrarMensaje(loginStatus, 'error', 'Escribe tu correo y tu contraseña.');
    return;
  }
  const boton = formLogin.querySelector('[type="submit"]');
  boton.disabled = true;
  mostrarMensaje(loginStatus, 'info', 'Ingresando…');
  try {
    await signInWithEmailAndPassword(auth, correo, clave);
    // No hace falta cambiar de vista aquí: onAuthStateChanged lo hará.
    formLogin.reset();
    mostrarMensaje(loginStatus, 'info', '');
  } catch (error) {
    mostrarMensaje(loginStatus, 'error', mensajeErrorAuth(error.code));
  } finally {
    boton.disabled = false;
  }
});

// Recuperar contraseña: Firebase envía un enlace al correo para crear una nueva.
$('btn-olvide').addEventListener('click', async () => {
  const correo = formLogin.correo.value.trim();
  if (!correo) {
    mostrarMensaje(loginStatus, 'error', 'Escribe primero tu correo y luego pulsa "¿Olvidaste tu contraseña?".');
    formLogin.correo.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, correo);
  } catch (error) {
    if (error.code === 'auth/invalid-email') {
      mostrarMensaje(loginStatus, 'error', 'Escribe un correo válido.');
      return;
    }
    console.warn('Recuperación de contraseña:', error.code);
  }
  // Mensaje genérico a propósito: no revelamos si el correo existe o no.
  mostrarMensaje(loginStatus, 'ok',
    'Si ese correo está registrado, te llegará un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.');
});

$('btn-salir').addEventListener('click', () => signOut(auth));

// ---------- Firestore en tiempo real ----------

function escucharSolicitudes() {
  if (dejarDeEscuchar) return;
  const consulta = query(collection(db, 'solicitudes'), orderBy('creadoEn', 'desc'));
  // onSnapshot: Firestore nos avisa cada vez que algo cambia (una solicitud
  // nueva aparece sola, sin recargar la página).
  dejarDeEscuchar = onSnapshot(consulta, (snap) => {
    solicitudes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    pintar();
  }, (error) => {
    console.error('Error al leer solicitudes:', error);
    mostrarMensaje(panelStatus, 'error', error.code === 'permission-denied'
      ? 'Tu cuenta no tiene permiso para ver las solicitudes.'
      : 'No se pudieron cargar las solicitudes. Revisa tu conexión.');
  });
}

function detenerEscucha() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dejarDeEscuchar = null;
  solicitudes = [];
  lista.replaceChildren();
}

// ---------- Pintar la lista ----------

const formatoFecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

/** "14:30" → "2:30 p. m." */
function horaLegible(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
}

function coincide(s) {
  if (filtros.tipo.value && s.tipo !== filtros.tipo.value) return false;
  if (filtros.estado.value && s.estado !== filtros.estado.value) return false;
  const texto = filtros.buscar.value.trim().toLowerCase();
  if (texto) {
    const enDatos = [s.nombre, s.telefono, s.correo].join(' ').toLowerCase();
    if (!enDatos.includes(texto)) return false;
  }
  return true;
}

function pintarResumen() {
  const conteo = { pendiente: 0, confirmada: 0, atendida: 0, cancelada: 0 };
  solicitudes.forEach((s) => { if (s.estado in conteo) conteo[s.estado]++; });

  const botones = Object.entries(conteo).map(([estado, n]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `chip estado-${estado}`;
    b.setAttribute('aria-pressed', String(filtros.estado.value === estado));
    b.textContent = `${ETIQUETAS.estado[estado]}: ${n}`;
    // Clic: filtra por ese estado; segundo clic: quita el filtro.
    b.addEventListener('click', () => {
      filtros.estado.value = filtros.estado.value === estado ? '' : estado;
      pintar();
    });
    return b;
  });
  $('resumen').replaceChildren(...botones);
}

/** Agrega una fila "título: valor" a la lista de datos, si hay valor. */
function fila(dl, titulo, valor, enlace) {
  if (!valor) return;
  const dt = document.createElement('dt');
  dt.textContent = titulo;
  const dd = document.createElement('dd');
  if (enlace) {
    const a = document.createElement('a');
    a.href = enlace;
    a.textContent = valor;
    dd.append(a);
  } else {
    dd.textContent = valor;
  }
  dl.append(dt, dd);
}

function crearTarjeta(s) {
  const nodo = plantilla.content.firstElementChild.cloneNode(true);
  const q = (sel) => nodo.querySelector(sel);
  const primerNombre = (s.nombre || '').split(' ')[0];

  q('.solicitud-nombre').textContent = s.nombre;
  q('.solicitud-creada').textContent = s.creadoEn
    ? `Recibida el ${formatoFecha.format(s.creadoEn.toDate())}`
    : 'Recibida hace un momento';

  const tipo = q('.badge-tipo');
  tipo.textContent = ETIQUETAS.tipo[s.tipo] || s.tipo;
  tipo.classList.add(`tipo-${s.tipo}`);

  const estado = q('.badge-estado');
  estado.textContent = ETIQUETAS.estado[s.estado] || s.estado;
  estado.className = `badge-estado chip estado-${s.estado}`;

  // Datos (solo se muestran los que tienen valor)
  const dl = q('.solicitud-datos');
  fila(dl, 'Teléfono', s.telefono, `tel:${String(s.telefono).replace(/[^\d+]/g, '')}`);
  fila(dl, 'Correo', s.correo, `mailto:${s.correo}`);
  fila(dl, 'Servicio', s.servicio);
  // "ubicacion" es el campo actual; "modalidad" existe en solicitudes antiguas.
  fila(dl, 'Ubicación', s.ubicacion || s.modalidad);
  const fechaPreferida = [fechaLegible(s.fecha), horaLegible(s.hora)].filter(Boolean).join(' · ');
  fila(dl, 'Fecha preferida', fechaPreferida);
  fila(dl, 'Mensaje', s.mensaje);

  // Cambiar estado
  const sel = q('.sel-estado');
  sel.value = s.estado;
  sel.setAttribute('aria-label', `Estado de la solicitud de ${s.nombre}`);
  sel.addEventListener('change', () => cambiarEstado(s, sel));

  // WhatsApp con mensaje ya escrito
  const saludo = s.tipo === 'cita'
    ? `Hola ${primerNombre}, soy Carla Moscote, fisioterapeuta. Recibí tu solicitud de cita${s.fecha ? ` para el ${fechaLegible(s.fecha)}` : ''}. `
    : `Hola ${primerNombre}, soy Carla Moscote, fisioterapeuta. Recibí tu propuesta laboral. `;
  q('.acc-whatsapp').href = enlaceWhatsApp(s.telefono, saludo);
  q('.acc-whatsapp').setAttribute('aria-label', `Escribir a ${s.nombre} por WhatsApp`);

  // Correo con asunto ya escrito
  const asunto = s.tipo === 'cita' ? 'Tu solicitud de cita de fisioterapia' : 'Tu propuesta laboral';
  q('.acc-correo').href = `mailto:${s.correo}?subject=${encodeURIComponent(asunto)}`;
  q('.acc-correo').setAttribute('aria-label', `Escribir a ${s.nombre} por correo`);

  // Eliminar
  q('.acc-eliminar').setAttribute('aria-label', `Eliminar la solicitud de ${s.nombre}`);
  q('.acc-eliminar').addEventListener('click', () => eliminar(s));

  return nodo;
}

function pintar() {
  pintarResumen();
  const visibles = solicitudes.filter(coincide);
  lista.replaceChildren(...visibles.map(crearTarjeta));
  $('vacio').hidden = visibles.length > 0;
  $('contador').textContent = solicitudes.length
    ? `Mostrando ${visibles.length} de ${solicitudes.length} solicitudes`
    : 'Todavía no hay solicitudes.';
}

Object.values(filtros).forEach((el) => el.addEventListener('input', pintar));

// ---------- Acciones ----------

async function cambiarEstado(s, sel) {
  const anterior = s.estado;
  sel.disabled = true;
  try {
    // Las reglas solo permiten modificar "estado" y "actualizadoEn".
    await updateDoc(doc(db, 'solicitudes', s.id), {
      estado: sel.value,
      actualizadoEn: serverTimestamp()
    });
    mostrarMensaje(panelStatus, 'ok', `Solicitud de ${s.nombre}: ahora está "${ETIQUETAS.estado[sel.value]}".`);
    // onSnapshot volverá a pintar la lista con el estado nuevo.
  } catch (error) {
    console.error('Error al cambiar estado:', error);
    sel.value = anterior;
    mostrarMensaje(panelStatus, 'error', 'No se pudo cambiar el estado. Inténtalo de nuevo.');
  } finally {
    sel.disabled = false;
  }
}

async function eliminar(s) {
  const ok = confirm(`¿Eliminar la solicitud de ${s.nombre}?\n\nEsta acción no se puede deshacer.`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, 'solicitudes', s.id));
    mostrarMensaje(panelStatus, 'ok', `Se eliminó la solicitud de ${s.nombre}.`);
  } catch (error) {
    console.error('Error al eliminar:', error);
    mostrarMensaje(panelStatus, 'error', 'No se pudo eliminar la solicitud. Inténtalo de nuevo.');
  }
}
