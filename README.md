# Página web — Carla del Carmen Moscote Carrillo, Fisioterapeuta

Página profesional de una sola sección para una fisioterapeuta que atiende **a domicilio**.
Los visitantes pueden **solicitar una cita** o **enviar una propuesta laboral**; cada solicitud
se guarda en Firebase, le llega un **correo de aviso** a Carla y ella la gestiona desde un
**panel privado con login**.

🌐 **Sitio publicado:** https://jmoscote10.github.io/carla-fisioterapia/

---

## Índice

1. [Stack](#stack)
2. [Arquitectura](#arquitectura)
3. [Estructura de archivos](#estructura-de-archivos)
4. [Modelo de datos](#modelo-de-datos)
5. [Seguridad y privacidad](#seguridad-y-privacidad)
6. [Trabajar en local](#trabajar-en-local)
7. [Publicar cambios](#publicar-cambios)
8. [Mantenimiento](#mantenimiento)
9. [Guías rápidas (cómo cambiar…)](#guías-rápidas)
10. [Solución de problemas](#solución-de-problemas)
11. [Historial del proyecto](#historial-del-proyecto)

---

## Stack

| Parte | Tecnología | Costo |
|---|---|---|
| Frontend | HTML5 + CSS3 + JavaScript vanilla (módulos ES6), sin frameworks ni build | — |
| Base de datos | Firebase Cloud Firestore | Gratis (plan Spark) |
| Login del panel | Firebase Authentication (correo y contraseña, una sola cuenta) | Gratis |
| Correo de aviso | EmailJS (servicio Gmail) | Gratis hasta 200 correos/mes |
| Hosting | GitHub Pages (rama `main`, carpeta raíz) | Gratis |
| Control de versiones | Git + GitHub | Gratis |

No hay servidor propio: todo corre en el navegador y en servicios administrados.

---

## Arquitectura

```mermaid
flowchart LR
    V[Visitante] -->|llena el formulario| F[index.html<br/>js/form.js]
    F -->|1. addDoc| FS[(Firestore<br/>colección solicitudes)]
    F -->|2. fetch REST| EJ[EmailJS]
    EJ -->|correo de aviso| C1[Gmail de Carla]
    F -.->|3. opcional: documentos| WA[WhatsApp de Carla]

    C[Carla] -->|correo + contraseña| A[admin.html<br/>js/admin.js]
    A -->|Firebase Auth| AU[Authentication]
    A <-->|onSnapshot / updateDoc / deleteDoc| FS

    R{{firestore.rules}} -. protege .-> FS
```

### Flujo de una solicitud

1. El visitante elige **Cita** o **Propuesta laboral** y llena el formulario.
2. `form.js` valida en el navegador (campos, longitudes, autorización de datos) y revisa el
   anti-spam (campo trampa *honeypot* y envío en menos de 3 segundos).
3. Guarda el documento en Firestore con `estado: "pendiente"` y la hora del servidor
   (`serverTimestamp()`). **Las reglas de Firestore vuelven a validar todo en el servidor.**
4. Envía el aviso por EmailJS. Si el correo falla, la solicitud **igual queda guardada**
   (Carla la verá en el panel); el error solo se registra en la consola.
5. Muestra un mensaje de éxito y un botón para enviarle documentos a Carla por WhatsApp
   (órdenes médicas, exámenes). Los documentos **no** se suben a la página a propósito:
   así no se almacenan datos de salud y no se necesita el plan de pago de Firebase Storage.

### Flujo del panel

1. Carla abre `admin.html` (enlace personal; no aparece en la página ni en Google).
2. Inicia sesión con Firebase Auth. El navegador recuerda la sesión.
3. Si la cuenta no es la de Carla (UID distinto), se cierra la sesión de inmediato.
4. `onSnapshot` trae las solicitudes **en tiempo real**, de la más reciente a la más antigua.
5. Carla puede filtrar, buscar, cambiar el estado
   (`pendiente → confirmada → atendida / cancelada`), escribir por WhatsApp o correo, y eliminar.

---

## Estructura de archivos

```
index.html              Landing pública: perfil, servicios, experiencia, galería y formulario
admin.html              Panel privado (login + lista de solicitudes)
privacidad.html         Política de tratamiento de datos (Ley 1581 de 2012)
css/styles.css          Estilos (mobile-first; breakpoints 768 px y 1024 px)
js/main.js              Menú móvil, visor de fotos y año del pie de página
js/form.js              Validación, anti-spam, guardado en Firestore y aviso por EmailJS
js/admin.js             Login, recuperación de contraseña, lista en tiempo real y acciones
js/utils.js             Etiquetas y funciones compartidas por form.js y admin.js
js/firebase-config.js   Configuración pública del proyecto de Firebase
js/emailjs-config.js    IDs públicos de EmailJS (servicio, plantilla, clave pública)
assets/                 Foto de perfil, fotos de terapia (rostros difuminados) y miniaturas -800
firestore.rules         Reglas de seguridad de Firestore (la protección real de los datos)
firebase.json           Le indica a Firebase CLI dónde están las reglas
.firebaserc             Proyecto de Firebase por defecto: carla-fisioterapia
.gitignore              Excluye la hoja de vida en PDF y archivos locales
```

### Paleta y tipografía

| Uso | Color |
|---|---|
| Acento (puntos, líneas, íconos) | `#2A8C9C` |
| Botones y enlaces (contraste AA con blanco) | `#23737F` |
| Hover de botones | `#1B5C66` |
| Texto principal / secundario | `#2F3437` / `#5F6368` |
| Fondo / tarjetas / divisores | `#F6F8F8` / `#FFFFFF` / `#D5DADB` |

Títulos en **Raleway** (mayúsculas, espaciado amplio) y texto en **Open Sans**.
Todos los colores están como variables en `:root` al inicio de `css/styles.css`.

---

## Modelo de datos

Colección **`solicitudes`** — un documento por solicitud:

| Campo | Tipo | Notas |
|---|---|---|
| `tipo` | string | `cita` o `propuesta` |
| `nombre` | string | 3–80 caracteres |
| `telefono` | string | 7–20 caracteres |
| `correo` | string | formato de correo, máx. 120 |
| `servicio` | string | uno de la lista del formulario, o vacío (obligatorio en citas) |
| `ubicacion` | string | municipio y barrio de la visita, máx. 100 (obligatorio en citas) |
| `fecha` | string | `AAAA-MM-DD` o vacío (obligatoria en citas) |
| `hora` | string | `HH:MM` o vacío |
| `mensaje` | string | máx. 1000 (mín. 10 en propuestas) |
| `aceptaTratamiento` | boolean | siempre `true` (Ley 1581) |
| `politicaVersion` | string | versión de la política aceptada (`POLITICA_VERSION` en `form.js`) |
| `estado` | string | se crea `pendiente`; Carla lo cambia a `confirmada`, `atendida` o `cancelada` |
| `creadoEn` | timestamp | hora del servidor al crear |
| `actualizadoEn` | timestamp | hora del servidor al cambiar el estado (solo existe tras el primer cambio) |

> Algunas solicitudes antiguas tienen `modalidad` en lugar de `ubicacion`; el panel muestra cualquiera de las dos.

---

## Seguridad y privacidad

### Reglas de Firestore (`firestore.rules`)

| Acción | Quién | Condición |
|---|---|---|
| Crear | Cualquier visitante | Solo con los campos exactos, tipos y tamaños válidos, `estado = pendiente`, autorización de datos y hora del servidor |
| Leer / borrar | Solo Carla | Sesión iniciada con su UID |
| Actualizar | Solo Carla | Únicamente `estado` (a uno de los 4 valores) y `actualizadoEn` (hora del servidor) |

Todo lo demás queda **denegado**. En la fase 6 se probaron 11 ataques sin login (leer, crear ya
"confirmada", campos extra, fecha falsa, sin autorización, textos enormes, servicio inventado,
cambiar estado, borrar): todos bloqueados.

### ¿Por qué las claves de Firebase y EmailJS están en el código?

Porque **no son secretas**: identifican el proyecto, no dan permisos. Cualquier página que use
Firebase o EmailJS desde el navegador las expone. La protección real es:

- **Firebase:** las reglas de Firestore deciden qué se puede leer o escribir.
- **EmailJS:** solo envía con la plantilla ya configurada, al destinatario fijo de la plantilla.
- La **Private Key** de EmailJS y la **contraseña** de Carla **nunca** van en el repositorio.

### Privacidad (Ley 1581 de 2012)

- **No se publican:** cédula, fecha de nacimiento, dirección, datos del RUT ni teléfonos de referencias.
- La hoja de vida en PDF **no** se versiona (`*.pdf` en `.gitignore`).
- Los rostros de los pacientes en las fotos están **difuminados**. Los originales se guardan
  fuera del repositorio y nunca se suben.
- El formulario pide **municipio y barrio**, no la dirección exacta (minimización de datos).
- Casilla obligatoria de autorización con enlace a `privacidad.html`.
- Los documentos de salud se envían por WhatsApp, no se guardan en la página.
- La política promete conservar los datos **máximo 2 años** (ver [Mantenimiento](#mantenimiento)).

### Anti-spam

- Campo trampa invisible (`sitio_web`): si viene lleno, se finge éxito y no se guarda nada.
- Envíos en menos de 3 segundos tras cargar la página: igual, éxito falso.
- Validación en el navegador **y** en las reglas.
- Si algún día llega spam real: activar **Firebase App Check** (gratis) — ver [Solución de problemas](#solución-de-problemas).

---

## Trabajar en local

Los módulos ES6 **no** funcionan abriendo el archivo con doble clic: necesitan `http://`.

**Opción A — VS Code:** clic derecho en `index.html` → **Open with Live Server**.

**Opción B — Python** (desde la carpeta del proyecto):

```bash
python -m http.server 8080
```

Y abrir http://localhost:8080

> Ojo: en local la página usa **la misma base de datos real**. Las solicitudes de prueba
> llegan al panel de Carla y le envían correo; avísale o bórralas después.

Si el navegador muestra una versión vieja, recarga con **Ctrl + F5**.

---

## Publicar cambios

### Cambios en la página (HTML, CSS, JS, imágenes)

```bash
git add .
git commit -m "fix: descripción corta del cambio"
git push
```

GitHub Pages publica solo en 1–2 minutos. Revisar en el sitio con **Ctrl + F5**.

Convención de mensajes usada: `feat:` (nueva función), `fix:` (corrección),
`perf:` (velocidad), `security:` (seguridad), `docs:` (documentación), `chore:` (mantenimiento).

### Cambios en las reglas de Firestore

Las reglas **no** se publican con `git push`; hay que subirlas a Firebase:

```bash
firebase deploy --only firestore:rules
```

(Requiere Firebase CLI: `npm install -g firebase-tools` y `firebase login` la primera vez.)
Después, hacer también commit y push para que el repositorio quede igual a lo publicado.

---

## Mantenimiento

La página casi no necesita mantenimiento: no hay servidor ni dominio que renovar.

| Frecuencia | Quién | Tarea |
|---|---|---|
| Semanal | Carla | Revisar el panel y actualizar el estado de las solicitudes |
| **Cada vez que cambies la contraseña de tu Google** | Tú | **Reconectar Gmail en EmailJS** (ver abajo) y enviar una prueba |
| Mensual (5 min) | Tú | Enviar una solicitud de prueba y confirmar que llega el correo; revisar el uso de EmailJS (límite 200/mes) |
| Cada 6 meses | Carla | Borrar solicitudes viejas que ya no necesite (la política promete máximo 2 años) |
| Cada 6 meses | Tú + Carla | Actualizar contenido: experiencia, cursos, servicios, fotos |
| Anual | Tú | Revisar versión de Firebase, correr Lighthouse, revisar la política de privacidad |
| Cuando pase | Tú | Cambio de teléfono/correo de Carla, spam, errores → ver guías abajo |

### Reconectar Gmail en EmailJS (después de cambiar la contraseña de Google)

Cuando cambias la contraseña de tu cuenta de Google, Google le quita el permiso a EmailJS
para enviar correos con tu Gmail. **Las solicitudes no se pierden** (siguen llegando al panel),
pero Carla deja de recibir el aviso por correo hasta que lo reconectes:

1. Entra a https://dashboard.emailjs.com e inicia sesión.
2. Menú **Email Services** → abre el servicio de Gmail (`service_iiifawe`).
3. Pulsa **Disconnect** (si aparece) y luego **Connect Account**.
4. Elige tu cuenta de Google y **marca la casilla de permiso para enviar correos**.
5. Pulsa **Update Service** (o **Save**).
6. Prueba: envía una solicitud desde la página y confirma con Carla que le llegó (y bórrala del panel).

### Revisar los límites gratuitos

| Servicio | Límite gratis | Dónde verlo |
|---|---|---|
| EmailJS | 200 correos/mes | dashboard.emailjs.com → **Account** → uso del mes |
| Firestore | 50 000 lecturas, 20 000 escrituras y 20 000 borrados **por día**; 1 GB | console.firebase.google.com → Firestore → **Uso** |
| GitHub Pages | 100 GB de tráfico/mes | — (muy lejos de alcanzarse) |

Si se supera el límite de Firestore, el plan Spark **no cobra**: simplemente deja de aceptar
operaciones hasta el día siguiente. No pasar al plan Blaze sin analizarlo antes.

### Actualizar la versión de Firebase (anual)

La versión está escrita en las URL de importación (hoy **13.4.0**) en tres archivos:
`js/firebase-config.js`, `js/form.js` y `js/admin.js`.

1. Ver la versión más reciente en https://firebase.google.com/support/release-notes/js
2. Reemplazar `13.4.0` por la nueva en los tres archivos (todas deben ser iguales).
3. Probar en local: enviar una solicitud, entrar al panel, cambiar un estado.
4. Commit (`chore: actualizar Firebase a X.Y.Z`) y push.

---

## Guías rápidas

### Cambiar un texto de la página
Editar `index.html`, buscar el texto con **Ctrl + F**, cambiarlo, probar en local, commit y push.

### Agregar o cambiar una foto de terapia
1. **Difuminar los rostros** de pacientes antes de nada (y cualquier dato visible: fotos familiares, documentos). Guardar el original **fuera** del repositorio.
2. Guardar en `assets/` la versión grande (máx. ~1600 px de ancho) y una miniatura de **800 px** con el sufijo `-800`.
3. En `index.html`, copiar un `<figure>` de la galería y ajustar `src` (miniatura), `data-full` (grande), `width`/`height`, `alt` (descripción) y `figcaption`.

### Agregar o cambiar un servicio del formulario
El nombre debe ser **idéntico** en dos lugares, o las reglas rechazarán las solicitudes:
1. `index.html` → `<select id="servicio">` → agregar el `<option>`.
2. `firestore.rules` → lista `d.servicio in [...]` → agregar el mismo texto.
3. `firebase deploy --only firestore:rules`, luego commit y push.

(Las tarjetas de la sección *Servicios* son solo texto: se editan libremente en `index.html`.)

### Cambiar el número de WhatsApp de Carla
El número (formato internacional, sin `+`: `57` + celular) aparece en:
- `index.html` → enlace de contacto (también el número visible `+57 …`) y botón flotante.
- `js/form.js` → constante `WHATSAPP_CARLA`.

### Cambiar el correo donde Carla recibe los avisos
1. EmailJS → **Email Templates** → plantilla `template_53f6x0y` → campo **To Email** → nuevo correo → **Save**.
2. Actualizar el correo visible en `index.html` y en `privacidad.html`.

### Carla olvidó su contraseña
En `admin.html`, escribir su correo y pulsar **¿Olvidaste tu contraseña?**. Le llega un enlace
(revisar también *Spam*) para crear una nueva. Nadie más necesita conocerla.

### Cambiar la cuenta de Carla (otro correo de login)
1. Firebase Console → **Authentication** → **Users** → **Add user** con el nuevo correo.
2. Copiar el **UID** del nuevo usuario.
3. Reemplazar el UID en `firestore.rules` (función `esCarla`) y en `js/admin.js` (`CARLA_UID`).
4. `firebase deploy --only firestore:rules`, commit y push. Luego borrar el usuario viejo.

### Cambiar la política de privacidad
Editar `privacidad.html` (y su fecha de "Última actualización"), y subir `POLITICA_VERSION`
en `js/form.js` (por ejemplo `'2027-06'`). Así cada solicitud registra qué versión aceptó la persona.

---

## Solución de problemas

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| A Carla no le llegan correos, pero las solicitudes sí aparecen en el panel | Se cambió la contraseña de Google y EmailJS perdió el permiso; o se acabaron los 200 correos del mes | [Reconectar Gmail en EmailJS](#reconectar-gmail-en-emailjs-después-de-cambiar-la-contraseña-de-google); revisar el uso en EmailJS |
| El correo llega a *Spam* | Gmail no reconoce al remitente | Marcar "No es spam" y agregar el remitente a contactos |
| El formulario dice "No pudimos enviar tu solicitud" | Sin internet, o las reglas rechazan los datos (por ejemplo, un servicio que no está en `firestore.rules`) | Abrir la consola (F12) y leer el error; si dice `permission-denied`, revisar que formulario y reglas coincidan |
| El panel dice "Tu cuenta no tiene permiso…" | El UID de la cuenta no coincide con el de las reglas | Revisar `esCarla()` en `firestore.rules` y `CARLA_UID` en `admin.js` |
| "Demasiados intentos" al iniciar sesión | Firebase bloquea temporalmente tras varios intentos fallidos | Esperar unos minutos o usar **¿Olvidaste tu contraseña?** |
| El sitio muestra la versión anterior | Caché del navegador o GitHub Pages aún publicando | Esperar 2 minutos y recargar con **Ctrl + F5** |
| Llegan solicitudes basura en cantidad | Bots que pasan el anti-spam básico | Activar **Firebase App Check** con reCAPTCHA v3 (gratis) y exigirlo en Firestore |
| En local "no pasa nada" al enviar | La página se abrió con doble clic (`file://`) | Usar Live Server o `python -m http.server` |

---

## Historial del proyecto

Construido por fases, un commit por fase:

| Fase | Contenido | Commit |
|---|---|---|
| 0 | Entorno, repositorio y estructura inicial | `chore: estructura inicial del proyecto` |
| 1 | Estructura de la landing y estilos base | `feat: estructura de la landing y estilos base` |
| 2 | Contenido, formulario, política de privacidad, botón de WhatsApp | `feat: formulario de solicitud, política de privacidad y botón de WhatsApp` |
| 3 | Firebase + Firestore + reglas | `feat: formulario de citas con Firestore` |
| 4 | Aviso por correo con EmailJS | `feat: aviso por correo a Carla con EmailJS` |
| — | Ajustes pedidos por Carla (solo a domicilio, documentos por WhatsApp) | `fix: …`, `feat: enviar documentos del paciente por WhatsApp` |
| 5 | Panel privado con Firebase Auth | `feat: panel privado con login de Firebase Auth` |
| 6 | Reglas de seguridad revisadas y probadas | `security: validar actualizadoEn con la hora del servidor en las reglas` |
| 7 | Pruebas de accesibilidad, móvil, enlaces y velocidad | `perf: miniaturas para la galería y prioridad a la foto principal` |
| 8 | Publicación en GitHub Pages y documentación | `docs: README con arquitectura y guía de mantenimiento` |
