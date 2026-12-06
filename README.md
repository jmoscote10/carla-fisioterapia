# Página web — Carla del Carmen Moscote Carrillo, Fisioterapeuta

Landing page profesional con formulario de citas / propuestas laborales y panel privado de administración.

## Stack

| Parte | Tecnología |
|---|---|
| Frontend | HTML5 + CSS3 + JavaScript vanilla (módulos ES6) |
| Base de datos | Firebase Cloud Firestore (plan Spark) |
| Login del panel | Firebase Authentication (email/contraseña) |
| Correo de aviso | EmailJS |
| Hosting | GitHub Pages |

## Estructura

```
index.html          Landing pública
admin.html          Panel privado (login)
privacidad.html     Política de tratamiento de datos (Ley 1581 de 2012)
css/styles.css      Estilos
js/                 firebase-config.js, form.js, admin.js
assets/             Fotos
firestore.rules     Reglas de seguridad de Firestore
```

## Ver en local

Abrir la carpeta en VS Code → clic derecho en `index.html` → **Open with Live Server**.
(Los módulos ES6 no funcionan abriendo el archivo con doble clic: necesitan `http://`.)

## Privacidad

- La hoja de vida en PDF **no** se versiona (`.gitignore`): contiene datos personales.
- No se publican cédula, fecha de nacimiento, dirección, RUT ni teléfonos de referencias.

> 🚧 En construcción. Este README se completará con la arquitectura y los pasos de mantenimiento al final del proyecto.
