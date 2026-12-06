// emailjs-config.js — identificadores de EmailJS (servicio de correo desde el navegador).
//
// ¿Es seguro que estén en el código público?  SÍ, son públicos por diseño:
// - publicKey solo identifica la cuenta (como la apiKey de Firebase).
// - La cuenta está en modo "Client-side": EmailJS rechaza peticiones que no
//   vengan de un navegador, y solo puede usar la plantilla ya creada, cuyo
//   destinatario FIJO es karlamoscotec@gmail.com. Nadie puede usarla para
//   enviar correos a otras personas.
// - El riesgo que queda es que alguien gaste la cuota (200/mes). Si pasa, la
//   solicitud igual se guarda en Firestore; solo se pierde el aviso.
// - La PRIVATE KEY nunca va aquí ni en el repositorio.

export const EMAILJS = {
  serviceId: 'service_iiifawe',
  templateId: 'template_53f6x0y',
  publicKey: 'bO3qjPpo9F_UYdkJb'
};
