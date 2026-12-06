// firebase-config.js — inicializa Firebase UNA sola vez y exporta la "app".
// Cada página importa solo los servicios que necesita (Firestore en la landing,
// Firestore + Auth en el panel), así la landing no descarga código de login.
//
// ¿Es peligroso que esta configuración esté en el código público?  NO.
// - apiKey NO es una contraseña: solo identifica a qué proyecto de Firebase
//   van las peticiones (como el "número de cuenta", no la "clave").
// - Cualquiera puede verla abriendo las herramientas del navegador (F12);
//   por eso Google la diseñó para ser pública.
// - Lo que protege los datos son las REGLAS DE SEGURIDAD de Firestore
//   (archivo firestore.rules, fase 6) y Firebase Authentication.
// Referencia: https://firebase.google.com/docs/projects/api-keys

// Usamos el SDK desde el CDN de Google (sin npm ni empaquetador).
// Todos los imports de Firebase deben usar la MISMA versión.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

const firebaseConfig = {
  apiKey: "AIzaSyBrQ2XaRxS39uMo7-9AyPNUOWfsQiYZMLM",
  authDomain: "carla-fisioterapia.firebaseapp.com",
  projectId: "carla-fisioterapia",
  storageBucket: "carla-fisioterapia.firebasestorage.app",
  messagingSenderId: "617489357272",
  appId: "1:617489357272:web:5b4c2dfcf24ca005af3aad"
};

export const app = initializeApp(firebaseConfig);
